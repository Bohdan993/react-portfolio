import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { motion, AnimatePresence, useReducedMotion, useIsPresent } from 'framer-motion';
import { HiChevronLeft, HiChevronRight } from 'react-icons/hi';

// Adapted from a Next.js/TSX reference (a shadcn/motion-style
// "Testimonial3" demo) into this project's plain-JS convention - same
// category of adaptation as Masonry.jsx/FlipCards.jsx's own header
// comments. Concretely:
//   - No "use client" (meaningless outside Next.js App Router).
//   - No next/image - a plain <img loading="lazy" width/height> instead
//     (this project has no Next.js image optimizer).
//   - framer-motion imported from 'framer-motion' (the dependency this repo
//     actually has, pinned to v6.5.1), NOT the reference's 'motion/react'
//     (a different, newer package this project doesn't - and shouldn't -
//     depend on).
//   - Icons: reuses this codebase's own established chevron icons
//     (react-icons/hi's HiChevronLeft/HiChevronRight - the exact pair
//     Testimonial.jsx's previous single-card nav buttons already rendered),
//     not the reference's lucide-react - no second icon library added.
//   - No `cn()` - `@/lib/utils` doesn't exist here and package.json has
//     neither clsx nor classnames, so class lists are plain
//     `${condition ? 'a' : 'b'}` template-literal joins, the same approach
//     FlipCards.jsx documents and uses throughout.
//   - Tailwind v4-only `bg-(--var)` shorthand replaced with this project's
//     already-defined Tailwind color tokens (`bg-secondary`,
//     `text-text-on-accent`, etc. - see tailwind.config.js's `colors` block,
//     itself sourced from index.css's CSS custom properties) rather than
//     the v4 shorthand OR a raw `bg-[var(--secondary-color)]` arbitrary
//     value - this project's own JSX already exclusively reaches for the
//     named utility (see Header.jsx's `bg-secondary text-text-on-accent`
//     CTA), never the raw var() form, so that's the convention matched here.
//   - The reference's local `--color-primary: #003AF9` (blue) is dropped
//     entirely in favor of this site's real brand accent, `--secondary-color`
//     (Ocean Breeze green, exposed as the `secondary`/`secondary-dark`
//     Tailwind tokens) - same blue-to-green substitution already made for
//     the Work.jsx card restyle earlier in this project.
//   - No `dark:` variants - this project has no dark/light toggle.
//   - Text-on-accent note: the reference puts white text on its accent
//     background for the center (highlighted) card. Verified against this
//     site's actual green (oklch(0.723 0.192 149.579)), white text there
//     measures ~2.9:1 (fails WCAG AA) - see index.css's own
//     `--text-on-accent` comment. This component uses that token (which
//     resolves to the site's near-black) for every text element on the
//     highlighted card instead, exactly like Header's own CTA button.
//
// AnimatePresence: kept in its reference-default (non-`exitBeforeEnter`)
// mode - unlike Testimonial.jsx's OLD single-card carousel (which
// deliberately used `exitBeforeEnter` because it swapped ONE card for
// another in the same slot), this 3-up layout wants all three positions
// (left/center/right) to exit and enter simultaneously as `currentIndex`
// changes, which is what the default (simultaneous) behavior gives - same
// default Masonry.jsx already relies on for its own independently
// entering/exiting list items. Each card is keyed by the real testimonial's
// own stable id (Sanity `_id`, passed through as `item.id`) at whichever
// position it currently occupies, NOT by array index or position - the
// exact fix this project's Masonry.jsx header comment (and the Work.jsx
// "F6" fix it references) warns is required for AnimatePresence to
// correctly tell which item is entering vs. leaving vs. just moving slots.
//
// Sparse-dataset handling (fewer than 3 real testimonials): the reference's
// modulo math (`(currentIndex - 1 + total) % total`, `(currentIndex + 1) %
// total`) would show the SAME item in more than one position once total
// drops below 3 (e.g. with 2 items, "left" and "right" both resolve to the
// one item that isn't currently centered). Rather than render that
// confusing duplicate, side cards are hidden entirely below `total >= 3`
// (center-only carousel) - the same "decide sensibly for the sparse case"
// precedent as Masonry's own single-item handling. With 0 or 1 item there's
// nothing to page through, so the prev/next controls aren't rendered at
// all (mirrors Testimonial.jsx's pre-existing zero-testimonials guard).
//
// Exit-vs-`layout` fix (found via live Playwright inspection, not present in
// the pasted reference's own comments): with a plain `<AnimatePresence>`,
// the card that's leaving (old "left") stays a normal, `position: static`
// flex item for its whole ~500ms fade-out - so the centered flex row
// briefly holds 4 full-width cards instead of 3, which drags the two
// surviving cards' `layout` FLIP animation to the WRONG intermediate rest
// position, immediately followed by a second, jarring correction-jump once
// the exiting card actually unmounts and the row recomputes down to 3.
// Measured directly: surviving cards settled around x=400/720/1040 by
// ~440ms, then abruptly re-shifted by another ~130px starting ~560ms - a
// visible stutter, not the reference's intended single smooth slide.
// Framer Motion's own fix for exactly this is `<AnimatePresence
// mode="popLayout">`, which auto-switches exiting elements to `position:
// absolute` so siblings can FLIP straight to their true final position -
// but that `mode` prop doesn't exist at all in this repo's pinned v6.5.1
// (confirmed directly in node_modules/framer-motion's AnimatePresence
// source: only the legacy boolean `exitBeforeEnter` is read, no `mode`).
// `useIsPresent()` is available in v6.5.1 though, so `TestimonialCard`
// below manually reproduces popLayout per-card: while a card is exiting
// (`isPresent === false`) it switches itself to `position: absolute`
// (anchored to the now-`relative` row wrapper), pulling it out of flex flow
// immediately so the remaining cards' `layout` FLIP targets the correct
// final slot from the start - one clean simultaneous slide, no stutter.
//
// This has to be its own component (rather than inline in the `.map()`
// below) because `useIsPresent()` reads the nearest `PresenceContext`, which
// framer-motion's `AnimatePresence` provides one-per-child via its internal
// `PresenceChild` wrapper - calling the hook directly inside
// `TestimonialCarousel`'s own render body, looped a variable 3-4 times per
// render as cards enter/exit, would violate the rules of hooks (unstable
// call count) and wouldn't resolve to the right per-card context anyway.
const TestimonialCard = ({ item, isCenter, shouldReduceMotion }) => {
    const isPresent = useIsPresent();

    return (
        <motion.div
            layout
            initial={{ opacity: shouldReduceMotion ? 1 : 0, scale: shouldReduceMotion ? 1 : 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: shouldReduceMotion ? 1 : 0, scale: shouldReduceMotion ? 1 : 0.9 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.5, type: shouldReduceMotion ? 'tween' : 'spring' }}
            style={{
                willChange: 'transform, opacity',
                position: isPresent ? 'relative' : 'absolute',
                top: isPresent ? undefined : 0,
            }}
            aria-current={isCenter ? 'true' : undefined}
            data-testid={isCenter ? 'testimonial-card-center' : undefined}
            className={`flex flex-col justify-between rounded-none border p-8 w-full md:w-[300px] shrink-0 overflow-hidden ${
                isCenter
                    ? 'bg-secondary border-secondary text-text-on-accent z-20'
                    : 'hidden md:flex bg-white border-lightGray text-gray z-0'
            }`}
        >
            {!isCenter && item.position === 'left' && (
                <div
                    aria-hidden="true"
                    className="absolute inset-0 z-10 bg-gradient-to-r from-white via-white/40 to-transparent pointer-events-none"
                />
            )}
            {!isCenter && item.position === 'right' && (
                <div
                    aria-hidden="true"
                    className="absolute inset-0 z-10 bg-gradient-to-l from-white via-white/40 to-transparent pointer-events-none"
                />
            )}
            {/* The visual smart-quote marks are pure CSS generated content
                (before/after pseudo-elements), not literal characters in the
                JSX text - this keeps the accessible/DOM text content exactly
                equal to the real quote string (matching Testimonial.test.js's
                existing exact-text assertions, e.g. getByText('Feedback one')),
                rather than polluting it with decorative punctuation. */}
            <p
                className={`text-xl md:text-[1.6rem] font-medium mb-8 text-left before:content-['\\201C'] after:content-['\\201D'] ${
                    isCenter ? 'text-text-on-accent' : 'text-black blur-[1px] opacity-70'
                }`}
            >
                {item.quote}
            </p>
            <div className="flex items-center gap-4 mt-auto">
                {item.imageUrl && (
                    <img
                        src={item.imageUrl}
                        alt={item.name}
                        width={48}
                        height={48}
                        loading="lazy"
                        className={`w-12 h-12 rounded-full object-cover object-top border-2 ${
                            isCenter ? 'border-black' : 'border-secondary'
                        }`}
                    />
                )}
                <div className="flex flex-col text-left">
                    <span
                        className={`font-bold text-lg ${
                            isCenter ? 'text-text-on-accent' : 'text-secondary-dark'
                        }`}
                    >
                        {item.name}
                    </span>
                    <span className={`text-sm ${isCenter ? 'text-text-on-accent' : 'text-gray'}`}>
                        {item.role}
                    </span>
                </div>
            </div>
        </motion.div>
    );
};

const TestimonialCarousel = ({ items }) => {
    const [currentIndex, setCurrentIndex] = useState(0);
    const shouldReduceMotion = useReducedMotion();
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
    // src/ attaches a global keydown handler.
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

    if (total === 0) {
        return null;
    }

    return (
        <div className="w-full flex flex-col items-center">
            <div className="relative w-full max-w-6xl px-4 flex items-stretch justify-center">
                {/* `relative` here (not on the old per-card motion.div) is the
                    positioned ancestor an exiting card anchors to once it
                    switches itself to `position: absolute` - see
                    TestimonialCard's `useIsPresent()` fix above. */}
                <div className="relative flex flex-row items-stretch justify-center w-full">
                    <AnimatePresence>
                        {visibleItems.map((item, index) => {
                            const isCenter = item.position === 'center';

                            return (
                                <React.Fragment key={item.id}>
                                    {index > 0 && (
                                        <div
                                            aria-hidden="true"
                                            className="hidden md:block w-[10px] sm:w-[20px] relative shrink-0"
                                        >
                                            <div className="absolute inset-0 h-full w-full bg-[repeating-linear-gradient(315deg,currentColor_0,currentColor_1px,transparent_0,transparent_50%)] bg-[length:10px_10px] text-lightGray opacity-50" />
                                        </div>
                                    )}
                                    <TestimonialCard
                                        item={item}
                                        isCenter={isCenter}
                                        shouldReduceMotion={shouldReduceMotion}
                                    />
                                </React.Fragment>
                            );
                        })}
                    </AnimatePresence>
                </div>
            </div>
            {total > 1 && (
                <div className="app__flex flex-row mt-4">
                    {/* Reuses Testimonial.jsx's own `.app__testimonial-nav-btn` class
                        verbatim (defined in Testimonial.scss, imported globally by
                        Testimonial.jsx, which is this component's only real caller) so
                        the focus-ring treatment stays byte-for-byte identical to the
                        rest of the app's shared `_focus.scss` mixin convention rather
                        than introducing a third focus style. */}
                    <button
                        type="button"
                        className="app__testimonial-nav-btn app__flex w-[50px] h-[50px] rounded-full bg-white border-none cursor-pointer m-4 transition-[background-color] duration-base ease-standard hover:bg-secondary [&>svg]:w-6 [&>svg]:h-6 [&>svg]:text-secondary hover:[&>svg]:text-text-on-accent min-[2000px]:w-[100px] min-[2000px]:h-[100px] min-[2000px]:[&>svg]:w-10 min-[2000px]:[&>svg]:h-10"
                        aria-label="Previous testimonial"
                        onClick={handlePrev}
                    >
                        <HiChevronLeft />
                    </button>
                    <button
                        type="button"
                        className="app__testimonial-nav-btn app__flex w-[50px] h-[50px] rounded-full bg-white border-none cursor-pointer m-4 transition-[background-color] duration-base ease-standard hover:bg-secondary [&>svg]:w-6 [&>svg]:h-6 [&>svg]:text-secondary hover:[&>svg]:text-text-on-accent min-[2000px]:w-[100px] min-[2000px]:h-[100px] min-[2000px]:[&>svg]:w-10 min-[2000px]:[&>svg]:h-10"
                        aria-label="Next testimonial"
                        onClick={handleNext}
                    >
                        <HiChevronRight />
                    </button>
                </div>
            )}
        </div>
    );
};

export default TestimonialCarousel;
