import React, { useEffect, useRef, useState } from "react";
import { animate, useInView, useReducedMotion } from "framer-motion";

const COUNT_DURATION_S = 1.6;

// Counts from 0 to `target` once, when the number scrolls fully into view.
// The animated text is aria-hidden; a sr-only twin carries the final value so
// assistive tech never reads an intermediate count. The visual span is a
// block, so its box is always the full card width and never resizes while
// counting (the text is left-aligned, so a glyph-width change of a few px
// between digits shifts nothing); tabular-nums keeps digits as even as the
// font allows.
const CountUp = ({ target, suffix = "", delay = 0 }) => {
  const ref = useRef(null);
  const shouldReduceMotion = useReducedMotion();
  const isInView = useInView(ref, { once: true, amount: "all" });
  // jsdom and very old browsers have no IntersectionObserver: count on mount
  // instead of never.
  const canObserve = typeof IntersectionObserver !== "undefined";
  const shouldCount = !shouldReduceMotion && (isInView || !canObserve);
  const [current, setCurrent] = useState(shouldReduceMotion ? target : 0);
  const finalText = `${target}${suffix}`;

  useEffect(() => {
    if (shouldReduceMotion) {
      setCurrent(target);
      return undefined;
    }
    if (!shouldCount) return undefined;
    const controls = animate(0, target, {
      duration: COUNT_DURATION_S,
      ease: "easeOut",
      delay,
      onUpdate: setCurrent,
    });
    return () => controls.stop();
  }, [shouldCount, shouldReduceMotion, target, delay]);

  return (
    <>
      <span
        ref={ref}
        aria-hidden="true"
        className="block tabular-nums"
      >
        {`${Math.round(current)}${suffix}`}
      </span>
      <span className="sr-only">{finalText}</span>
    </>
  );
};

export default CountUp;
