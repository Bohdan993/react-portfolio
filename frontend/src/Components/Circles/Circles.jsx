import React, { useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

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
// intentional resting opacity (0.28/0.35/0.53/0.84) with whatever the
// animation happened to be mid-cycle.
const CIRCLE_TYPE_MAP = {
    'circle-type-1': { gradient: 'bg-[linear-gradient(to_right_top,#009951,#14ae5c,#85e0a3,#aff4c6,#cff7d3)]', restOpacity: 0.53 },
    'circle-type-2': { gradient: 'bg-[linear-gradient(to_left,#009951,#14ae5c,#85e0a3,#aff4c6,#cff7d3)]', restOpacity: 0.28 },
    'circle-type-3': { gradient: 'bg-[linear-gradient(to_right_bottom,#009951,#14ae5c,#85e0a3,#aff4c6,#cff7d3)]', restOpacity: 0.35 },
    'circle-type-4': { gradient: 'bg-[linear-gradient(to_bottom,#009951,#14ae5c,#85e0a3,#aff4c6,#cff7d3)]', restOpacity: 0.53 },
    'circle-type-5': { gradient: 'bg-[linear-gradient(to_top,#009951,#14ae5c,#85e0a3,#aff4c6,#cff7d3)]', restOpacity: 0.84 },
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
const Circle = ({ className, restOpacity }) => {
    const shouldReduceMotion = useReducedMotion();
    const [hasAppeared, setHasAppeared] = useState(false);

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

    const restingAnimate = { opacity: restOpacity, scale: 1, x: 0, y: 0 };
    const floatAnimate = {
        opacity: [restOpacity, restOpacity * 0.7, restOpacity],
        scale: [1, 1.06, 1],
        x: [0, driftX, 0],
        y: [0, driftY, 0],
    };

    return (
        <motion.div
            className={`circle absolute rounded-full ${className}`}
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
    );
};

const Circles = ({classNames = []}) => {
    return (
        <div className="circles absolute w-full h-full z-0">
            {
                classNames.map(c => {
                    const typeToken = c.find(token => CIRCLE_TYPE_MAP[token]);
                    const { gradient = '', restOpacity = 1 } = typeToken ? CIRCLE_TYPE_MAP[typeToken] : {};
                    const resolvedClasses = c
                        .map(token => (CIRCLE_TYPE_MAP[token] ? gradient : CIRCLE_CLASS_MAP[token] || ''))
                        .join(' ');

                    return (
                        <Circle key={c.join(' ')} className={resolvedClasses} restOpacity={restOpacity} />
                    )
                })
            }

        </div>
    );
};

export default Circles;
