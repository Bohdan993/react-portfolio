import React from 'react';
import { motion, useScroll } from 'framer-motion';
import './ScrollProgress.scss';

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
        <motion.div
            className="app__scroll-progress"
            style={{ scaleX: scrollYProgress }}
            aria-hidden="true"
        />
    );
};

export default ScrollProgress;
