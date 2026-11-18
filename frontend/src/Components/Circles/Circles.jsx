import React, { useEffect, useRef, useState } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';
import { EASE_EMPHASIS } from '../../Constants/motion';
import './Circles.css';

// Tailwind migration (step 8a) - every Container (Header/Work/About/Skills/
// Testimonial) is OUT OF SCOPE for this pass and keeps passing the same
// semantic string triples it always has (e.g. ['circle-1', 'circle-position-3',
// 'circle-type-1']) into this component's `classNames` prop - that call-site
// contract can't change here. So instead of a shared Circles.scss the
// Container strings used to resolve against, each semantic token is now
// looked up in this map and resolved to the equivalent Tailwind utility
// string, entirely inside this component. Keys are unique across all three
// token families (size/position/gradient-type), so one flat map covers all
// of them regardless of a token's position within a given triple.
//
// Mobile redistribution (this pass): every `circle-position-N` value above
// was, until now, a single percentage pair with NO responsive variant at
// all - confirmed by reading every Container's `classNames` array
// (Header/About/Work/Skills/Testimonial/Footer.jsx) plus this file: the
// position tokens are pure `left-[N%] top-[N%]`, resolved against each
// section's own `.app__container` box (see HOC/withAppWrap.js), so the same
// percentage pair genuinely does render at a different RELATIVE spot once a
// section's own box changes shape - and on mobile every section becomes a
// single-column stack with a very different (usually much taller, narrower)
// box than the ~1440px width these percentages were tuned/clearance-checked
// against (per this file's own PARALLAX_*/Footer.jsx's own clearance
// comments).
//
// Live-measured via Playwright at a 375px viewport (representative mobile
// width) with `page.emulateMedia({ reducedMotion: 'reduce' })` - this
// zeroes the scroll-linked parallax spring (see the Circle component's
// `parallaxY`/`shouldReduceMotion` handling below), which otherwise pollutes
// a plain bounding-box read with however much that circle's parallax had
// already settled to at the page's initial scroll position (confirmed live:
// an off-screen section's circle can read `+halfRange` px away from its own
// static `top-N%` purely because the page loaded at scrollY=0 and that
// circle's crossing-progress hadn't started yet) - i.e. the STATIC,
// parallax-free position is the only meaningful thing to redistribute
// against; the scroll-linked swing on top of it is a separate, already-
// existing concern re-verified afterward via a real (non-reduced-motion)
// scroll-depth sweep, same technique Footer.jsx's own clearance comments
// describe for 1440px, re-run here at 375px.
//
// Per section, every circle's mobile `left-[N%]`/`top-[N%]` pair was
// recomputed so that: (a) each section's circles land at an evenly spaced
// vertical spread across roughly the middle 60-80% of that section's own
// mobile-rendered height (eliminating the large empty bands the old shared
// desktop percentages left on a much taller mobile box, and separating the
// near-duplicate/overlapping Y values several sections had), and (b) each
// circle's HORIZONTAL center was chosen so the majority of its own pixel
// width actually renders inside the 375px viewport (`leftPct = centerPct -
// (widthPx / 7.5)`, i.e. centering against a 375px box) - the old desktop
// percentages anchored several large circles (175-300px) so far right
// (left-84%/88%/81% etc.) that on a 375px-wide box only ~15-35% of the
// circle's own area was ever on-screen, reading as "missing" rather than
// "off-canvas decoration". Footer is the one exception given extra
// conservatism: its largest circle (245px, `circle-position-9`) keeps the
// SAME "high in the section" placement strategy its own desktop clearance
// comment already established (large sweep circle assigned the smallest/
// safest Y slot) rather than being redistributed to an arbitrary evenly-
// spaced slot, since Footer's next sibling is the plain SiteFooter bar (no
// circles of its own to visually mask a bleed-through) - re-verified via the
// same scroll-depth sweep at 375px this pass, not assumed safe from the
// existing 1440px numbers.
const CIRCLE_CLASS_MAP = {
    // Size (was .circle-N width/height)
    'circle-1': 'w-[300px] h-[300px]',
    'circle-2': 'w-[175px] h-[175px]',
    'circle-3': 'w-[80px] h-[80px]',
    'circle-4': 'w-[40px] h-[40px]',
    'circle-5': 'w-[245px] h-[245px]',

    // Position (was .circle-position-N left/top). Desktop values (the bare
    // `left-[N%] top-[N%]` pair) were tuned/clearance-checked at ~1440px and
    // are UNCHANGED here - see the mobile-override comment below for the
    // `max-lg:` pairs layered on top of each of these.
    'circle-position-1': 'left-[10%] top-[15%] max-lg:left-[67%] max-lg:top-[47%]',
    'circle-position-2': 'left-[22%] top-[68%] max-lg:left-[1%] max-lg:top-[25%]',
    'circle-position-3': 'left-[84%] top-[35%] max-lg:left-[28%] max-lg:top-[2%]',
    'circle-position-4': 'left-[54%] top-[52%] max-lg:left-[29%] max-lg:top-[76%]',
    'circle-position-5': 'left-[57%] top-[19%] max-lg:left-[25%] max-lg:top-[66%]',
    'circle-position-6': 'left-[12%] top-[75%] max-lg:left-[64%] max-lg:top-[83%]',
    'circle-position-7': 'left-[88%] top-[82%] max-lg:left-[67%] max-lg:top-[37%]',
    'circle-position-8': 'left-[33%] top-[41%] max-lg:left-[15%] max-lg:top-[51%]',
    'circle-position-9': 'left-[57%] top-[19%] max-lg:left-[17%] max-lg:top-[7%]',
    'circle-position-10': 'left-[81%] top-[7%] max-lg:left-[65%] max-lg:top-[15%]',

    // Mobile-only forked variants of the tokens above. Several
    // `circle-position-N` tokens are reused, at their SAME desktop (left/top)
    // value, by 3-4 different Containers (e.g. `circle-position-3` alone
    // backs Header/About/Work/Footer) - that reuse is fine on desktop (each
    // consuming section is wide/short enough that the shared slot reads
    // sensibly everywhere), but on mobile each of those sections becomes a
    // very differently-tall, single-column stack with its own circle COUNT,
    // so one shared `max-lg:` override cannot evenly redistribute every
    // consumer's circles at once - what fixes Header's gap would recreate a
    // gap (or a new collision) in About/Work/Footer, since they don't share
    // Header's circle count or section height. Rather than compromise every
    // consumer with one mediocre shared value, each NON-primary consumer of a
    // shared token gets its own forked token here (named
    // `circle-position-N-{section}`) carrying the IDENTICAL, unchanged
    // desktop `left-[N%] top-[N%]` pair plus its OWN section-specific
    // `max-lg:` override; the section listed first in the app
    // (Header -> About -> Work -> Skills -> Testimonial -> Footer) that uses
    // a given base token keeps using the plain token above with its mobile
    // override baked in directly, so only the remaining consumers needed a
    // fork. See this file's own header-region comment (mobile redistribution
    // methodology) for how each of the ~900px values below was derived
    // (Playwright-measured, `prefers-reduced-motion: reduce` static position,
    // 375px viewport, even top-to-bottom spread per section).
    'circle-position-1-work': 'left-[10%] top-[15%] max-lg:left-[50%] max-lg:top-[68%]',
    'circle-position-1-footer': 'left-[10%] top-[15%] max-lg:left-[9%] max-lg:top-[48%]',
    'circle-position-2-skills': 'left-[22%] top-[68%] max-lg:left-[5%] max-lg:top-[64%]',
    'circle-position-3-about': 'left-[84%] top-[35%] max-lg:left-[47%] max-lg:top-[10%]',
    'circle-position-3-work': 'left-[84%] top-[35%] max-lg:left-[49%] max-lg:top-[4%]',
    'circle-position-3-footer': 'left-[84%] top-[35%] max-lg:left-[57%] max-lg:top-[27%]',
    'circle-position-4-about': 'left-[54%] top-[52%] max-lg:left-[2%] max-lg:top-[45%]',
    'circle-position-4-work': 'left-[54%] top-[52%] max-lg:left-[1%] max-lg:top-[18%]',
    'circle-position-4-skills': 'left-[54%] top-[52%] max-lg:left-[59%] max-lg:top-[16%]',
    'circle-position-6-work': 'left-[12%] top-[75%] max-lg:left-[32%] max-lg:top-[75%]',
    'circle-position-6-testimonial': 'left-[12%] top-[75%] max-lg:left-[64%] max-lg:top-[74%]',
    'circle-position-6-footer': 'left-[12%] top-[75%] max-lg:left-[70%] max-lg:top-[66%]',
    'circle-position-8-testimonial': 'left-[33%] top-[41%] max-lg:left-[5%] max-lg:top-[26%]',
    'circle-position-8-footer': 'left-[33%] top-[41%] max-lg:left-[24%] max-lg:top-[80%]',
};

// Gradient + resting opacity (was .circle-type-N, plain `opacity-[N]`
// Tailwind utility). Figma Green ramp (600 -> 200, saturated -> light),
// replacing the old unverified #0cd448-based stops. All 5 stops
// (--accent-700 -> --accent-600 -> --accent-300 -> --accent-200 ->
// --accent-100) come from the --accent-* tokens in index.css, referenced via
// var() inside Tailwind's arbitrary-value gradient syntax (Tailwind's
// from/via/to utilities only cover 3 stops).
//
// Split out from CIRCLE_CLASS_MAP (opacity used to be baked into the same
// Tailwind class string as the gradient) so the numeric resting opacity is
// available in JS: the appear-in/float animation below now drives `opacity`
// itself via framer-motion, and an inline style always wins the cascade over
// a Tailwind utility class - keeping opacity as a static class here would
// have made the animated value silently override each circle-type's
// intentional resting opacity (0.14/0.18/0.27/0.42 - halved from an earlier
// 0.28/0.35/0.53/0.84 pass to read ~50% paler while preserving each type's
// relative weight) with whatever the animation happened to be mid-cycle.
const CIRCLE_TYPE_MAP = {
    'circle-type-1': { gradient: 'bg-[linear-gradient(to_right_top,var(--accent-700),var(--accent-600),var(--accent-300),var(--accent-200),var(--accent-100))]', restOpacity: 0.27 },
    'circle-type-2': { gradient: 'bg-[linear-gradient(to_left,var(--accent-700),var(--accent-600),var(--accent-300),var(--accent-200),var(--accent-100))]', restOpacity: 0.14 },
    'circle-type-3': { gradient: 'bg-[linear-gradient(to_right_bottom,var(--accent-700),var(--accent-600),var(--accent-300),var(--accent-200),var(--accent-100))]', restOpacity: 0.18 },
    'circle-type-4': { gradient: 'bg-[linear-gradient(to_bottom,var(--accent-700),var(--accent-600),var(--accent-300),var(--accent-200),var(--accent-100))]', restOpacity: 0.27 },
    'circle-type-5': { gradient: 'bg-[linear-gradient(to_top,var(--accent-700),var(--accent-600),var(--accent-300),var(--accent-200),var(--accent-100))]', restOpacity: 0.42 },
};

// Parallax depth cue (scroll-linked, on top of the appear/float animation
// below). Bigger circles read as "closer" to the viewer, so they get a
// larger vertical travel than small ones - a natural depth cue rather than
// every circle drifting at one uniform rate.
//
// Amplitude (raised from an earlier 6/15 pair that measured as present but
// imperceptible): a circle's parallax window is the whole time it crosses
// the viewport, i.e. `viewportHeight + circleHeight` of scrolling - roughly
// 1200px for a 300px circle in a 900px viewport. At the old +/-15px the
// circle moved 30px per 1200px of scroll: a ~2.5% deviation from the page,
// or ~2.5px per 100px scrolled. Two things swallowed that whole:
//   1. Perception - 2.5% lag on a soft, edgeless, blurred gradient blob with
//      no hard reference edge nearby is below the threshold at which a
//      viewer can attribute the movement to their own scrolling.
//   2. The float animation on the INNER element (see Circle below) is a
//      *larger* continuous movement (+/-8px drift plus a 1 -> 1.06 scale
//      breath, which on a 300px circle moves its edges ~+/-9px) that runs
//      whether or not the page scrolls. It therefore masked the scroll-linked
//      motion entirely: any shift a viewer noticed read as the ambient float,
//      not as parallax.
// The values below give the largest circles 150px of travel over that ~1200px
// window (a ~12.5% lag behind the page, ~12.5px per 100px scrolled) and the
// smallest 60px over their ~940px window (~6.4%). That puts the scroll-linked
// movement roughly an order of magnitude above the ambient float during an
// actual scroll gesture, so it reads as scroll-driven - while staying inside
// the "gentle depth shift, not a swoop" band the design ask called for.
//
// Tripled (30/75 -> 90/225) per a later design pass asking for a
// noticeably larger parallax shift: largest circles now travel 450px over
// that ~1200px window, smallest 180px over their ~940px window.
//
// Widened again (90/225 -> 60/250) AND switched from a linear to an eased
// (quadratic) size -> amplitude curve per a design pass calling the
// large-vs-small contrast "barely noticeable". The actual CIRCLE_CLASS_MAP
// size set is {40, 80, 175, 245, 300}px - under the old LINEAR mapping that
// clustered three of five sizes (80/175/245) in the visually-similar middle
// of the 90-225 band (110.8 / 160.1 / 196.5), so most circles on the page
// looked like they moved at roughly the same rate; only the single 40px and
// single 300px circle sat at the true extremes.
//
// A quadratic (`t ** 2`, t = normalized size 0..1) curve instead kept
// amplitude flat near the min for the whole small/mid-small end and only
// ramped up steeply as size approached the max:
//   40px  -> t=0     -> 60px   half-range
//   80px  -> t=0.154 -> 64.5px half-range
//   175px -> t=0.519 -> 111px  half-range
//   245px -> t=0.788 -> 178px  half-range
//   300px -> t=1      -> 250px half-range
// That fixed the two-extremes problem but created a NEW one, confirmed by a
// later round of live feedback still calling the result "almost identical"
// circle-to-circle: a smooth curve reproduces whatever unevenness the
// *inputs* have, and the real size set's pixel gaps are themselves uneven
// (40->80 is +40, 80->175 is +95, 175->245 is +70, 245->300 is +55). Squaring
// a small t (0 and 0.154 for the two smallest, most common decorative sizes)
// crammed their output within 4.5px of each other (60 vs 64.5, a 7.5%
// difference) - below what a viewer can attribute to anything other than
// noise - while saving essentially all of the differentiation for the top
// of the curve, where it was already least needed.
//
// Reworked again: quadratic FORMULA -> explicit per-size TABLE. Since the
// real circle-size set is small (5 values) and fixed (verified via
// CIRCLE_CLASS_MAP, and by grepping every Container's `classNames` triples -
// Header/Work/About/Skills/Testimonial/Footer.jsx - none pass a size token
// outside `circle-1`..`circle-5`), a hand-tuned lookup table is a more
// honest fit than a formula that assumes a smooth, continuous input: it lets
// every ADJACENT pair in the real set be deliberately spaced by a large,
// guaranteed ratio, independent of how close or far the underlying pixel
// sizes happen to sit.
//   40px  -> 50  half-range (100px total travel)
//   80px  -> 90  half-range (180px total travel) - 1.80x the 40px circle
//   175px -> 140 half-range (280px total travel) - 1.56x the 80px circle
//   245px -> 195 half-range (390px total travel) - 1.39x the 175px circle
//   300px -> 250 half-range (500px total travel) - 1.28x the 245px circle
// Every neighboring pair is now at least ~28% apart (versus the old
// system's worst pair at 7.5%), and the two smallest sizes - the pair that
// specifically read as "almost identical" - are now 80% apart.
//
// The largest bucket (300px -> 250) is left at EXACTLY its previous value on
// purpose, not rounded up for symmetry: Footer.jsx's own header comment
// documents a live-measured, Playwright-verified worst-case clearance of
// ~105px between the 300px circle's full downward swing and the SiteFooter
// bar at exactly halfRange=250. Raising it further would eat directly into
// that already-tight, previously-fixed margin, so all of this rework's added
// contrast comes from lifting the smaller/mid buckets instead of pushing the
// top any further.
//
// On top of the per-size base, each MOUNTED circle also gets a stable,
// randomized amplitude multiplier (see PARALLAX_AMPLITUDE_JITTER_MIN and the
// halfRangeRef lazy-init in Circle below) so two circles of the SAME size
// (e.g. Work.jsx's two circle-2/175px entries, Footer.jsx's two
// circle-3/80px entries, About.jsx's two circle-2/175px entries) don't sweep
// by the exact same amount either - mirrors driftRef's existing per-circle
// Math.random() pattern below. That multiplier only ever REDUCES a circle's
// amplitude below its size bucket's base (never above), so the per-size
// table above - including the Footer-safe 300px ceiling - remains a hard
// upper bound no randomized draw can exceed.
const PARALLAX_MIN_SIZE = 40;
const PARALLAX_MAX_SIZE = 300;
const PARALLAX_MIN_HALF_RANGE = 50; // smallest bucket (40px)
const PARALLAX_MAX_HALF_RANGE = 250; // largest bucket (300px) - unchanged, see above
const PARALLAX_AMPLITUDE_JITTER_MIN = 0.8; // per-circle draw: [0.8, 1.0] of its bucket's base

// Real circle-size set actually rendered across the app today (see the
// rework comment above for how this was verified), mapped to its hand-tuned
// half-range. Kept as an explicit table rather than derived from a formula -
// see that same comment for why a continuous curve is the wrong tool for
// this specific, small, unevenly-spaced input set.
const PARALLAX_HALF_RANGE_TABLE = [
    { size: 40, halfRange: PARALLAX_MIN_HALF_RANGE },
    { size: 80, halfRange: 90 },
    { size: 175, halfRange: 140 },
    { size: 245, halfRange: 195 },
    { size: 300, halfRange: PARALLAX_MAX_HALF_RANGE },
];

// Reads the circle's own pixel width back out of its Tailwind `w-[Npx]`
// utility (already resolved per-circle from CIRCLE_CLASS_MAP by the Circles
// component below) so parallax distance AND spring stiffness (see
// buildParallaxSpringConfig below - both axes read from the same raw size)
// can scale with size without threading a whole new prop through every
// Circles call-site's `classNames` triples.
const getCircleSize = (positionClassName) => {
    const match = positionClassName.match(/w-\[(\d+)px\]/);
    return match ? Number(match[1]) : PARALLAX_MIN_SIZE;
};

const getParallaxHalfRange = (size) => {
    const clampedSize = Math.min(Math.max(size, PARALLAX_MIN_SIZE), PARALLAX_MAX_SIZE);

    const exactEntry = PARALLAX_HALF_RANGE_TABLE.find((entry) => entry.size === clampedSize);
    if (exactEntry) {
        return exactEntry.halfRange;
    }

    // Defensive fallback - not reachable today (CIRCLE_CLASS_MAP only ever
    // defines the 5 sizes in the table above), but keeps behavior sane if a
    // new circle-N size token is ever added without updating the table:
    // linearly interpolate between the two nearest known sizes.
    let lower = PARALLAX_HALF_RANGE_TABLE[0];
    let upper = PARALLAX_HALF_RANGE_TABLE[PARALLAX_HALF_RANGE_TABLE.length - 1];
    for (let i = 0; i < PARALLAX_HALF_RANGE_TABLE.length - 1; i += 1) {
        if (clampedSize >= PARALLAX_HALF_RANGE_TABLE[i].size && clampedSize <= PARALLAX_HALF_RANGE_TABLE[i + 1].size) {
            lower = PARALLAX_HALF_RANGE_TABLE[i];
            upper = PARALLAX_HALF_RANGE_TABLE[i + 1];
            break;
        }
    }
    const span = upper.size - lower.size;
    const t = span > 0 ? (clampedSize - lower.size) / span : 0;
    return lower.halfRange + t * (upper.halfRange - lower.halfRange);
};

// Inertia on top of the scroll-linked parallax: `parallaxY` above still
// tracks scroll position exactly (raw target, unchanged), but the value
// actually bound to the OUTER wrapper's `style.y` (see the Circle component
// below) is a `useSpring(parallaxY, ...)` derivation instead of `parallaxY`
// itself - `useSpring` (confirmed exported from this project's pinned
// framer-motion 6.5.1 at node_modules/framer-motion/dist/es/value/
// use-spring.mjs, same verify-in-node_modules diligence this file's own
// `useScroll` header comment above already applied) returns a NEW motion
// value that eases/springs toward whatever the source value is set to,
// rather than snapping - so the circle keeps drifting for a moment and
// settles into position instead of tracking the scroll 1:1 with zero lag.
//
// Tuned for "gentle depth shift, not a swoop" (this file's own design
// language, see the PARALLAX_MIN/MAX_HALF_RANGE comment above) - i.e.
// noticeable lag/momentum with NO bouncy overshoot. A spring's overshoot
// behavior is governed by its damping ratio zeta = damping / (2 *
// sqrt(stiffness * mass)): zeta < 1 is underdamped (oscillates/overshoots
// before settling - the "bouncy" feel this design language explicitly
// rules out), zeta = 1 is critically damped (fastest approach to rest with
// no overshoot), zeta > 1 is overdamped (slower, still no overshoot). The
// ORIGINAL single global config was stiffness 120 / damping 22 / mass 1:
// critical damping there is 2 * sqrt(120 * 1) =~ 21.9, so damping 22 sat
// right at that boundary (zeta =~ 1.005) - settling inside ~5% of target in
// ~0.43s (solving (1 + wt) * e^(-wt) = 0.05, w = sqrt(stiffness / mass) =~
// 10.95 rad/s).
//
// Reworked: ONE global config -> a per-circle randomized config. With a
// single shared PARALLAX_SPRING_CONFIG, every circle's inertia was, by
// construction, identical - the exact same step-response curve and the
// exact same ~0.43s settle time for all 19 circles regardless of size.
// "Distinct amplitude, identical inertia" reads as barely more varied than
// "identical everything", which is exactly the second half of the live
// feedback this rework addresses.
//
// Each mounted circle now gets its OWN stiffness/damping (see
// buildParallaxSpringConfig and the springConfigRef lazy-init in Circle
// below), stable for that circle's whole mounted lifetime - same
// lazy-useRef pattern as driftRef/halfRangeRef, never re-rolled on
// re-render - built from two layers:
//   1. Size-correlated base stiffness, deliberately tied to the SAME size
//      axis that drives amplitude above, so the two axes read as one
//      coherent depth metaphor instead of two unrelated random systems:
//      bigger circles (which already sweep FURTHER, per the half-range
//      table above) also settle more slowly/"heavier", while smaller
//      circles (shorter sweep) settle snappier/"lighter" - reinforcing "big
//      = close & heavy", "small = far & light" instead of the two axes
//      fighting each other. Stiffness interpolates from
//      PARALLAX_STIFFNESS_MAX (smallest circles, snappiest) down to
//      PARALLAX_STIFFNESS_MIN (largest circles, weightiest) across the same
//      40-300px size range the amplitude table spans.
//   2. A per-instance random jitter on top of that size-derived base
//      (+/- PARALLAX_STIFFNESS_JITTER_RANGE) PLUS an independently
//      randomized target damping ratio (zeta, drawn fresh per circle from
//      [PARALLAX_ZETA_MIN, PARALLAX_ZETA_MAX]) - so two circles of the SAME
//      size (same base stiffness) still end up with genuinely different
//      springs, the same "no two identical even at the same size" goal the
//      amplitude jitter above targets.
//
// Critically, zeta is chosen FIRST and damping is SOLVED from it (damping =
// zeta * 2 * sqrt(stiffness * mass)) rather than randomizing damping
// directly - this is what actually guarantees "no bouncy overshoot" holds
// across the WHOLE randomized range, not just at one hand-picked
// stiffness/damping pair. Picking damping directly and hoping it stays
// above critical for every random stiffness draw would require re-deriving
// the safe damping floor per draw anyway; solving damping FROM a randomized
// zeta >= 1 gets that safety for free, by construction, for every possible
// stiffness/zeta combination - zeta can never fall below PARALLAX_ZETA_MIN
// (1.05), so no circle, at any random draw, can ever be underdamped.
//
// Range choices: PARALLAX_ZETA_MIN (1.05) mirrors this file's original
// "hair past critical" 1.005 safety margin, with slightly more headroom
// since it's now a random floor rather than one tuned point.
// PARALLAX_ZETA_MAX (1.35) is comfortably overdamped - visibly slower/softer
// settle than critical, still zero overshoot - without drifting into
// "sluggish/detached from the gesture" territory. Combined with the
// stiffness range, per-circle settle-to-5% time (same step-response math
// above) spans roughly ~0.28s (smallest circle, snappiest stiffness +
// lowest zeta draw) to ~0.8s (largest circle, softest stiffness + highest
// zeta draw) - bracketing the original single value (~0.43s) on BOTH sides
// rather than uniformly slowing down or speeding up every circle, so the
// page overall doesn't read as more sluggish, just more varied.
const PARALLAX_STIFFNESS_MIN = 70; // largest circles - weighty, slow settle
const PARALLAX_STIFFNESS_MAX = 170; // smallest circles - light, snappy settle
const PARALLAX_STIFFNESS_JITTER_RANGE = 0.15; // +/-15% per-circle draw on top of the size-derived base
const PARALLAX_ZETA_MIN = 1.05; // just past critical - never underdamped, never oscillates
const PARALLAX_ZETA_MAX = 1.35; // comfortably overdamped, still zero overshoot

// Builds a stable, randomized, per-circle spring config from that circle's
// own pixel size - see the rework comment above for the reasoning behind
// each piece. Called once per mount (see springConfigRef's lazy useRef in
// Circle below), never re-rolled on re-render.
const buildParallaxSpringConfig = (size) => {
    const clampedSize = Math.min(Math.max(size, PARALLAX_MIN_SIZE), PARALLAX_MAX_SIZE);
    const sizeT = (clampedSize - PARALLAX_MIN_SIZE) / (PARALLAX_MAX_SIZE - PARALLAX_MIN_SIZE);
    const baseStiffness = PARALLAX_STIFFNESS_MAX - sizeT * (PARALLAX_STIFFNESS_MAX - PARALLAX_STIFFNESS_MIN);
    const stiffnessJitter = 1 + (Math.random() * 2 - 1) * PARALLAX_STIFFNESS_JITTER_RANGE;
    const stiffness = baseStiffness * stiffnessJitter;
    const mass = 1;
    const zeta = PARALLAX_ZETA_MIN + Math.random() * (PARALLAX_ZETA_MAX - PARALLAX_ZETA_MIN);
    const damping = zeta * 2 * Math.sqrt(stiffness * mass);
    return { stiffness, damping, mass };
};

// Reduced motion: a spring's easing/lag is itself a form of motion beyond
// the reduced-motion baseline (mirrors this file's own opacity/scale/drift
// treatment elsewhere - `prefers-reduced-motion` exists to suppress exactly
// this class of purely-decorative movement). Rather than skip `useSpring`
// entirely (which would need a second hook-call path and risk violating the
// rules of hooks), it's configured to settle effectively instantly instead:
// extremely high stiffness with matching critical damping (2 * sqrt(1000 *
// 1) =~ 63.2) still guarantees zero overshoot, just collapsed to a
// sub-frame settle time - "collapse to instant/flat" rather than "skip the
// underlying feature", the same convention the appear-in animation and
// PARALLAX_MIN_HALF_RANGE's raw-0 assignment above already follow. Belt and
// suspenders: `parallaxY` itself is also pinned to a flat `0` under reduced
// motion (see the effect in Circle below) and never changes, so this
// spring's source never actually moves in that mode regardless.
const PARALLAX_SPRING_CONFIG_REDUCED = { stiffness: 1000, damping: 2 * Math.sqrt(1000), mass: 1 };

// ---------------------------------------------------------------------------
// Shared page-scroll ticker
// ---------------------------------------------------------------------------
// Replaces framer-motion's `useScroll({ target, offset })`. That hook DOES
// exist in this project's pinned framer-motion (6.5.1 - verified in
// node_modules, not assumed from the "^6.2.8" range), and it does emit
// changing values, but it delegates to @motionone/dom@10.12.0's `scroll()`,
// whose target-relative measurement is only taken:
//   * once, in a single requestAnimationFrame scheduled at subscribe time, and
//   * thereafter inside the window `scroll`/`resize` handlers.
// There is no observer on the document's own size. On this page the sections
// below the fold grow *after* mount (fonts, images, Sanity-fetched Work/
// Testimonial cards), so that one mount-time measurement is taken against a
// far shorter document and is simply wrong - measured live, every circle
// resolved to progress = 1 and sat pinned at +halfRange on first paint, and
// the values only became correct after the first scroll event forced a
// re-measure. Proof: reading the applied translateY at scrollY = 0 right
// after load, then scrolling away and back to the exact same scrollY = 0,
// produced different values for all 19 circles - e.g. +10.67px -> -10.67px,
// a full 100% of that circle's range.
//
// This ticker fixes that by (a) re-measuring whenever the document's size
// changes, not just on scroll/resize, and (b) deriving each circle's
// untransformed document position from an `offsetTop` walk rather than
// `getBoundingClientRect()`. `offsetTop` is a layout property and CSS
// transforms do not affect it, so the measurement can never be polluted by
// the parallax transform this very code applies - a `getBoundingClientRect()`
// read would feed each frame's output back into the next frame's input.
// (Verified live: the walk returns exactly `rect.top - appliedTranslateY`.)
//
// One passive scroll listener + one rAF for the whole page, shared by all 19
// circles, instead of 19 independent subscriptions. Measurement and update
// are separate passes so that all DOM reads for a frame happen together,
// before any writes - no layout thrashing.
const scrollSubscribers = new Set();
let scrollFrameId = null;
let measurePending = false;
let documentObserver = null;

const flushScrollFrame = () => {
    scrollFrameId = null;
    if (measurePending) {
        measurePending = false;
        scrollSubscribers.forEach((subscriber) => subscriber.measure());
    }
    const viewportHeight = window.innerHeight;
    const scrollY = window.pageYOffset;
    scrollSubscribers.forEach((subscriber) => subscriber.update(viewportHeight, scrollY));
};

const scheduleScrollFrame = (withMeasure) => {
    if (withMeasure) {
        measurePending = true;
    }
    if (scrollFrameId === null) {
        scrollFrameId = window.requestAnimationFrame(flushScrollFrame);
    }
};

const handlePageScroll = () => scheduleScrollFrame(false);
const handlePageResize = () => scheduleScrollFrame(true);

// Each subscriber is `{ measure(), update(viewportHeight, scrollY) }`.
const subscribeToPageScroll = (subscriber) => {
    const isFirst = scrollSubscribers.size === 0;
    scrollSubscribers.add(subscriber);

    if (isFirst) {
        window.addEventListener('scroll', handlePageScroll, { passive: true });
        window.addEventListener('resize', handlePageResize, { passive: true });
        // The piece @motionone/dom's `scroll()` is missing: late-arriving
        // content (fonts, images, Sanity-fetched cards) changes every
        // circle's document position long after mount without ever firing a
        // scroll or resize event.
        if (typeof ResizeObserver !== 'undefined') {
            documentObserver = new ResizeObserver(handlePageResize);
            documentObserver.observe(document.body);
        }
    }

    // Measure + position immediately rather than waiting for the first rAF,
    // so a circle is never painted at the wrong offset even for one frame.
    subscriber.measure();
    subscriber.update(window.innerHeight, window.pageYOffset);

    return () => {
        scrollSubscribers.delete(subscriber);
        if (scrollSubscribers.size > 0) {
            return;
        }
        window.removeEventListener('scroll', handlePageScroll);
        window.removeEventListener('resize', handlePageResize);
        if (documentObserver) {
            documentObserver.disconnect();
            documentObserver = null;
        }
        if (scrollFrameId !== null) {
            window.cancelAnimationFrame(scrollFrameId);
            scrollFrameId = null;
        }
        measurePending = false;
    };
};

// Distance from the top of the document to the element's top border edge,
// ignoring any CSS transform on the element or its ancestors (see the ticker
// comment above for why that matters).
const getDocumentTop = (node) => {
    let top = 0;
    let current = node;
    while (current) {
        top += current.offsetTop;
        current = current.offsetParent;
    }
    return top;
};

// How far outside the viewport a circle's float keeps running, so it is
// already moving by the time it scrolls into view.
const FLOAT_VISIBILITY_MARGIN = '200px';

// WCAG 2.2.2 (Pause, Stop, Hide): the float stops on its own after about
// three cycles and never runs longer than ~30 s of on-screen time.
const FLOAT_MAX_CYCLES = 3;
const FLOAT_MAX_SECONDS = 30;

const getFloatIterations = (durationSeconds) =>
    Math.max(1, Math.min(FLOAT_MAX_CYCLES, Math.floor(FLOAT_MAX_SECONDS / durationSeconds)));

// Adapted (technique only, not literal code) from a Next.js/TSX
// "FloatingBubblesBackground" reference's `<motion.circle>` sub-component:
// each bubble there fades/scales in from nothing, then drifts forever
// (opacity pulse + scale "breathing" + a small randomized xy wander), each
// on its own randomized duration so a page full of bubbles never moves in
// lockstep. That reference animates literal SVG `<circle>` elements; this
// codebase's circles are plain gradient `<div>` blobs (see CIRCLE_TYPE_MAP
// above), so only the technique carries over - same animated properties
// (opacity/scale/position), applied to a motion.div instead of an SVG attr.
//
// Two-phase, not one continuous keyframe loop: a single
// `animate={{ opacity: [0, restOpacity, ...], transition: { repeat: Infinity
// } }}` would replay the entire keyframe array - including the "fade in from
// 0" leg - every loop, i.e. the circle would visibly vanish and reappear
// forever instead of appearing once and then drifting. Instead:
// `whileInView` first plays a one-shot appear (`initial` -> resting
// opacity/scale/position), and `onAnimationComplete` flips `hasAppeared`,
// swapping the `whileInView` target to the perpetual float keyframes - since
// the element is already "in view" the swap animates smoothly on from
// wherever the appear landed, with no pop. `onAnimationComplete` never fires
// again once the float loop starts (framer-motion doesn't call it for
// `repeat: Infinity`, since that animation never naturally completes), so
// there's no risk of re-entering the appear branch.
// (Update: the float phase now runs as a CSS animation - `hasAppeared` adds
// the `.circle-float` class instead of swapping the `whileInView` target; see
// `floatStyle` in Circle below. It is no longer endless either: it runs up to
// 3 cycles, at most 30 s, then rests - see getFloatIterations.)
//
// Reduced motion: mirrors withMotionWrap.js's own established convention
// (collapse the initial state to the final value and zero the transition
// duration) rather than skipping the motion.div outright - the appear-in is
// meaningful (it's how the circle becomes visible at all), so it still
// happens, just instantly; only the perpetual drift/pulse - purely
// decorative, looping forever - is skipped, which is exactly the class of
// motion `prefers-reduced-motion` exists to suppress.
// Two-DOM-node structure (required for the parallax below to coexist with
// the appear/float animation): framer-motion's `animate`/`whileInView`
// keyframes and a scroll-linked motion value both ultimately want to drive
// the same `transform` CSS property, and on a single element the
// `animate`-driven system wins every frame, silently discarding whichever
// value came in via `style`. Splitting into an OUTER wrapper (parallax only)
// and an INNER circle (appear/float only) sidesteps this entirely - two
// separate elements each get their own transform context, and the INNER
// element's transform then composes additively on top of the OUTER's when
// the browser paints, with no fight over which system "wins".
//
// - OUTER: carries the position + size classes (so it occupies the exact
//   same box the old single div did) and the scroll-linked `y` parallax
//   style. No appear/float logic lives here.
// - INNER: `absolute inset-0 rounded-full` + the gradient, and every bit of
//   the existing appear-in/float animation, unchanged.
const Circle = ({ positionClassName, gradientClassName, restOpacity }) => {
    const shouldReduceMotion = useReducedMotion();
    const [hasAppeared, setHasAppeared] = useState(false);
    const wrapperRef = useRef(null);

    // Stable per-instance randomization - computed once (lazy ref init, not
    // re-rolled on every render) so a given circle keeps the same duration/
    // drift for its whole mounted lifetime, mirroring the reference's own
    // per-bubble `Math.random()` call.
    const driftRef = useRef(null);
    if (driftRef.current === null) {
        driftRef.current = {
            duration: 6 + Math.random() * 6, // 6-12s, randomized per circle
            driftX: Math.random() * 16 - 8, // +/-8px, subtle
            driftY: Math.random() * 16 - 8, // +/-8px, subtle
        };
    }
    const { duration, driftX, driftY } = driftRef.current;

    // Per-circle parallax half-range, sized once from this circle's own
    // width (see getParallaxHalfRange above) and kept stable for the
    // component's lifetime the same way driftRef is. The random jitter
    // multiplier (see PARALLAX_AMPLITUDE_JITTER_MIN above) is applied here,
    // once, rather than inside getParallaxHalfRange itself - that function's
    // job is the deterministic size->base-range lookup (and its defensive
    // interpolation fallback), kept pure/testable; the per-instance random
    // draw is a separate concern layered on top, same separation of
    // responsibilities buildParallaxSpringConfig below follows.
    const halfRangeRef = useRef(null);
    if (halfRangeRef.current === null) {
        const size = getCircleSize(positionClassName);
        const baseHalfRange = getParallaxHalfRange(size);
        const amplitudeJitter = PARALLAX_AMPLITUDE_JITTER_MIN + Math.random() * (1 - PARALLAX_AMPLITUDE_JITTER_MIN);
        halfRangeRef.current = baseHalfRange * amplitudeJitter;
    }
    const halfRange = halfRangeRef.current;

    // Per-circle spring config (stiffness/damping/mass), randomized once
    // from this circle's own size and kept stable for its whole mounted
    // lifetime - see buildParallaxSpringConfig above for the full reasoning.
    const springConfigRef = useRef(null);
    if (springConfigRef.current === null) {
        springConfigRef.current = buildParallaxSpringConfig(getCircleSize(positionClassName));
    }
    const springConfig = springConfigRef.current;

    // Scoped to this circle's OWN wrapper box (not a global page-scroll
    // percentage, which would barely move across a long page). The progress
    // window spans the entire time the circle is passing through the
    // viewport: 0 the moment its top edge reaches the viewport bottom, 1 the
    // moment its bottom edge reaches the viewport top - the same window the
    // previous `useScroll({ offset: ['start end', 'end start'] })` described,
    // just measured by the ticker above instead (see its comment for why the
    // hook's own measurement was unreliable here).
    const parallaxY = useMotionValue(0);

    useEffect(() => {
        const node = wrapperRef.current;
        if (shouldReduceMotion || !node) {
            parallaxY.set(0);
            return undefined;
        }

        // Re-measured only when the page's geometry actually changes; the
        // per-scroll path below is then pure arithmetic with zero DOM reads.
        const base = { top: 0, height: 0 };

        const measure = () => {
            base.top = getDocumentTop(node);
            base.height = node.offsetHeight;
        };

        const update = (viewportHeight, scrollY) => {
            const travel = viewportHeight + base.height;
            if (travel <= 0) {
                return;
            }
            const topInViewport = base.top - scrollY;
            const rawProgress = (viewportHeight - topInViewport) / travel;
            const progress = Math.min(Math.max(rawProgress, 0), 1);
            // Sign flipped (was `(progress * 2 - 1) * halfRange`) per a
            // design pass asking for the parallax direction to reverse:
            // previously translateY ran -halfRange -> +halfRange (downward)
            // as progress went 0 -> 1 while scrolling down; negating the
            // whole expression makes it run +halfRange -> -halfRange
            // (upward) instead, without touching the appear/float
            // "breathing" animation on the separate INNER element below.
            parallaxY.set((1 - progress * 2) * halfRange);
        };

        return subscribeToPageScroll({ measure, update });
    }, [shouldReduceMotion, halfRange, parallaxY]);

    // Derived, not primary: `parallaxY` above stays the raw scroll-driven
    // target (the ticker's `update()` above still writes straight into it,
    // unchanged), and this is the value actually bound to the OUTER
    // wrapper's `style.y` below - see the buildParallaxSpringConfig comment
    // near the top of this file for the damping-ratio math behind these
    // numbers (now per-circle, via `springConfig` above) and the
    // reduced-motion handling.
    const springParallaxY = useSpring(
        parallaxY,
        shouldReduceMotion ? PARALLAX_SPRING_CONFIG_REDUCED : springConfig
    );

    const restingAnimate = { opacity: restOpacity, scale: 1, x: 0, y: 0 };
    // The float phase is a CSS animation (`.circle-float` in Circles.css),
    // not a framer-motion `repeat: Infinity` loop: framer-motion v6 ran that
    // loop in JS on the main thread every frame for all ~24 circles, even
    // off-screen. framer-motion now only plays the one-off appear-in; once it
    // completes, the class below starts the same rest -> drift -> rest cycle
    // on the compositor, with this circle's own values passed as CSS custom
    // properties.
    const isFloating = hasAppeared && !shouldReduceMotion;
    const [isOnScreen, setIsOnScreen] = useState(true);

    useEffect(() => {
        const node = wrapperRef.current;
        if (!isFloating || !node || typeof IntersectionObserver === 'undefined') {
            return undefined;
        }
        const observer = new IntersectionObserver(
            ([entry]) => setIsOnScreen(entry.isIntersecting),
            { rootMargin: FLOAT_VISIBILITY_MARGIN }
        );
        observer.observe(node);
        return () => observer.disconnect();
    }, [isFloating]);

    const floatStyle = {
        '--circle-float-duration': `${duration}s`,
        '--circle-float-iterations': getFloatIterations(duration),
        '--circle-float-x': `${driftX}px`,
        '--circle-float-y': `${driftY}px`,
        '--circle-rest-opacity': restOpacity,
        '--circle-float-opacity': restOpacity * 0.7,
        // Chromium still does main-thread style work for running CSS
        // animations on off-screen elements, so the float is paused while
        // this circle is out of view.
        animationPlayState: isOnScreen ? 'running' : 'paused',
    };

    return (
        <motion.div
            ref={wrapperRef}
            className={`absolute ${positionClassName}`}
            // Reduced motion: pure decorative scroll-driven movement, exactly
            // what `prefers-reduced-motion` exists to suppress - skipped
            // entirely (static `0`) rather than collapsed to a no-op
            // transform, mirroring how the appear-in below still happens
            // (just instantly) while only the perpetual drift is skipped.
            // Bound to `springParallaxY` (the spring-eased derivation of
            // `parallaxY`, see above), not `parallaxY` itself, so the
            // parallax has inertia instead of tracking scroll 1:1.
            style={{ y: shouldReduceMotion ? 0 : springParallaxY }}
        >
            <motion.div
                className={`circle absolute inset-0 rounded-full ${gradientClassName}${isFloating ? ' circle-float' : ''}`}
                style={floatStyle}
                initial={{
                    opacity: shouldReduceMotion ? restOpacity : 0,
                    scale: shouldReduceMotion ? 1 : 0.8,
                }}
                whileInView={restingAnimate}
                // `amount: 0` (not the `0.2` used elsewhere in this codebase, e.g.
                // withMotionWrap.js/AnimatedTabs.jsx's real content reveals) -
                // deliberate, not copy-paste drift. These circles are oversized
                // decorative blobs deliberately positioned by CIRCLE_CLASS_MAP so
                // many sit mostly (sometimes >80%) off the edge of their section
                // on narrow viewports (e.g. `circle-position-3`'s `left-[84%]`
                // combined with a 300px-wide `circle-1` box overflows a ~390px
                // mobile viewport almost entirely). A 0.2 (20%-visible) threshold
                // measured live on mobile: several circles never reached 20%
                // intersection at any scroll position and so never appeared at
                // all - a real regression versus the pre-animation static divs,
                // which had no visibility gate. `amount: 0` fires as soon as any
                // pixel intersects, which is the correct bar for a background
                // decoration that only needs to *exist* once its section is
                // anywhere near view.
                viewport={{ once: true, amount: 0 }}
                onAnimationComplete={() => setHasAppeared(true)}
                transition={{ duration: shouldReduceMotion ? 0 : 0.8, ease: EASE_EMPHASIS }}
            />
        </motion.div>
    );
};

const Circles = ({classNames = []}) => {
    return (
        <div className="circles absolute w-full h-full z-0">
            {
                classNames.map(c => {
                    const typeToken = c.find(token => CIRCLE_TYPE_MAP[token]);
                    const { gradient = '', restOpacity = 1 } = typeToken ? CIRCLE_TYPE_MAP[typeToken] : {};
                    // Position + size tokens go on the OUTER wrapper; the
                    // gradient class goes on the INNER circle. See the
                    // Circle component above for why these must live on two
                    // separate elements.
                    const positionClassName = c
                        .filter(token => !CIRCLE_TYPE_MAP[token])
                        .map(token => CIRCLE_CLASS_MAP[token] || '')
                        .join(' ');

                    return (
                        <Circle
                            key={c.join(' ')}
                            positionClassName={positionClassName}
                            gradientClassName={gradient}
                            restOpacity={restOpacity}
                        />
                    )
                })
            }

        </div>
    );
};

export default Circles;
