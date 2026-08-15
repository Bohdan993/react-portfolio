import React from 'react';

import './FlipCards.scss';

// Adapted from a shadcn-style Next.js/TSX reference (`cards.tsx`) into this
// project's plain-JS convention - same category of adaptation as
// Masonry.jsx's own header comment (no TS `CardItem` interface / prop
// annotations, no "use client", plain .jsx). No `cn()` from a nonexistent
// `@/lib/utils` either: package.json has neither clsx nor classnames, and
// every class list here is short/static enough that a `${}` template-literal
// join (the same approach Cursor.jsx/Work.jsx already use throughout this
// codebase) is enough - no new dependency added for this.
//
// Behavior deliberately diverges from the reference in the one place the
// user explicitly called out: the reference only de-emphasizes non-hovered
// siblings (scale/opacity/blur) - the hovered card itself never reveals
// anything it wasn't already showing, it's a flat highlight effect. This is
// a real Y-axis 3D flip instead: hovering (or focusing, for keyboard parity)
// rotates the card's inner element 180deg around the vertical axis like a
// page turning, swapping a front face (title over an image/accent
// background) for a back face (the card's full description) that sits
// pre-rotated behind it the whole time.
//   - `[perspective:...]` on the outer card frame gives the rotation a
//     vanishing point - without it the rotation renders as a flat
//     horizontal squash/stretch, not a 3D turn.
//   - `[transform-style:preserve-3d]` on the rotating inner element stops
//     the browser flattening its two face children into the 2D plane.
//   - `[backface-visibility:hidden]` on each face hides whichever face is
//     currently oriented away from the viewer.
//   - the back face's own `[transform:rotateY(180deg)]` is what makes it
//     land right-side-up (not mirrored) once the parent's 180deg rotation
//     completes.
//
// Two named hover/focus groups (Tailwind v3.1+ named groups - `group/name` +
// `group-*/name:`), scoped so they can't collide:
//   - `group/card` lives on each card's own frame and drives that same
//     card's flip (`group-hover/card:` + `group-focus-within/card:` - the
//     tabIndex'd frame receiving focus directly also satisfies its own
//     :focus-within, so keyboard focus flips the card exactly like a mouse
//     hover does, with no separate key handler needed).
//   - `group/grid` lives on the outer list and drives the reference's
//     original "de-emphasize the other cards" effect on non-hovered
//     siblings (`group-hover/grid:opacity-60/blur/scale-95`); each card's
//     own `hover:`/`focus-within:` (the real pseudo-class on that exact
//     element, not a group variant) resets itself back to full
//     opacity/scale. This lives on the card's *outer* frame - a different
//     element than the inner piece the flip transform targets - so the two
//     effects never fight over the same `transform` property.
//
// Reduced motion: no bespoke JS gate here (unlike Cursor.jsx's full
// enable/disable switch, which is the right call for a purely decorative
// pointer-follow effect but the wrong precedent for a component whose
// revealed content is real, not decorative). This instead relies on
// index.css's existing global `@media (prefers-reduced-motion: reduce)`
// rule, which already collapses every element's `transition-duration` to
// 0.01ms via `!important` - the same mechanism Cursor.jsx's own ring/dot
// lean on for their width/height/opacity duration collapse. So under
// reduced motion the flip still happens (back-face content stays reachable
// for every input method) but instantly, with no perceived rotation -
// matching the task's "keep the transition but drop duration to near-zero"
// option rather than removing the reveal outright.
//
// `bold-text`/`p-text` (About.jsx's/Work.jsx's usual shared typography
// classes) are deliberately NOT reused for this component's title/
// description text: both are plain, unlayered CSS (see index.css's own
// comment on why) that bakes in `text-black`/`text-gray` respectively, and
// wins any cascade tie against a co-applied Tailwind color utility like
// `text-white` - exactly the failure mode that same comment documents at
// Skills.jsx/Footer.jsx. Since every face here needs white text over a
// dark/accent background, the type scale is reproduced with plain Tailwind
// utilities instead, so the color utility actually applies.
const FlipCards = ({ items, className = '', cardClassName = '' }) => (
    <div
        role="list"
        className={`group/grid grid w-full max-w-6xl mx-auto grid-cols-1 gap-4 p-4 sm:grid-cols-2 md:grid-cols-4 ${className}`}
    >
        {items.map((item) => (
            <div
                key={item.id}
                role="listitem"
                aria-label={`${item.title}, ${item.description}`}
                tabIndex={0}
                className={`app__flip-card group/card relative h-80 [perspective:1200px] cursor-pointer rounded-xl outline-none transition-[opacity,filter,transform] duration-slow ease-standard group-hover/grid:scale-[0.97] group-hover/grid:opacity-60 group-hover/grid:blur-[2px] hover:!scale-100 hover:!opacity-100 hover:!blur-none focus-within:!scale-100 focus-within:!opacity-100 focus-within:!blur-none min-[2000px]:h-[420px] ${cardClassName}`}
            >
                <div
                    className="relative h-full w-full [transform-style:preserve-3d] transition-transform duration-slow ease-standard group-hover/card:[transform:rotateY(180deg)] group-focus-within/card:[transform:rotateY(180deg)]"
                >
                    {/* Front face: title over the item's image (if the underlying
                        Sanity document has one - the schema's `image` field is
                        optional) or, when there's no image, a solid accent
                        background pulled from this site's own theme tokens
                        (bg-secondary-dark, same token Work.jsx's active filter
                        chip and Header's CTA already pair with white text) -
                        never the reference demo's arbitrary travel-photo
                        treatment. */}
                    <div
                        className={`absolute inset-0 flex flex-col justify-end overflow-hidden rounded-xl bg-cover bg-center shadow-overlay [backface-visibility:hidden] ${item.imageUrl ? '' : 'bg-secondary-dark'}`}
                        style={item.imageUrl ? { backgroundImage: `url(${item.imageUrl})` } : undefined}
                    >
                        {item.imageUrl && (
                            <div className="absolute inset-0 bg-gradient-to-t from-black-500 to-transparent" />
                        )}
                        <h4 className="relative p-6 text-base font-bold text-left leading-tight text-white min-[2000px]:text-xl">
                            {item.title}
                        </h4>
                    </div>

                    {/* Back face: the description this site's real About data
                        already has (previously shown alongside the title at all
                        times) - now revealed only by the flip, same "moves real
                        content behind the hover interaction" principle as the
                        earlier Work.jsx card restyle in this project. */}
                    <div
                        className="absolute inset-0 flex items-center overflow-hidden rounded-xl bg-secondary-dark p-6 shadow-overlay [backface-visibility:hidden] [transform:rotateY(180deg)]"
                    >
                        <p className="text-sm text-left leading-body text-white min-[2000px]:text-base">
                            {item.description}
                        </p>
                    </div>
                </div>
            </div>
        ))}
    </div>
);

export default FlipCards;
