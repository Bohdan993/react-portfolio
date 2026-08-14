import React from 'react';
import { motion, useScroll } from 'framer-motion';

// Round 4b - top scroll-progress bar. useScroll() is the correct,
// non-deprecated framer-motion v6 API (available since framer-motion 6.x;
// confirmed present in the installed v6.5.1 dist bundle) and hands back
// scrollYProgress: a MotionValue driven directly off the raw window-scroll
// y-progress on every scroll event - there is no spring/smoothing applied
// unless a consumer explicitly wraps it in useSpring(), which this
// component does not do. useViewportScroll was the older name for this
// same hook and is now a deprecated wrapper (it logs a console warning on
// every mount, including in production builds) - useScroll() replaces it
// here with identical behavior since no container/target scoping option is
// used. That means it is a genuine 1:1 scroll-linked value, not a timed
// animation, so it is intentionally exempt from this app's
// prefers-reduced-motion handling (index.css's reduced-motion block only
// collapses animation/transition *durations*, which doesn't apply here
// since scaleX tracks scroll position directly with no duration of its own).
const ScrollProgress = () => {
    const { scrollYProgress } = useScroll();

    return (
        // Fixed to the viewport, above the glass Navbar (z-[2]) but below the
        // Navigation dot-rail / SocialMedia rail (z-index: 10, both vertically
        // centered / bottom-pinned so they never overlap this thin top strip
        // anyway). origin-left (transform-origin: 0% 50%, same as "left")
        // + scaleX (rather than animating width) keeps this GPU-composited
        // instead of triggering layout on every scroll frame.
        <motion.div
            className="fixed top-0 left-0 w-full h-[3px] z-[3] bg-secondary-dark origin-left"
            style={{ scaleX: scrollYProgress }}
            aria-hidden="true"
        />
    );
};

export default ScrollProgress;
