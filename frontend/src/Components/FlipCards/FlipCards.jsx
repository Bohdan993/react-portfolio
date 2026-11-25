import React, { useCallback, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { HiPlus } from "react-icons/hi";
import { useTranslation } from "react-i18next";

import { Picture } from "../Picture";
import "./FlipCards.scss";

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
// Mobile redesign (post-launch fix): the hover/focus-within 3D flip above
// reads great with a mouse but has no real equivalent on a touch phone, and
// was left in place for every viewport - including the sub-lg range where
// Navbar.jsx already treats the site as "mobile" (its own hamburger swap
// happens at exactly this same `lg:`/`max-lg:` cutoff - reused
// here rather than the grid's own sm/md column breakpoints, which are about
// column count, not touch-vs-hover input). Confirmed the actual failure mode
// with Playwright's touch emulation before changing anything (iPhone 12
// viewport, `hasTouch`/`isMobile` device preset):
//   - a tap DOES trigger the flip (Chromium synthesizes a `:hover` match on
//     `touchstart`, same as most mobile WebKit/Blink engines), so the
//     description isn't literally unreachable - but there is zero visual
//     affordance that the card is tappable (no icon, no hint), and the
//     resulting state is "sticky": the only way back to the front face is an
//     incidental tap on a *different* element, never the same card. Rapidly
//     tapping across three cards left multiple of them mid-flip at once
//     (verified via computed `transform` matrices - card 0 was still
//     unwinding a partial rotation while card 2 was mid-flip-in), which is
//     exactly the kind of unpredictable, unintended reveal a real user
//     triggers just by letting a scrolling thumb graze a card.
//   - this is also the classic hover-first-tap trap on real iOS Safari
//     (first tap only satisfies `:hover`, a second tap elsewhere is needed to
//     release it) - broken in the opposite direction from Android/Chromium,
//     but broken either way because nothing here is a real click handler.
//
// Fix: below the breakpoint, the flip markup is swapped out entirely (not
// just re-triggered on tap) for a stacked, non-3D layout - front content
// (image/accent + title) stays visible, an explicit `<button>` with
// `aria-expanded`/`aria-controls` (identical contract to
// ExperienceAccordion.jsx's own trigger - the established precedent in this
// codebase for "replace a reveal with a real tap-toggle") expands the
// description below it via a height/opacity `AnimatePresence` reveal, same
// idiom ExperienceAccordion already uses for Skills.jsx. No `:hover`
// dependency at all, so there's nothing for touch to get stuck in, and the
// same button is natively keyboard/Enter-Space operable and screen-reader
// legible without relying on `:focus-within` side effects.
//
// Both the desktop flip card and the mobile tap-card render for every item
// (Navbar.jsx's own desktop-links/mobile-drawer split does the same - two
// markups, CSS-gated), each hidden on the other's side of the breakpoint, so
// the swap is pure CSS (no matchMedia/resize listener, no hydration
// concerns - this is a CRA client-only render anyway) and desktop's hover
// flip markup/classes below are untouched byte-for-byte from before this
// pass.

// Scrim under the white photo titles (audit fix, was `from-black-500`, i.e.
// 50% black). Pure black at 80%: `from-black/80` would mix this theme's
// slate `--color-black`, not black. Measured with the title made transparent
// on the real Sanity photos, worst glyph-box pixel vs white text: 50% gave
// 3.11:1 (1280) / 2.59:1 (390); 80% gives 7.81:1 / 5.42:1.
const TITLE_SCRIM_CLASSES =
  "bg-gradient-to-t from-[rgb(0_0_0/0.05)] to-transparent";

// Description surface (back face + mobile panel). Owner decision: backdrop
// blur is reserved for the navbar, so the 25%-white glass + blur-xl becomes
// a near-opaque white that reads the same over this section's light page
// background and keeps text-gray at >=4.5:1 even over the decorative green
// circles (measured 4.68:1 worst; was 3.82:1 with the blurred glass).
const DESCRIPTION_SURFACE_CLASSES = "bg-white/90";

// Card photo (<Picture /> instead of a CSS background-image, so the browser
// picks a WebP/size from srcset and can lazy-load it). Art is 1600x2400
// (2:3 portrait, minus the Sanity crop) filling the card with object-cover. `sizes`
// states the real rendered card width: desktop columns are ~276-340px
// (up to ~400px from 2000px), the mobile card is 320px in one column (capped
// by max-sm:max-w-80) and half the viewport in the 2-column range (<=~455px).
// ~2x DPR therefore needs 680px (desktop) to 960px (3x phone / wide mobile
// column); the 340-960 ladder covers 1x-3x and stays far under the 1600px
// source.
const PICTURE_WIDTHS = [340, 520, 680, 840, 960];
const DESKTOP_PICTURE_SIZES = "(min-width: 2000px) 400px, 340px";
const MOBILE_PICTURE_SIZES = "(min-width: 576px) 50vw, 320px";
const PICTURE_CLASSES =
  "absolute inset-0 h-full w-full object-cover object-center";
// Centered at every breakpoint: each About image is cropped in Sanity
// (image.crop, docs/sanity-content-update.json) so its illustration sits in
// the middle of the image, so object-cover's centered crop centers it in any
// card shape. (Replaces a lg-xl `object-[center_40%]` nudge.)
const DESKTOP_PICTURE_CLASSES = PICTURE_CLASSES;

const FlipCards = ({ items, className = "", cardClassName = "" }) => {
  const shouldReduceMotion = useReducedMotion();
  const { t } = useTranslation();
  const [openIds, setOpenIds] = useState({});

  const toggleOpen = useCallback((id) => {
    setOpenIds((current) => ({ ...current, [id]: !current[id] }));
  }, []);

  return (
    <div
      role="list"
      className={`group/grid grid w-full grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4 ${className}`}
    >
      {items.map((item) => {
        const isOpen = Boolean(openIds[item.id]);
        const buttonId = `flip-card-${item.id}-trigger`;
        const panelId = `flip-card-${item.id}-panel`;
        const flipButtonId = `flip-card-${item.id}-flip-trigger`;
        const backFaceId = `flip-card-${item.id}-back`;
        const toggleLabel = isOpen
          ? t("a11y.hide_details", "Hide details about {{title}}", {
              title: item.title,
            })
          : t("a11y.show_details", "Show details about {{title}}", {
              title: item.title,
            });

        return (
          <div key={item.id} role="listitem" className="relative">
            {/* Desktop/hover-capable viewports (>=lg, matching
                                Navbar.jsx's own breakpoint): unchanged 3D flip, hidden
                                below the breakpoint. */}
            {/* Keyboard/a11y (audit fix): the frame is no longer a
                tabIndex'd, aria-labelled generic div (a role-less name is
                ignored or read inconsistently, and duplicated the title +
                description already in the DOM). The tab stop is now the
                transparent <button> below - the mobile branch's disclosure
                contract (aria-expanded/aria-controls, same a11y.* labels) -
                and the card flips on mouse hover OR while that button is
                expanded (Enter/Space/click), instead of on :focus-within. */}
            <div
              className={`group/card relative hidden aspect-2.5/2 xl:aspect-2/2.5 [perspective:1200px] rounded-xl transition-[opacity,filter,transform,scale] duration-(--duration-slow) ease-standard group-hover/grid:scale-[0.97] group-hover/grid:opacity-85 hover:!scale-100 hover:!opacity-100 focus-within:!scale-100 focus-within:!opacity-100 lg:block ${cardClassName}`}
            >
              <div
                className={`relative h-full w-full [transform-style:preserve-3d] transition-transform duration-(--duration-slow) ease-standard group-hover/card:[transform:rotateY(180deg)] ${isOpen ? "[transform:rotateY(180deg)]" : ""}`}
              >
                {/* Both variants render an <img>, but one is always display:none
                    (hidden / lg:hidden). loading="lazy" images in a display:none
                    subtree are not fetched, so only the visible variant downloads,
                    and the hidden one is out of the a11y tree (no duplicate alt). */}
                {/* Front face: title over the item's image (if the underlying
                              Sanity document has one - the schema's `image` field is
                              optional) or, when there's no image, a solid accent
                              background pulled from this site's own theme tokens
                              (bg-secondary-dark, same token Work.jsx's active filter
                              chip and Header's CTA already pair with white text) -
                              never the reference demo's arbitrary travel-photo
                              treatment. */}
                <div
                  className={`absolute inset-0 flex flex-col justify-end overflow-hidden rounded-xl shadow-overlay [backface-visibility:hidden] ${item.image ? "" : "bg-secondary-dark"}`}
                >
                  <Picture
                    image={item.image}
                    alt={item.title}
                    widths={PICTURE_WIDTHS}
                    sizes={DESKTOP_PICTURE_SIZES}
                    loading="lazy"
                    className={DESKTOP_PICTURE_CLASSES}
                  />
                  {item.image && (
                    <div
                      className={`absolute inset-0 ${TITLE_SCRIM_CLASSES}`}
                    />
                  )}
                  <h3 className="relative p-6 text-lg font-bold text-left leading-tight text-white xxxl:text-xl max-sm:text-base">
                    {/* inline-block: one pill around a title that wraps (e.g. UK
                        "Повна відповідальність"), not an overlapping pill per line. */}
                    <span className="inline-block rounded-lg p-2 bg-black/50">
                      {item.title}
                    </span>
                  </h3>
                </div>

                {/* Back face: the description this site's real About data
                              already has (previously shown alongside the title at all
                              times) - now revealed only by the flip, same "moves real
                              content behind the hover interaction" principle as the
                              earlier Work.jsx card restyle in this project. */}
                <div
                  id={backFaceId}
                  role="region"
                  aria-labelledby={flipButtonId}
                  aria-hidden={isOpen ? undefined : true}
                  className={`absolute inset-0 flex items-center overflow-hidden rounded-xl ${DESCRIPTION_SURFACE_CLASSES} p-6 shadow-overlay [backface-visibility:hidden] [transform:rotateY(180deg)]`}
                >
                  <p className="text-base text-left leading-body text-gray xxxl:text-lg">
                    {item.description}
                  </p>
                </div>
              </div>
              <button
                type="button"
                id={flipButtonId}
                aria-expanded={isOpen}
                aria-controls={backFaceId}
                aria-label={toggleLabel}
                onClick={() => toggleOpen(item.id)}
                className="app__flip-card-trigger absolute inset-0 cursor-pointer rounded-xl"
              />
            </div>

            {/* Touch viewports (<lg): stacked, tap-to-expand, no 3D
                                transform at all - see the header comment above for why. */}
            <div
              className={`lg:hidden relative flex flex-col overflow-hidden rounded-xl shadow-overlay ${cardClassName}`}
            >
              <div
                className={`relative flex flex-col justify-end overflow-hidden aspect-3/2 sm:aspect-2.5/3 ${item.image ? "" : "bg-secondary-dark"}`}
              >
                <Picture
                  image={item.image}
                  alt={item.title}
                  widths={PICTURE_WIDTHS}
                  sizes={MOBILE_PICTURE_SIZES}
                  loading="lazy"
                  className={PICTURE_CLASSES}
                />
                {item.image && (
                  <div className={`absolute inset-0 ${TITLE_SCRIM_CLASSES}`} />
                )}
                <div className="relative flex items-center justify-between gap-3 p-4">
                  <h3 className="rounded-lg p-2 bg-black/50 text-lg font-bold text-left leading-tight text-white max-sm:text-base">
                    {item.title}
                  </h3>
                  <button
                    type="button"
                    id={buttonId}
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    aria-label={toggleLabel}
                    onClick={() => toggleOpen(item.id)}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/40 bg-black/50 transition-transform duration-(--duration-base) ease-standard active:scale-90"
                  >
                    <HiPlus
                      aria-hidden="true"
                      className={`h-6 w-6 text-white transition-transform duration-(--duration-base) ease-standard ${isOpen ? "rotate-45" : ""}`}
                    />
                  </button>
                </div>
              </div>
              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    id={panelId}
                    role="region"
                    aria-labelledby={buttonId}
                    className={`overflow-hidden ${DESCRIPTION_SURFACE_CLASSES}`}
                    initial={{ height: 0, opacity: shouldReduceMotion ? 1 : 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: shouldReduceMotion ? 1 : 0 }}
                    transition={{
                      duration: shouldReduceMotion ? 0 : 0.3,
                      ease: "easeInOut",
                    }}
                  >
                    <p className="p-6 text-base text-left leading-body text-gray">
                      {item.description}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default FlipCards;
