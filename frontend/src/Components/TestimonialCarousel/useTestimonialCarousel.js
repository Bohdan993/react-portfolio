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
export default function useTestimonialCarousel(items) {
    const [currentIndex, setCurrentIndex] = useState(0);
    const total = items.length;
    const showSideCards = total >= 3;

    const handleNext = useCallback(() => {
        setCurrentIndex((prev) => (prev + 1) % total);
    }, [total]);

    const handlePrev = useCallback(() => {
        setCurrentIndex((prev) => (prev - 1 + total) % total);
    }, [total]);

    // Global arrow-key navigation, matching the reference. Verified this
    // doesn't collide with anything else in the app: the only other
    // `onKeyDown` in the codebase (Work.jsx's filter chips) is a scoped
    // per-element handler, not a window-level listener, and nothing else in
    // src/ attaches a global keydown listener.
    useEffect(() => {
        if (total <= 1) {
            return undefined;
        }

        const handleKeyDown = (event) => {
            if (event.key === 'ArrowLeft') {
                handlePrev();
            } else if (event.key === 'ArrowRight') {
                handleNext();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [handleNext, handlePrev, total]);

    const visibleItems = useMemo(() => {
        if (total === 0) {
            return [];
        }

        if (!showSideCards) {
            return [{ ...items[currentIndex], position: 'center' }];
        }

        const leftIndex = (currentIndex - 1 + total) % total;
        const rightIndex = (currentIndex + 1) % total;

        return [
            { ...items[leftIndex], position: 'left' },
            { ...items[currentIndex], position: 'center' },
            { ...items[rightIndex], position: 'right' },
        ];
    }, [items, currentIndex, total, showSideCards]);

    return {
        currentIndex,
        handleNext,
        handlePrev,
        visibleItems,
        showSideCards,
        total,
    };
}
