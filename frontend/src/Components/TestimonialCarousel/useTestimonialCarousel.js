import { useState, useCallback, useEffect, useMemo } from 'react';

// Lifted out of TestimonialCarousel.jsx so the prev/next nav buttons can be
// rendered next to Testimonial.jsx's own <h2> heading (a separate, higher-up
// element in the tree) while the card row keeps sliding in sync - both sides
// now share one `currentIndex` via this single hook call in Testimonial.jsx,
// instead of TestimonialCarousel owning that state internally and the nav
// buttons being unreachable from outside it.
//
// Everything here is copied verbatim from TestimonialCarousel.jsx's previous
// internals (state, handlers, the arrow-key effect, the visibleItems memo) -
// no behavior change, just a change of address. See TestimonialCarousel.jsx's
// remaining header comment for the sparse-dataset (`showSideCards`) and
// AnimatePresence/key-discipline reasoning that still applies to
// `visibleItems` here.

const EDITABLE_SELECTOR = 'input, textarea, select, [contenteditable]:not([contenteditable="false"])';

// True when a keydown target belongs to the carousel: inside the caller's
// scope element (which holds both the prev/next buttons and the carousel
// region) and not a text field, where the arrows must keep moving the caret.
function isCarouselKeyboardScope(target, scopeElement) {
    if (!(target instanceof Element) || target.closest(EDITABLE_SELECTOR)) {
        return false;
    }

    return Boolean(scopeElement && scopeElement.contains(target));
}

// `keyboardScopeRef`: ref to the element that contains both the prev/next
// buttons and the carousel. Arrow keys only change the slide while focus is
// inside it; without it, arrow-key navigation stays off.
export default function useTestimonialCarousel(items, keyboardScopeRef) {
    const [currentIndex, setCurrentIndex] = useState(0);
    const total = items.length;
    const showSideCards = total >= 3;

    // `direction` (1 = forward/Next, -1 = backward/Previous) is new here -
    // added for TestimonialCarousel.jsx's mobile single-card slide (see that
    // file's own header comment), which needs to know WHICH way to slide the
    // incoming/outgoing card. Set in lockstep with `currentIndex` inside the
    // very same handler that changes it (both click handlers below, and the
    // arrow-key effect further down which just calls these same handlers) -
    // never inferred after the fact from comparing old/new indices, so it
    // stays correct for every path that can change the index (click AND
    // keyboard). Doesn't affect the existing desktop 3-up layout at all -
    // that layout has no notion of "direction", it only reads
    // `currentIndex`/`visibleItems` exactly as before.
    const [direction, setDirection] = useState(1);

    const handleNext = useCallback(() => {
        setDirection(1);
        setCurrentIndex((prev) => (prev + 1) % total);
    }, [total]);

    const handlePrev = useCallback(() => {
        setDirection(-1);
        setCurrentIndex((prev) => (prev - 1 + total) % total);
    }, [total]);

    // Arrow-key navigation, scoped to the carousel: it used to fire for every
    // ArrowLeft/ArrowRight on the page, so typing in the contact form or
    // using the language menu also moved the slides. The prev/next buttons
    // live in Testimonial.jsx's heading row, outside TestimonialCarousel's
    // region, so the scope is the caller's element that holds both (see
    // isCarouselKeyboardScope above). Still a window listener rather than one
    // on the scope element: React 17 runs its onKeyDown handlers at the root,
    // after a listener on the scope element would already have fired, so the
    // `defaultPrevented` check below only sees them from the window.
    useEffect(() => {
        if (total <= 1) {
            return undefined;
        }

        const handleKeyDown = (event) => {
            if (event.defaultPrevented || !isCarouselKeyboardScope(event.target, keyboardScopeRef?.current)) {
                return;
            }

            if (event.key === 'ArrowLeft') {
                handlePrev();
            } else if (event.key === 'ArrowRight') {
                handleNext();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [handleNext, handlePrev, total, keyboardScopeRef]);

    const visibleItems = useMemo(() => {
        if (total === 0) {
            return [];
        }

        // `index` (0-based position in `items`) lets TestimonialCarousel label
        // each slide "N of total" without being handed `currentIndex`.
        if (!showSideCards) {
            return [{ ...items[currentIndex], position: 'center', index: currentIndex }];
        }

        const leftIndex = (currentIndex - 1 + total) % total;
        const rightIndex = (currentIndex + 1) % total;

        return [
            { ...items[leftIndex], position: 'left', index: leftIndex },
            { ...items[currentIndex], position: 'center', index: currentIndex },
            { ...items[rightIndex], position: 'right', index: rightIndex },
        ];
    }, [items, currentIndex, total, showSideCards]);

    return {
        currentIndex,
        handleNext,
        handlePrev,
        visibleItems,
        showSideCards,
        total,
        direction,
    };
}
