import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useMotionValue, useReducedMotion } from 'framer-motion';

// Reference checked live (Playwright) against https://dizme.vercel.app/#portfolio
// per the task that introduced this component: hovering a portfolio
// thumbnail there shows a single shared `.dizme_tm_portfolio_titles` box
// (title + category) that is repositioned via inline `left`/`top` on every
// `mousemove`, toggled visible/hidden via a `.visible` class. Measured its
// actual behavior directly (not just the screenshot) before copying
// anything:
//   - Offset: the box's top-left lands ~(-11px, +25px) relative to the
//     cursor position (i.e. slightly left of and below the pointer), not
//     centered/overlapping it.
//   - Motion: `getComputedStyle(...).transition` on that element resolves
//     to the browser's default ("all", 0s) - there is NO CSS transition
//     property set on it at all, and sampling `opacity` every ~16ms across
//     the show event confirmed it snaps instantly (already 1 on the very
//     first frame). The "quick fade/scale-in" read from the screenshot
//     alone doesn't actually happen on the live site - it's an instant
//     show/hide.
// This component deliberately does NOT copy that instant-snap 1:1: the
// task that introduced it explicitly asks for a framer-motion opacity+scale
// entrance, and this codebase already has an established convention for
// exactly that shape of "quick, non-bouncy popover" reveal (see
// TestimonialCarousel.jsx's TestimonialCard: opacity 0->1 + scale 0.9->1,
// tween not spring). What IS carried over faithfully from the reference:
// the fixed-position, cursor-offset-following box, one shared box per
// trigger (not per-pixel-recreated), and shown/hidden strictly on
// enter/leave (or focus/blur - see below) of the thing it labels.
//
// Offset tuned against this app's own Cursor.jsx, not the reference's
// numbers verbatim: Cursor.jsx's idle ring is a 30x30 circle centered on
// the pointer (15px radius in every direction) - OFFSET_X/Y below clear
// that with margin so the tooltip never renders on top of / merged with
// the ring+dot while both are visible at once.
const OFFSET_X = 18;
const OFFSET_Y = 22;
const EDGE_MARGIN = 8;

// Same fine-pointer capability check as Components/Cursor/Cursor.jsx's own
// `prefersFinePointer` - kept as an inline function here (not extracted
// into a shared hook/util) to match that file's existing pattern rather
// than inventing a second, parallel detection mechanism for what is still
// just one other consumer. Read once at mount (via useState's lazy
// initializer): unlike Cursor.jsx's always-mounted, page-lifetime overlay -
// which re-checks live via a matchMedia `change` listener because a 2-in-1
// device switching input mode mid-session needs to degrade cleanly for as
// long as the app is open - this component's tracking state only matters
// for the duration of a single hover/focus interaction, so a stale read
// across a mid-session input-mode switch is an acceptable, low-stakes edge
// case here.
// `typeof window.matchMedia === 'function'` guard: unlike Cursor.jsx (only
// ever mounted in the real browser via App.jsx, never under test), this
// component renders inside Skills.jsx, which IS exercised by
// Skills.test.js under jsdom - and jsdom has no `matchMedia`
// implementation at all (not even a stub), so calling it unguarded throws
// during that test's render. Falling back to `false` (pointer-tracking
// disabled) under jsdom is the correct behavior anyway - there's no real
// pointer to track in a test environment, and the accessible-name/focus
// wiring below doesn't depend on this flag at all.
const prefersFinePointer = () =>
  typeof window !== 'undefined'
  && typeof window.matchMedia === 'function'
  && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

// Wraps exactly one child (cloned via React.cloneElement, not rendered
// inside an extra wrapper <div>) and:
//   - Injects `aria-label={label}` and `tabIndex={0}` onto that child
//     unless it already declares its own (so a caller that already made
//     its child interactive/labelled isn't silently overridden) - this is
//     the single source of the icon's accessible name for keyboard/screen
//     reader users, independent of whether the visual tooltip ever shows.
//   - Wires mouse enter/move/leave (gated behind `pointer: fine`, so touch
//     input never triggers a phantom-cursor tooltip) AND focus/blur
//     (always wired, regardless of pointer type - a keyboard user tabbing
//     onto the icon needs the same visual reveal a mouse hover gets, and
//     device pointer capability has no bearing on keyboard navigation).
//   - Renders the floating label itself as a sibling (a `<Fragment>`, so
//     no extra DOM node wraps the child) - `fixed`, `pointer-events-none`
//     (never steals the hover it's describing), `aria-hidden="true"` (see
//     below for why).
//
// Accessibility note on aria-hidden: this is deliberately NOT built as the
// WAI-ARIA APG "tooltip" pattern (role="tooltip" + aria-describedby wiring
// from the trigger). That pattern exists for tooltips that are the ONLY
// source of some piece of information. Here, the child's `aria-label`
// (above) already fully covers the accessible name for every non-mouse
// user - the floating box is a purely visual affordance for sighted
// mouse/keyboard users, so it's marked `aria-hidden="true"` and left out of
// the accessibility tree entirely, rather than risking a double
// announcement (once via aria-label, once via aria-describedby) of the
// exact same string.
const CursorTooltip = ({ label, children }) => {
  const [visible, setVisible] = useState(false);
  // Position lives in motion values, not React state: framer-motion writes
  // them straight to the node's left/top on its own animation frame, so
  // following the cursor doesn't re-render this component on every
  // mousemove. (Not `style.transform` - framer-motion owns the transform
  // for the scale entrance/exit below.)
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const shouldReduceMotion = useReducedMotion();
  const [pointerFine] = useState(prefersFinePointer);

  // The tooltip's size, cached for clampToViewport below rather than read
  // there: offsetWidth/offsetHeight force a synchronous layout, and that
  // runs on every mousemove. Measured when the box mounts and again
  // whenever it resizes (e.g. the web font swapping in) where
  // ResizeObserver exists; zero while it isn't mounted.
  const tooltipSizeRef = useRef({ width: 0, height: 0 });
  const resizeObserverRef = useRef(null);
  const setTooltipNode = useCallback((node) => {
    resizeObserverRef.current?.disconnect();
    resizeObserverRef.current = null;
    if (!node) {
      tooltipSizeRef.current = { width: 0, height: 0 };
      return;
    }

    const measure = () => {
      tooltipSizeRef.current = { width: node.offsetWidth, height: node.offsetHeight };
    };
    measure();
    if (typeof ResizeObserver === 'function') {
      resizeObserverRef.current = new ResizeObserver(measure);
      resizeObserverRef.current.observe(node);
    }
  }, []);

  // Clamps against the tooltip's own measured size (once mounted) so a
  // trigger near the right/bottom viewport edge doesn't push the label
  // off-screen - the reference demo never needed this (its portfolio grid
  // never sits flush against a viewport edge), but this component's real
  // caller (Skills.jsx) can have icons wrap all the way to a narrow
  // viewport's edge.
  const clampToViewport = useCallback((x, y) => {
    if (typeof window === 'undefined') {
      return { x, y };
    }

    const { width, height } = tooltipSizeRef.current;
    const maxX = Math.max(window.innerWidth - width - EDGE_MARGIN, EDGE_MARGIN);
    const maxY = Math.max(window.innerHeight - height - EDGE_MARGIN, EDGE_MARGIN);

    return {
      x: Math.min(Math.max(x, EDGE_MARGIN), maxX),
      y: Math.min(Math.max(y, EDGE_MARGIN), maxY),
    };
  }, []);

  const setPosition = useCallback((nextX, nextY) => {
    const clamped = clampToViewport(nextX, nextY);
    x.set(clamped.x);
    y.set(clamped.y);
  }, [clampToViewport, x, y]);

  const positionFromPointer = useCallback((event) => {
    setPosition(event.clientX + OFFSET_X, event.clientY + OFFSET_Y);
  }, [setPosition]);

  const handleMouseEnter = useCallback((event) => {
    if (!pointerFine) return;
    positionFromPointer(event);
    setVisible(true);
  }, [pointerFine, positionFromPointer]);

  const handleMouseMove = useCallback((event) => {
    if (!pointerFine) return;
    positionFromPointer(event);
  }, [pointerFine, positionFromPointer]);

  const handleMouseLeave = useCallback(() => {
    if (!pointerFine) return;
    setVisible(false);
  }, [pointerFine]);

  // No pointer coordinate exists on a keyboard focus event, so the tooltip
  // is anchored to the focused element's own position (just below its
  // center) instead of "following a cursor" that isn't there - matching
  // how a focus-triggered tooltip conventionally behaves (e.g. Radix/Reach
  // UI's Tooltip), rather than leaving it stuck at a stale mouse position.
  const handleFocus = useCallback((event) => {
    const rect = event.currentTarget.getBoundingClientRect();
    setPosition(rect.left + rect.width / 2 + OFFSET_X, rect.bottom + 4);
    setVisible(true);
  }, [setPosition]);

  const handleBlur = useCallback(() => setVisible(false), []);

  // WCAG 1.4.13 (dismissible): Escape hides the tooltip without moving
  // focus or the pointer. Listened for on `document` rather than on the
  // child, because a hover-triggered tooltip's trigger usually doesn't have
  // focus. It stays hidden until the next mouseenter/focus - mousemove
  // only repositions, it never re-shows.
  useEffect(() => {
    if (!visible) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setVisible(false);
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [visible]);

  const child = React.Children.only(children);
  const clonedChild = React.cloneElement(child, {
    'aria-label': child.props['aria-label'] ?? label,
    tabIndex: child.props.tabIndex ?? 0,
    onMouseEnter: (event) => {
      child.props.onMouseEnter?.(event);
      handleMouseEnter(event);
    },
    onMouseMove: (event) => {
      child.props.onMouseMove?.(event);
      handleMouseMove(event);
    },
    onMouseLeave: (event) => {
      child.props.onMouseLeave?.(event);
      handleMouseLeave(event);
    },
    onFocus: (event) => {
      child.props.onFocus?.(event);
      handleFocus(event);
    },
    onBlur: (event) => {
      child.props.onBlur?.(event);
      handleBlur(event);
    },
  });

  return (
    <>
      {clonedChild}
      <AnimatePresence>
        {visible && (
          <motion.div
            ref={setTooltipNode}
            aria-hidden="true"
            className="fixed z-30 whitespace-nowrap rounded-md bg-white px-3 py-1.5 text-sm font-semibold text-black shadow-hover pointer-events-none"
            style={{ left: x, top: y }}
            initial={{ opacity: 0, scale: shouldReduceMotion ? 1 : 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: shouldReduceMotion ? 1 : 0.9 }}
            // JS equivalents of index.css's --duration-fast (0.2s) /
            // --ease-standard (ease-in-out) - the same "quick UI feedback"
            // pairing this app already reaches for elsewhere (e.g.
            // Navigation.jsx's dot hover uses duration-fast/ease-standard
            // directly as Tailwind classes; framer-motion's `transition`
            // prop takes raw numbers/named easings instead of CSS
            // custom-property classes, so the values are reproduced here
            // rather than referenced).
            transition={{ duration: shouldReduceMotion ? 0 : 0.2, ease: 'easeInOut' }}
          >
            {label}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default CursorTooltip;
