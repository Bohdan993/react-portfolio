import React, { useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { HiPlus } from "react-icons/hi";

import "./ExperienceAccordion.scss";

// Adapted from a shadcn-style Next.js/TSX reference ("FAQ Monochrome" - a
// full-page FAQ accordion with its own dark/light toggle + hero, of which
// only the accordion ROW's visual/interaction DNA is ported here, not the
// page chrome) into this project's plain-JS convention - same category of
// adaptation as FlipCards.jsx's own header comment (no TS props/interfaces,
// no shadcn `/components/ui` primitives, no Radix, no `cn()`/clsx - a plain
// `${}` template-literal className join is enough here too).
//
// This component is presentation + interaction only - it does NOT own the
// single-open accordion state. Skills.jsx already tracks `openPanelId` across
// every year-grouped work entry (so opening one role anywhere in the list
// closes any other), so `isOpen`/`onToggle` are threaded down as props
// instead of duplicating that state here.
//
// DNA kept from the reference:
//   - a rounded "glass" panel per row (this project has no `rounded-3xl`/
//     backdrop-blur token of its own beyond `rounded-xl` (--radius-xl, 12px)
//     - reused that instead of pasting the reference's raw 24px value, same
//       radius FlipCards.jsx's/Testimonial's own cards already use).
//   - a circular icon badge (not a bare chevron) whose icon rotates to read
//     as a plus-becomes-x, with a ping-pulse ring while open.
//   - a mouse-follow radial glow, toggled via the `--glow-x`/`--glow-y`
//     custom-property technique (plain DOM/CSS, no new dependency) - disabled
//     entirely under `prefers-reduced-motion`, matching Cursor.jsx's own
//     precedent of fully disabling a purely-decorative pointer-follow effect
//     rather than just shortening it.
//   - a small uppercase pill next to the title - mapped to `work.company`
//     (the closest analogous "tag" this Sanity schema has to the reference's
//     `meta` category tag).
//   - a smooth expand/collapse of the answer region.
//
// The expand/collapse itself reuses this file's own established idiom
// (AnimatePresence + a height/opacity `motion.div`, `shouldReduceMotion`
// collapsing the transition to instant) rather than the reference's CSS-only
// `max-h-64` transition, for consistency with how Skills.jsx already animates
// every other reveal in this section.
const ExperienceAccordion = ({
  work,
  experience,
  panelId,
  isOpen,
  onToggle,
  bullets,
  shouldReduceMotion,
}) => {
  const buttonId = `${panelId}-trigger`;

  // Mouse-follow glow: ported near-verbatim from the reference (plain DOM
  // custom properties on the row itself, read back by the glow layer's own
  // inline `radial-gradient(... at var(--glow-x, 50%) var(--glow-y, 50%) ...)`
  // background). No-ops (and the glow layer isn't even rendered - see
  // below) under `shouldReduceMotion`, same as Cursor.jsx's pointer-follow
  // ring/dot.
  //   const handleMouseMove = useCallback(
  //     (event) => {
  //       if (shouldReduceMotion) return;

  //       const rect = event.currentTarget.getBoundingClientRect();
  //       event.currentTarget.style.setProperty(
  //         "--glow-x",
  //         `${event.clientX - rect.left}px`,
  //       );
  //       event.currentTarget.style.setProperty(
  //         "--glow-y",
  //         `${event.clientY - rect.top}px`,
  //       );
  //     },
  //     [shouldReduceMotion],
  //   );

  //   const handleMouseLeave = useCallback(
  //     (event) => {
  //       if (shouldReduceMotion) return;

  //       event.currentTarget.style.removeProperty("--glow-x");
  //       event.currentTarget.style.removeProperty("--glow-y");
  //     },
  //     [shouldReduceMotion],
  //   );

  return (
    <div
      // No backdrop-blur here (owner decision: blur is reserved for the
      // navbar) - a more opaque white than --surface-glass stands in for it.
      className="group relative rounded-xl border border-lightGray bg-white/80 transition-all duration-base ease-standard hover:translate-y-lift-sm focus-within:translate-y-lift-sm"
      //   onMouseMove={handleMouseMove}
      //   onMouseLeave={handleMouseLeave}
    >
      {/* Radial glow layer: `rounded-[inherit]` (rather than
                `overflow-hidden` on the row itself, the reference's approach)
                clips the gradient to the row's own rounded corners via plain
                background-clip - avoids also clipping the icon badge's
                ping-pulse ring below, which briefly grows past its own 48px
                box. rgba(0,0,0,0.06)/0.7 stop are the reference's own glow
                values (no project token models "a soft radial highlight
                fraction of black"); kept as the load-bearing raw values they
                are. */}
      {!shouldReduceMotion && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-slow ease-standard ${isOpen ? "opacity-100" : "opacity-0 group-hover:opacity-100"}`}
          //   style={{
          //     background:
          //       "radial-gradient(240px circle at var(--glow-x, 50%) var(--glow-y, 50%), rgba(0, 0, 0, 0.06), transparent 70%)",
          //   }}
        />
      )}
      {/* `app__experience-accordion-toggle` is a bare marker class
                (ExperienceAccordion.scss) for the shared 3-rule
                :focus/:focus:not(:focus-visible)/:focus-visible focus-ring
                pattern only - see that file, and Skills.scss/Header.scss for
                the same convention. Everything else here is Tailwind. */}
      {/* APG accordion pattern: the heading wraps the button (a heading
                inside a <button> is invalid). h3 sits under the section's h2;
                `m-0 [font:inherit]` keeps it from adding any spacing or type
                of its own, so the row looks exactly as before. */}
      <h3 className="m-0 [font:inherit]">
        <button
          type="button"
          id={buttonId}
          className="app__experience-accordion-toggle relative flex w-full items-start gap-5 rounded-xl border-none bg-transparent m-0 px-6 py-6 text-left cursor-pointer [font:inherit] max-[450px]:gap-4 max-[450px]:px-4 max-[450px]:py-5"
          aria-expanded={isOpen}
          aria-controls={panelId}
          onClick={onToggle}
        >
          <span
            className={`relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full border transition-all duration-base ease-standard group-hover:scale-105 border-secondary bg-secondary-light`}
          >
            {isOpen && !shouldReduceMotion && (
              <span
                aria-hidden="true"
                // 3 pulses, then stop (WCAG 2.2.2 - no endless decorative motion).
                className="pointer-events-none absolute inset-0 rounded-full border border-secondary opacity-30 animate-ping [animation-iteration-count:3]"
              />
            )}
            <HiPlus
              aria-hidden="true"
              className={`relative h-5 w-5 transition-transform duration-base ease-standard ${isOpen ? "rotate-45 text-secondary-dark" : "text-gray"}`}
            />
          </span>
          <span className="flex flex-1 flex-col gap-3">
            <span className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
              <span className="bold-text">{work.name}</span>
              {experience.year && (
                // Uppercase pill (reference's `meta` category tag,
                // mapped to `work.company` as the closest
                // analogous "tag" this Sanity schema has).
                // `tracking-[0.35em]` is the reference's own
                // ultra-wide pill letter-spacing - no project
                // token covers spacing this wide (the tightest
                // named tokens, --tracking-hero/-title, both go
                // negative), kept as the load-bearing raw value.
                // text-black, not text-gray: gray only reaches ~4.3:1 on
                // the white/80 row over a green circle (needs 4.5:1).
                <span className="inline-flex w-fit max-w-full shrink-0 items-center whitespace-nowrap rounded-full border border-lightGray px-3 py-1 text-sm uppercase tracking-[0.35em] text-black max-md:whitespace-normal max-md:tracking-[0.15em] sm:ml-auto">
                  {experience.year}
                </span>
              )}
            </span>
          </span>
        </button>
      </h3>
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            id={panelId}
            role="region"
            aria-labelledby={buttonId}
            className="overflow-hidden"
            initial={{ height: 0, opacity: shouldReduceMotion ? 1 : 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: shouldReduceMotion ? 1 : 0 }}
            transition={{
              duration: shouldReduceMotion ? 0 : 0.3,
              ease: "easeInOut",
            }}
          >
            {/* `pl-18` (72px) + the list's own `pl-5` (20px) = 92px
                            (badge's own 48px width + the button's 20px gap +
                            the button's 24px left padding), so the bullet text
                            sits under the title text and the outside markers
                            hang in the list's own padding, inside the card -
                            the reference gets this for free (its panel sits
                            inside the same text column as the title); here
                            the panel is a sibling of the button (matching
                            this file's own established pattern of a
                            conditionally-mounted sibling `motion.div`, not
                            nested inside the interactive button), so the
                            indent is reproduced manually instead. */}
            <div className="px-6 pb-6 pl-18 max-[450px]:px-4 max-[450px]:pl-4">
              <ul className="list-disc list-outside m-0 pl-5 text-base xxxl:text-lg">
                {bullets.map((bullet, bulletIndex) => (
                  // eslint-disable-next-line react/no-array-index-key
                  <li
                    key={bulletIndex}
                    // text-black for >=4.5:1 over the circles (see pill).
                    className="font-normal text-black leading-body mb-2 last:mb-0"
                  >
                    {bullet}
                  </li>
                ))}
              </ul>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ExperienceAccordion;
