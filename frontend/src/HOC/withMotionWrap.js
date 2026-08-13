
import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

// Restrained reveal: explicit at-rest starting state (no more render-then-jump
// from the missing `initial`), a clean two-keyframe fade+rise (no more
// re-triggering keyframe array), and `viewport={{ once: true }}` so each
// section reveals exactly once per page load. Travel distance reduced from
// 100px to 24px to match the restrained style. `--ease-emphasis` in
// index.css is the same curve as the array below (cubic-bezier(0.22, 1,
// 0.36, 1)) - framer-motion transitions take a JS easing array, not a CSS
// custom property, so it's hardcoded here.
//
// `useReducedMotion()` supplements the app-level `<MotionConfig
// reducedMotion="user">` (App.jsx): that wrapper only neutralizes
// transform-based props (x/y/scale/rotate - see framer-motion's own
// `isTransformProp` gate), by design, treating opacity fades as not
// motion-sickness-inducing. That leaves the fade itself still animating
// under prefers-reduced-motion. To make revealed content immediately visible
// with zero animation (not just zero translate), we also collapse the
// initial state to the final values and zero the transition duration here
// when the user prefers reduced motion.
const withMotionWrap = (Component, classNames) => function HOC(props) {
    const shouldReduceMotion = useReducedMotion();
    return (
        <motion.div
            initial={{ y: shouldReduceMotion ? 0 : 24, opacity: shouldReduceMotion ? 1 : 0 }}
            whileInView={{ y: 0, opacity: 1 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.4, ease: [0.22, 1, 0.36, 1] }}
            className={`${classNames} app__flex`}
        >
            <Component {...props}/>
        </motion.div>

    );
}

export default withMotionWrap;