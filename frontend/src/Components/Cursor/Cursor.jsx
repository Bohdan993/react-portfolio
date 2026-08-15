import React, { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';

// Tailwind migration (final step - SCSS cleanup). Was Cursor.scss's
// `.app__cursor`/`.app__cursor-ring`/`.app__cursor-dot` rules; the one thing
// that couldn't move into a className here - the native-cursor-hiding
// `body.custom-cursor-active` media-query rule, which targets an ancestor
// this component never renders - now lives in index.css (see its own
// comment there), the app's established home for exactly this class of
// global, non-component-scoped rule (prefers-reduced-motion, .app__container
// scroll-margin-top). z-20: current max in the stack is 10 (Navigation
// dot-rail / SocialMedia rail) - 20 clears that with headroom. pointer-events
// -none is mandatory on both - without it this overlay would swallow every
// click on the page.
const SHARED_CURSOR_CLASSES = 'fixed top-0 left-0 z-20 pointer-events-none rounded-full';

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
    // dot's width/height are animating on hover - see the ring/dot
    // classNames below). The dot has no CSS transition on transform
    // (instant 1:1 tracking) while the ring's `transition: transform
    // var(--duration-cursor-lag)` (see its className below) is what
    // produces its ~80ms trailing lag - the lag lives entirely in CSS, not
    // in this handler.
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
      {/* Idle: 30x30 transparent ring, 2px solid --secondary-color border,
          opacity 0.5. Hover (.cursor-hover, toggled above): opacity 0. The
          arbitrary-property transition list matches Cursor.scss's original
          (removed) rule verbatim - width/height/opacity share --duration-base
          / --ease-standard with the dot below, and transform additionally
          gets --duration-cursor-lag/ease-out, which is what produces this
          ring's ~80ms trailing lag (the dot has no transform transition -
          see its className). Written as one arbitrary `[transition:...]`
          property rather than Tailwind's `transition-*`/`duration-*`
          utilities because those apply a single duration/timing to every
          listed property, and this rule needs two different durations
          (base for width/height/opacity, cursor-lag for transform) in one
          declaration. */}
      <div
        ref={ringRef}
        className={`app__cursor-ring ${SHARED_CURSOR_CLASSES} w-[30px] h-[30px] border-2 border-secondary bg-transparent opacity-50 [transition:width_var(--duration-base)_var(--ease-standard),height_var(--duration-base)_var(--ease-standard),opacity_var(--duration-base)_var(--ease-standard),transform_var(--duration-cursor-lag)_ease-out] [&.cursor-hover]:opacity-0`}
        aria-hidden="true"
      />
      {/* Idle: 6x6 solid --secondary-color fill, opacity 1. Hover
          (.cursor-hover): grows to 80x80, opacity 0.3. No transform in the
          transition list (unlike the ring above) - stays instant, 1:1 with
          the pointer per Cursor.jsx's handlePointerMove. */}
      <div
        ref={dotRef}
        className={`app__cursor-dot ${SHARED_CURSOR_CLASSES} w-[6px] h-[6px] bg-secondary opacity-100 [transition:width_var(--duration-base)_var(--ease-standard),height_var(--duration-base)_var(--ease-standard),opacity_var(--duration-base)_var(--ease-standard)] [&.cursor-hover]:w-[80px] [&.cursor-hover]:h-[80px] [&.cursor-hover]:opacity-30`}
        aria-hidden="true"
      />
    </>
  );
};

export default Cursor;
