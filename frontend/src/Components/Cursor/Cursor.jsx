import React, { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import './Cursor.scss';

// Same delegated-listener target set on both the hover-trigger and the
// gate-check below - native <a>/<button>, ARIA role="button" custom
// controls, and MUI's .MuiButtonBase-root (Work filter chips, Testimonial
// prev/next arrows, and any other ButtonBase-driven control). Covers
// Navbar links, Navigation scroll-spy dots, SocialMedia icons, Work filter
// chips, Testimonial controls, and Footer links with zero per-component
// wiring - purely via document-level event delegation.
const INTERACTIVE_SELECTOR = 'a, button, [role="button"], .MuiButtonBase-root';

const prefersFinePointer = () =>
  typeof window !== 'undefined'
  && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

// Custom pointer-follow cursor (ring + dot). Deliberately gated behind two
// independent checks combined into a single `enabled` boolean:
//   - pointerFine: touch/coarse-pointer devices (mobile, most tablets) never
//     get this - re-checked live via a matchMedia change listener so a
//     2-in-1 laptop switching from mouse to touch mid-session degrades
//     cleanly back to the native cursor.
//   - !shouldReduceMotion: a decorative pointer-chasing element has zero
//     functional value, so prefers-reduced-motion disables it entirely
//     rather than downgrading to an instant-tracking fallback - matches
//     this app's other reduced-motion decisions (see withMotionWrap.js).
// When disabled, the component renders null, attaches zero listeners, and
// never touches document.body's class - the page behaves exactly as it
// does today.
const Cursor = () => {
  const ringRef = useRef(null);
  const dotRef = useRef(null);
  const shouldReduceMotion = useReducedMotion();
  const [pointerFine, setPointerFine] = useState(prefersFinePointer);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return undefined;
    }

    const query = window.matchMedia('(hover: hover) and (pointer: fine)');
    const handleChange = (event) => setPointerFine(event.matches);

    query.addEventListener('change', handleChange);
    return () => query.removeEventListener('change', handleChange);
  }, []);

  const enabled = pointerFine && !shouldReduceMotion;

  useEffect(() => {
    if (!enabled) {
      return undefined;
    }

    const ring = ringRef.current;
    const dot = dotRef.current;
    if (!ring || !dot) {
      return undefined;
    }

    document.body.classList.add('custom-cursor-active');

    // Direct DOM mutation through refs on every pointermove - not React
    // state, which would force a re-render per pixel (a real perf problem).
    // Both elements receive the identical transform string. The leading
    // `translate(-50%, -50%)` centers each element on the pointer point (a
    // percentage translate resolves against the element's own border-box
    // size, so this keeps working correctly even mid-transition while the
    // dot's width/height are animating on hover - see Cursor.scss). The dot
    // has no CSS transition on transform (instant 1:1 tracking) while the
    // ring's `transition: transform var(--duration-cursor-lag)` (see
    // Cursor.scss) is what produces its ~80ms trailing lag - the lag lives
    // entirely in CSS, not in this handler.
    const handlePointerMove = (event) => {
      const transform =
        `translate(-50%, -50%) translate(${event.clientX}px, ${event.clientY}px)`;
      dot.style.transform = transform;
      ring.style.transform = transform;
    };

    // pointerover/pointerout bubble (mouseenter/mouseleave don't), so a
    // single document-level listener catches every interactive element
    // anywhere in the tree without per-component wiring. Binary state only:
    // images and plain text never match the selector, so they never trigger
    // the hover-morph.
    const handlePointerOver = (event) => {
      if (event.target?.closest?.(INTERACTIVE_SELECTOR)) {
        ring.classList.add('cursor-hover');
        dot.classList.add('cursor-hover');
      }
    };

    const handlePointerOut = (event) => {
      if (event.target?.closest?.(INTERACTIVE_SELECTOR)) {
        ring.classList.remove('cursor-hover');
        dot.classList.remove('cursor-hover');
      }
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('pointerover', handlePointerOver);
    document.addEventListener('pointerout', handlePointerOut);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('pointerover', handlePointerOver);
      document.removeEventListener('pointerout', handlePointerOut);
      document.body.classList.remove('custom-cursor-active');
      ring.classList.remove('cursor-hover');
      dot.classList.remove('cursor-hover');
    };
  }, [enabled]);

  if (!enabled) {
    return null;
  }

  return (
    <>
      <div ref={ringRef} className="app__cursor app__cursor-ring" aria-hidden="true" />
      <div ref={dotRef} className="app__cursor app__cursor-dot" aria-hidden="true" />
    </>
  );
};

export default Cursor;
