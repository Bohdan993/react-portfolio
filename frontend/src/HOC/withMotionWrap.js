
import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { EASE_EMPHASIS } from '../Constants/motion';

// Restrained reveal: explicit at-rest starting state (no more render-then-jump
// from the missing `initial`), a clean two-keyframe fade+rise (no more
// re-triggering keyframe array), and `viewport={{ once: true }}` so each
// section reveals exactly once per page load. Travel distance reduced from
// 100px to 24px to match the restrained style. `--ease-emphasis` in
// index.css is the same curve as the array below (cubic-bezier(0.22, 1,
// 0.36, 1)) - framer-motion transitions take a JS easing array, not a CSS
// custom property, so it comes from EASE_EMPHASIS (Constants/motion.js).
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
//
// `amount: 'some'` (not a fraction like 0.2): a fractional amount is a share
// of the section's OWN area, so a section taller than 1/amount viewports
// (Work on a phone, any section at 400% zoom) could never reach it and stayed
// transparent forever with its links still focusable. 'some' fires as soon as
// any part is visible; the -10% bottom margin keeps the reveal starting a
// little inside the viewport so it still plays on screen.
const withMotionWrap = (Component, classNames) => function HOC(props) {
    const shouldReduceMotion = useReducedMotion();
    return (
        <motion.div
            initial={{ y: shouldReduceMotion ? 0 : 24, opacity: shouldReduceMotion ? 1 : 0 }}
            whileInView={{ y: 0, opacity: 1 }}
            viewport={{ once: true, amount: 'some', margin: '0px 0px -10% 0px' }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.4, ease: EASE_EMPHASIS }}
            className={`${classNames} app__flex`}
        >
            <Component {...props}/>
        </motion.div>

    );
}

export default withMotionWrap;