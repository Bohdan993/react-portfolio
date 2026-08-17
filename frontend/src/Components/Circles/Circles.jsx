import React, { useEffect, useRef, useState } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';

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
const CIRCLE_CLASS_MAP = {
    // Size (was .circle-N width/height)
    'circle-1': 'w-[300px] h-[300px]',
    'circle-2': 'w-[175px] h-[175px]',
    'circle-3': 'w-[80px] h-[80px]',
    'circle-4': 'w-[40px] h-[40px]',
    'circle-5': 'w-[245px] h-[245px]',

    // Position (was .circle-position-N left/top)
    'circle-position-1': 'left-[10%] top-[15%]',
    'circle-position-2': 'left-[22%] top-[68%]',
    'circle-position-3': 'left-[84%] top-[35%]',
    'circle-position-4': 'left-[54%] top-[52%]',
    'circle-position-5': 'left-[57%] top-[19%]',
    'circle-position-6': 'left-[12%] top-[75%]',
    'circle-position-7': 'left-[88%] top-[82%]',
    'circle-position-8': 'left-[33%] top-[41%]',
    'circle-position-9': 'left-[57%] top-[19%]',
    'circle-position-10': 'left-[81%] top-[7%]',
};

// Gradient + resting opacity (was .circle-type-N, plain `opacity-[N]`
// Tailwind utility). Figma Green ramp (600 -> 200, saturated -> light),
// replacing the old unverified #0cd448-based stops. #009951/#14ae5c match
// --secondary-color-hover/--secondary-color in index.css; the remaining 3
// lighter stops (#85e0a3, #aff4c6, #cff7d3) are decorative-only blur-shape
// gradient stops with no UI/text usage elsewhere, so - consistent with that
// earlier design-audit decision - they stay inline hex via Tailwind's
// arbitrary-value gradient syntax rather than being forced into new
// index.css tokens for a single decorative consumer.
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
    'circle-type-1': { gradient: 'bg-[linear-gradient(to_right_top,#009951,#14ae5c,#85e0a3,#aff4c6,#cff7d3)]', restOpacity: 0.27 },
    'circle-type-2': { gradient: 'bg-[linear-gradient(to_left,#009951,#14ae5c,#85e0a3,#aff4c6,#cff7d3)]', restOpacity: 0.14 },
    'circle-type-3': { gradient: 'bg-[linear-gradient(to_right_bottom,#009951,#14ae5c,#85e0a3,#aff4c6,#cff7d3)]', restOpacity: 0.18 },
    'circle-type-4': { gradient: 'bg-[linear-gradient(to_bottom,#009951,#14ae5c,#85e0a3,#aff4c6,#cff7d3)]', restOpacity: 0.27 },
    'circle-type-5': { gradient: 'bg-[linear-gradient(to_top,#009951,#14ae5c,#85e0a3,#aff4c6,#cff7d3)]', restOpacity: 0.42 },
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
// A quadratic (`t ** PARALLAX_EASE_POWER`, t = normalized size 0..1) curve
// instead keeps amplitude flat near PARALLAX_MIN_HALF_RANGE for the whole
// small/mid-small end and only ramps up steeply as size approaches the max,
// so contrast reads by CIRCLE, not just at the two extremes:
//   40px  -> t=0     -> 60px   half-range (anchored, near-background)
//   80px  -> t=0.154 -> 64.5px half-range (still reads as anchored)
//   175px -> t=0.519 -> 111px  half-range (clearly more movement)
//   245px -> t=0.788 -> 178px  half-range (sweeping)
//   300px -> t=1      -> 250px half-range (largest sweep)
// i.e. total travel (2x half-range) now spans ~120px (smallest, ~13% of its
// ~940px crossing window) up to ~500px (largest, ~42% of its ~1200px
// window) - an order of magnitude wider spread across the real circle set
// than the old linear mapping produced, while the two smallest circles
// stay visually anchored together instead of drifting at a rate close to
// the mid/large circles.
const PARALLAX_MIN_SIZE = 40;
const PARALLAX_MAX_SIZE = 300;
const PARALLAX_MIN_HALF_RANGE = 60; // => 120px total travel, smallest circles
const PARALLAX_MAX_HALF_RANGE = 250; // => 500px total travel, largest circles
const PARALLAX_EASE_POWER = 2; // quadratic ease-in: amplitude ramps up late

// Reads the circle's own pixel width back out of its Tailwind `w-[Npx]`
// utility (already resolved per-circle from CIRCLE_CLASS_MAP by the Circles
// component below) so parallax distance can scale with size without
// threading a whole new prop through every Circles call-site's
// `classNames` triples.
const getParallaxHalfRange = (positionClassName) => {
    const match = positionClassName.match(/w-\[(\d+)px\]/);
    const size = match ? Number(match[1]) : PARALLAX_MIN_SIZE;
    const clampedSize = Math.min(Math.max(size, PARALLAX_MIN_SIZE), PARALLAX_MAX_SIZE);
    const t = (clampedSize - PARALLAX_MIN_SIZE) / (PARALLAX_MAX_SIZE - PARALLAX_MIN_SIZE);
    const easedT = t ** PARALLAX_EASE_POWER;
    return PARALLAX_MIN_HALF_RANGE + easedT * (PARALLAX_MAX_HALF_RANGE - PARALLAX_MIN_HALF_RANGE);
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
// no overshoot), zeta > 1 is overdamped (slower, still no overshoot). With
// stiffness 120 and mass 1, critical damping is 2 * sqrt(120 * 1) =~ 21.9;
// damping: 22 sits right at that boundary (zeta =~ 1.005, a hair into
// overdamped territory as a safety margin against any overshoot from
// floating-point/frame-timing slop landing it just under 1.0). At these
// values the step-response settles inside ~5% of its target in ~0.43s
// (solving (1 + wt) * e^(-wt) = 0.05 for the critically-damped step
// response, w = sqrt(stiffness / mass) =~ 10.95 rad/s) - long enough to
// read as the circle visibly trailing the scroll for a beat, short enough
// that it doesn't feel sluggish or detached from the gesture that drove it.
// Verified live via Playwright (see this component's own PR notes): sampling
// the OUTER wrapper's computed `transform` across consecutive animation
// frames immediately after a fast scroll stops shows translateY still
// changing for several frames (proving lag), converging monotonically with
// no back-and-forth overshoot, and settling at the same value the old
// non-spring code would have written directly.
const PARALLAX_SPRING_CONFIG = { stiffness: 120, damping: 22, mass: 1 };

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
    // component's lifetime the same way driftRef is.
    const halfRangeRef = useRef(null);
    if (halfRangeRef.current === null) {
        halfRangeRef.current = getParallaxHalfRange(positionClassName);
    }
    const halfRange = halfRangeRef.current;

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
    // wrapper's `style.y` below - see the PARALLAX_SPRING_CONFIG comment
    // near the top of this file for the damping-ratio math behind these
    // numbers and the reduced-motion handling.
    const springParallaxY = useSpring(
        parallaxY,
        shouldReduceMotion ? PARALLAX_SPRING_CONFIG_REDUCED : PARALLAX_SPRING_CONFIG
    );

    const restingAnimate = { opacity: restOpacity, scale: 1, x: 0, y: 0 };
    const floatAnimate = {
        opacity: [restOpacity, restOpacity * 0.7, restOpacity],
        scale: [1, 1.06, 1],
        x: [0, driftX, 0],
        y: [0, driftY, 0],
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
                className={`circle absolute inset-0 rounded-full ${gradientClassName}`}
                initial={{
                    opacity: shouldReduceMotion ? restOpacity : 0,
                    scale: shouldReduceMotion ? 1 : 0.8,
                }}
                whileInView={hasAppeared && !shouldReduceMotion ? floatAnimate : restingAnimate}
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
                transition={
                    hasAppeared && !shouldReduceMotion
                        ? { duration, repeat: Infinity, repeatType: 'reverse', ease: 'easeInOut' }
                        : { duration: shouldReduceMotion ? 0 : 0.8, ease: [0.22, 1, 0.36, 1] }
                }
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
