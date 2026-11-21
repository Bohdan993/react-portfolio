import React from 'react';
import { AnimatePresence } from 'framer-motion';

// Adapted from a Next.js/TypeScript/shadcn-style demo component into this
// project's plain-JS, Tailwind-only convention: no "use client" directive
// (meaningless outside Next.js App Router, which this CRA app isn't), no
// TS `interface MasonryProps` / parameter type annotations - this is a
// plain .jsx file, matching every other Components/* entry (Cursor,
// Navigation, ScrollProgress).
//
// CSS-columns masonry (`columns-1 sm:columns-2 lg:columns-3 xxl:columns-4`;
// the original demo's md:columns-3/lg:columns-4/xl:columns-5 squeezed
// columns to ~220px inside the 1440px-capped container - this scale keeps
// them at ~280px+ for the cards' body copy) lets each child flow
// into whichever column has room next, rather than a strict row-major
// grid - that's what makes it "masonry" (variable-height items packing
// tightly) instead of a uniform grid with dead whitespace under shorter
// items. `break-inside-avoid` on each wrapper stops a browser splitting a
// single item's content across two columns; `gap-4`/`space-y-4` provide the
// column and inter-item gutters the demo shipped with.
//
// One deliberate deviation from the original demo: AnimatePresence is
// embedded here rather than left for the consumer to wrap around the
// array it passes in. This isn't a stylistic choice - it's the only
// composition that actually works for this component's one real caller
// (Work.jsx), which needs per-item enter/exit tracking on a
// framer-motion-animated list:
//   - AnimatePresence detects additions/removals strictly from its own
//     *direct* children's keys. If a caller instead did
//     `<Masonry><AnimatePresence>{cards}</AnimatePresence></Masonry>`,
//     this component's `children` prop would be that single AnimatePresence
//     element, not an array - `children.map(...)` below would throw.
//   - Even working around that (e.g. via React.Children.toArray) wouldn't
//     help: AnimatePresence would still only be tracking ONE opaque child
//     (itself), so every real item would be flattened into a single
//     break-inside-avoid block instead of independently flowing across
//     columns - defeating the actual point of a masonry layout.
// Wrapping AnimatePresence around this component's own per-child map is
// the one place it can sit and still (a) see each item's real key so
// per-item enter/exit keeps working, and (b) let every item independently
// participate in the CSS-columns algorithm. Callers just pass in the plain
// array of already-keyed items (see Work.jsx) - this component owns
// turning that into an animated, column-packed layout.
const Masonry = ({ children, className = '' }) => {
    return (
        <div
            className={`w-full max-w-full columns-1 sm:columns-2 lg:columns-3 xxl:columns-4 gap-4 space-y-4 ${className}`}
        >
            <AnimatePresence>
                {children.map((child, index) => (
                    // Keyed off the child's own key when it has one (falls back to
                    // index only for children without a key) - NOT a bare array
                    // index. A bare index key here would silently reintroduce the
                    // exact reconciliation bug Work.jsx was previously fixed for
                    // (the "F6" fix, see Work.jsx's own history): once the
                    // underlying array is filtered/reordered, index-based keys no
                    // longer identify the same logical item across renders, and
                    // AnimatePresence can't correctly tell which item is actually
                    // entering vs. leaving.
                    <div key={child?.key ?? index} className="break-inside-avoid mb-4 last:mb-0">
                        {child}
                    </div>
                ))}
            </AnimatePresence>
        </div>
    );
};

export default Masonry;
