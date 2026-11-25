import React, { useEffect, useRef, useState } from "react";
import {
  motion,
  AnimatePresence,
  useReducedMotion,
  useIsPresent,
} from "framer-motion";
import { useTranslation } from "react-i18next";
import DraggableTrack from "./DraggableTrack";
import { HiUser } from "react-icons/hi";
import Picture from "../Picture/Picture";

// Avatar (below): testimonials without a photo get a default HiUser glyph in a
// pale-accent circle instead of no avatar at all.
// Adapted from a Next.js/TSX reference (a shadcn/motion-style
// "Testimonial3" demo) into this project's plain-JS convention - same
// category of adaptation as Masonry.jsx/FlipCards.jsx's own header
// comments. Concretely:
//   - No "use client" (meaningless outside Next.js App Router).
//   - No next/image - the shared <Picture /> component instead (a WebP
//     <source> + <img loading="lazy" width/height> fallback, built from the
//     Sanity image object; this project has no Next.js image optimizer).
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
//
// Direction-specific divider-widening fix (found via live Playwright
// measurement, prompted by a user report that only clicking "Previous" - not
// "Next" - briefly widens the gap between the 2nd and 3rd card before it
// snaps back): the decorative divider strip rendered between cards (see
// `TestimonialDivider` below) is a plain, non-`motion` div with no
// `layout`/exit animation of its own, but it lives inside the SAME
// AnimatePresence child as its neighboring `TestimonialCard` - the
// `<React.Fragment key={item.id}>` in the `.map()` further down. Only the
// CARD was switched to `position: absolute` while exiting (via the
// `useIsPresent()` fix above); the plain divider stayed a normal static flex
// item for the card's whole ~500ms fade-out, so the row briefly held an
// EXTRA divider-width gap until the Fragment actually unmounted, then
// snapped back down to its correct width - exactly the reported symptom.
// Measured directly (1440px, real 10-item Sanity dataset): clicking
// "Previous" held 3 rendered divider elements from t=0ms through ~t=490ms,
// dropping to the correct 2 only at ~t=540ms once the exiting Fragment
// unmounted; clicking "Next" stayed at 2 dividers the entire time.
//
// Root cause of the asymmetry is `useTestimonialCarousel`'s rotation math:
// clicking "previous" always evicts the item currently at `visibleItems`
// array index 2 ("right") - whose Fragment DOES own a divider, since the
// `.map()` below renders one for every `index > 0`. Clicking "next" always
// evicts index 0 ("left") - whose Fragment has no divider at all (`index >
// 0` is false there). So only the item removed by "previous" ever leaves a
// stray divider behind mid-exit; "next" never did.
//
// Fix: `TestimonialDivider` reads `useIsPresent()` too. It resolves to the
// exact same boolean as the neighboring `TestimonialCard`'s own read,
// because both are siblings inside the same keyed Fragment, i.e. the same
// `PresenceChild`-provided `PresenceContext` subtree - so the divider now
// pulls itself out of flex flow in lockstep with its card the instant either
// begins exiting, instead of lingering behind alone.
//
// Mobile fix (< md / 768px, user report: "the carousel slide-transition
// animation looks bad on mobile"): every non-center card above already
// carries `hidden md:flex`/`hidden md:block` (TestimonialCard/
// TestimonialDivider respectively), so below `md` this 3-up row was ALREADY
// collapsing to a single visible card - but that collapse is a side-effect of
// a CSS display switch, not an actual transition. Verified live via
// Playwright at 375px (real Sanity dataset, clicking "Next"): the outgoing
// center card vanished in the very same frame the click fired - an instant
// `display: none` cut, since it never actually left `visibleItems`, it was
// just re-labelled from "center" to "left"/"right" (no AnimatePresence exit
// involved at all for it). Meanwhile the incoming card - previously a hidden,
// zero-size side card (`display: none` measures 0x0) - visibly STRETCHED
// from ~281px up to its full ~311px width over the following ~150ms: the
// `layout` prop above (tuned for three flex siblings re-arranging in a row,
// per the stutter-fix comment above) was tracking that display:none-to-flex
// size jump as a FLIP target it was never meant to animate. Net visible
// result: a hard cut plus a jarring stretchy pop-in, with NO horizontal slide
// motion at all (`x` stayed within ~2px the entire transition) - not a
// recognizable carousel slide.
//
// Fix: below `md`, a wholly separate single-card carousel (`TestimonialCardMobile`
// + its own `AnimatePresence`, further down) takes over instead of trying to
// coax the 3-up machinery above into behaving on a single narrow card. It
// reuses only the ALREADY-CENTERED item out of `visibleItems`
// (`visibleItems.find(item => item.position === 'center')` - resolves
// correctly whether `showSideCards` is true or not, since
// useTestimonialCarousel.js's sparse-dataset branch already returns a lone
// `{...item, position: 'center'}` array), so no data-layer change was
// needed - only presentation. It's a standard directional slide (the same
// idiom this codebase's own OLD single-card carousel used, per this file's
// top header comment: its own `AnimatePresence` + `exitBeforeEnter`, so only
// ONE card is ever mounted at a time - no risk of the "multiple simultaneous
// flex siblings" row-squeeze bug the desktop stutter-fix above exists for,
// since there's only ever one sibling here in the first place), except this
// version slides horizontally (`x: ±100%`, i.e. a full card-width off/on
// screen, per Framer's own percentage-relative-to-element-size support)
// instead of that older version's plain opacity/scale crossfade. Direction
// (which side each card enters/exits from) comes from `useTestimonialCarousel`'s
// new `direction` flag (1 = Next, -1 = Previous), set in the very same
// click/keydown handler that changes `currentIndex` - so it's always correct
// for both mouse and keyboard nav, never inferred after the fact.
//
// This is entirely additive: the desktop 3-up block above is now wrapped in
// `hidden md:flex` (was unconditional `flex`) so it's simply not rendered
// visually below `md` - nothing inside it changed, so desktop's own
// pixel-for-pixel behavior (everything documented above this comment) is
// untouched. Verified live via Playwright at both viewports after the change
// - see this feature's PR/task notes for before/after screenshots.
// `custom` carries both `direction` and `shouldReduceMotion` (not just
// direction alone) so a reduced-motion visitor gets a plain, instant swap -
// no off-screen `x` position ever applied, not merely a zero-duration
// tween through it - matching `prefers-reduced-motion` handling everywhere
// else `useReducedMotion()` is already read in this file (see
// `TestimonialCard` above).
// Author avatar shared by the desktop and mobile cards: the Sanity photo when
// there is one, else a same-size default user glyph so the card header stays
// balanced (several testimonials have no photo). The glyph is decorative -
// the author's name is already rendered as text next to it.
const Avatar = ({ item, borderClass }) =>
  item.image ? (
    <Picture
      image={item.image}
      alt={item.name}
      widths={[96, 144]}
      sizes="48px"
      width={48}
      height={48}
      loading="lazy"
      // Not the default `contents`: that promotes <picture>'s <source> to a
      // flex item of the gap-4 author row, adding a 16px phantom gap before the
      // photo. As one shrink-0 flex item it lines up with the default circle.
      pictureClassName="shrink-0"
      className={`w-12 h-12 rounded-full object-cover object-top border-2 ${borderClass}`}
    />
  ) : (
    <div
      className={`w-12 h-12 shrink-0 rounded-full border-2 flex items-center justify-center bg-secondary-light text-secondary-dark ${borderClass}`}
    >
      <HiUser aria-hidden="true" className="w-6 h-6" />
    </div>
  );

const testimonialSlideVariants = {
  enter: ({ direction, shouldReduceMotion }) =>
    shouldReduceMotion
      ? { x: 0, opacity: 1 }
      : { x: `${direction > 0 ? 100 : -100}%`, opacity: 0 },
  center: { x: 0, opacity: 1 },
  exit: ({ direction, shouldReduceMotion }) =>
    shouldReduceMotion
      ? { x: 0, opacity: 1 }
      : { x: `${direction > 0 ? -100 : 100}%`, opacity: 0 },
};

// Deliberately NOT reusing `TestimonialCard` above: that component's own
// `motion.div` is wired for the 3-up row's scale/opacity entrance +
// `useIsPresent()`/`position: absolute` exit-fade trick (both meaningless
// here - there's only ever one card mounted, never simultaneous siblings to
// FLIP against), and bolting a THIRD animation mode (directional x-slide)
// onto that already-intricate, heavily-commented component risked
// regressing the desktop behavior it documents. This duplicates the small
// "isCenter" content chunk of that component (quote + avatar/name/role -
// mobile only ever needs the center/highlighted styling, side-card-only
// concerns like the left/right gradient overlays don't apply) rather than
// share it, trading a little duplication for zero risk to the desktop card.
const TestimonialCardMobile = ({
  item,
  direction,
  shouldReduceMotion,
  slideProps,
}) => (
  <motion.div
    {...slideProps}
    custom={{ direction, shouldReduceMotion }}
    variants={testimonialSlideVariants}
    initial="enter"
    animate="center"
    exit="exit"
    transition={{
      duration: shouldReduceMotion ? 0 : 0.4,
      ease: "easeInOut",
    }}
    style={{ willChange: "transform, opacity" }}
    aria-current="true"
    data-testid="testimonial-card-center-mobile"
    className="flex flex-col justify-between rounded-xl border p-8 w-full bg-secondary border-secondary text-text-on-accent shadow-overlay"
  >
    {/* Template literal (not a plain double-quoted string) + doubled
            backslash, matching TestimonialCard above - a bare `\201C` in a
            plain JS string is parsed as a legacy octal escape (eslint's
            `no-octal-escape`), not the literal characters Tailwind's JIT
            needs to emit the CSS `content: '\201C'` unicode escape. */}
    <p
      className={`text-xl max-md:text-lg max-md:leading-body font-medium mb-8 text-left text-text-on-accent before:content-['\\201C'] after:content-['\\201D']`}
    >
      {item.quote}
    </p>
    <div className="flex items-center gap-4 mt-auto">
      <Avatar item={item} borderClass="border-black" />
      <div className="flex flex-col text-left">
        <span className="font-bold text-lg text-text-on-accent">
          {item.name}
        </span>
        <span className="text-sm text-text-on-accent">{item.role}</span>
      </div>
    </div>
  </motion.div>
);

// Checked directly against the reference (21st.dev's embedded demo bundle,
// same "Testimonial3" component this was adapted from, at 1400px with its
// own real 5-item dataset): it doesn't hit this bug at all, but for a
// different reason - it never cross-fades an exiting card in the first
// place. Frame-sampled every ~30-45ms across full transitions in both
// directions: an evicted item's Fragment (card + divider together) simply
// disappears in the very same render as the click - no card there ever
// measured `opacity` declining from 1, only the newly-entering card animates
// (0 -> 1); divider count held at a constant 2 and every card stayed
// `position: relative` the whole time, in both directions. That's a
// different structural choice (no exit-fade overlap to manage in the first
// place) than this project's own deliberate `useIsPresent()`/`position:
// absolute` exit-fade added in the prior stutter fix, which this fix is
// explicitly meant to preserve rather than revert - so the divider is
// brought in line with the card's existing exit treatment rather than
// removing the card's exit-fade to match the reference's simpler behavior.
const TestimonialDivider = () => {
  const isPresent = useIsPresent();

  return (
    <div
      aria-hidden="true"
      className="hidden md:block w-[10px] sm:w-[20px] shrink-0"
      style={{
        position: isPresent ? "relative" : "absolute",
        top: isPresent ? undefined : 0,
      }}
    >
      {/* <div className="absolute inset-0 h-full w-full bg-[repeating-linear-gradient(315deg,currentColor_0,currentColor_1px,transparent_0,transparent_50%)] bg-[length:10px_10px] text-lightGray opacity-50" /> */}
    </div>
  );
};

// `shadow-overlay` (persistent, not hover-gated) added to bring this card in
// line with this app's other two "showcase card" types - Work.jsx's
// portfolio cards and FlipCards' front/back faces both carry a constant
// `shadow-overlay` directly on the card shell, regardless of their own
// background color (white for Work.jsx, image-cover/`bg-secondary-dark` for
// FlipCards' two faces) - so applying it identically to both this card's
// `bg-secondary` (center) and `bg-white` (side) variants, rather than only
// one, matches that established precedent instead of introducing a new
// per-variant exception. Verified live: the center card's stronger
// bg-secondary/border-secondary fill doesn't make the added shadow read as
// redundant/heavy - it's the same depth cue at the same weight as the two
// existing showcase-card types, just previously missing here.
const TestimonialCard = ({
  item,
  isCenter,
  shouldReduceMotion,
  slideProps,
}) => {
  const isPresent = useIsPresent();
  const cardRef = useRef(null);

  // The blurred side cards repeat quotes that aren't the current slide, so
  // they're hidden from assistive tech (aria-hidden below) and made inert
  // (not focusable, not searchable). Set imperatively because React 17
  // doesn't know the `inert` prop. A card keeps its key while it moves
  // between slots, so this re-runs whenever it becomes / stops being center.
  useEffect(() => {
    if (isCenter) {
      cardRef.current.removeAttribute("inert");
    } else {
      cardRef.current.setAttribute("inert", "");
    }
  }, [isCenter]);

  return (
    <motion.div
      {...slideProps}
      ref={cardRef}
      aria-hidden={isCenter ? undefined : "true"}
      layout
      initial={{
        opacity: shouldReduceMotion ? 1 : 0,
        scale: shouldReduceMotion ? 1 : 0.9,
      }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{
        opacity: shouldReduceMotion ? 1 : 0,
        scale: shouldReduceMotion ? 1 : 0.9,
      }}
      transition={{
        duration: shouldReduceMotion ? 0 : 0.5,
        type: shouldReduceMotion ? "tween" : "spring",
      }}
      style={{
        willChange: "transform, opacity",
        position: isPresent ? "relative" : "absolute",
        top: isPresent ? undefined : 0,
      }}
      aria-current={isCenter ? "true" : undefined}
      data-testid={isCenter ? "testimonial-card-center" : undefined}
      className={`flex flex-col justify-between rounded-xl border p-8 w-full md:w-[300px] shrink-0 overflow-hidden shadow-overlay ${
        isCenter
          ? "bg-secondary border-secondary text-text-on-accent z-20"
          : "hidden md:flex bg-white border-lightGray text-gray z-0"
      }`}
    >
      {/* Tailwind v4 migration (Stage 2) - `via-white/40` removed from
                both edge-fade gradients below. Under v3, this codebase's
                color tokens are all raw `oklch(...)` values behind a plain
                `var(--token)` (not the `rgb(var(...) / <alpha-value>)`
                pattern Tailwind's v3 opacity-modifier syntax needs to
                decompose a color), so `via-white/40` silently emitted no CSS
                at all - the gradient rendered as a plain 2-stop
                `from-white to-transparent` fade. v4 uses `color-mix()` for
                opacity modifiers, which doesn't need to decompose the color,
                so `via-white/40` would start actually rendering post-upgrade
                (a third gradient stop, changing the fade curve). Removed
                outright to keep the exact same 2-stop fade this codebase has
                always actually rendered - zero visual change is this
                migration stage's explicit goal. */}
      {!isCenter && item.position === "left" && (
        <div
          aria-hidden="true"
          className="absolute inset-0 z-10 bg-gradient-to-r from-white to-transparent pointer-events-none"
        />
      )}
      {!isCenter && item.position === "right" && (
        <div
          aria-hidden="true"
          className="absolute inset-0 z-10 bg-gradient-to-l from-white to-transparent pointer-events-none"
        />
      )}
      {/* The visual smart-quote marks are pure CSS generated content
                (before/after pseudo-elements), not literal characters in the
                JSX text - this keeps the accessible/DOM text content exactly
                equal to the real quote string (matching Testimonial.test.js's
                existing exact-text assertions, e.g. getByText('Feedback one')),
                rather than polluting it with decorative punctuation. */}
      <p
        className={`text-xl max-md:text-lg max-md:leading-body font-medium mb-8 text-left before:content-['\\201C'] after:content-['\\201D'] ${
          isCenter ? "text-text-on-accent" : "text-black blur-[1px] opacity-70"
        }`}
      >
        {item.quote}
      </p>
      <div className="flex items-center gap-4 mt-auto">
        <Avatar
          item={item}
          borderClass={isCenter ? "border-black" : "border-secondary"}
        />
        <div className="flex flex-col text-left">
          <span
            className={`font-bold text-lg ${
              isCenter ? "text-text-on-accent" : "text-secondary-dark"
            }`}
          >
            {item.name}
          </span>
          <span
            className={`text-sm ${isCenter ? "text-text-on-accent" : "text-gray"}`}
          >
            {item.role}
          </span>
        </div>
      </div>
    </motion.div>
  );
};

// `currentIndex`/`handleNext`/`handlePrev`/`visibleItems`/`showSideCards`/
// `total` used to live inside this component (own `useState`/`useCallback`/
// `useEffect`/`useMemo` + the arrow-key listener). They're now lifted into
// the `useTestimonialCarousel` hook (same folder) so Testimonial.jsx can call
// that hook once and share the resulting state with both this card row AND
// the nav buttons rendered next to its heading, above the carousel. This
// component now just renders the animated card row from whatever state it's
// handed - no behavior change to the sliding/AnimatePresence mechanics below.
// `id` goes on the carousel region so the external prev/next buttons can
// reference it with aria-controls.
// `onNext`/`onPrev` (the same handlers the nav buttons use) make the card row
// draggable/swipeable; without them, or with fewer than 2 items, it isn't.
const TestimonialCarousel = ({
  id,
  visibleItems,
  total,
  direction = 1,
  onNext,
  onPrev,
}) => {
  const shouldReduceMotion = useReducedMotion();
  const { t } = useTranslation();

  // Used by the mobile single-card slide and the live region below -
  // resolves correctly whether `visibleItems` has 3 slots
  // (left/center/right) or just 1 (the `showSideCards === false`
  // sparse-dataset branch in useTestimonialCarousel.js), since both always
  // label the active item `position: 'center'`.
  const centerItem =
    visibleItems.find((item) => item.position === "center") ?? visibleItems[0];
  const centerId = centerItem?.id;
  const isDraggable = total > 1 && Boolean(onNext && onPrev);

  // The live region stays empty until the visitor actually changes the
  // slide, so the first render (and page load) announces nothing.
  const initialCenterIdRef = useRef(centerId);
  const [hasNavigated, setHasNavigated] = useState(false);
  useEffect(() => {
    if (initialCenterIdRef.current === undefined) {
      initialCenterIdRef.current = centerId;
    } else if (centerId !== initialCenterIdRef.current) {
      setHasNavigated(true);
    }
  }, [centerId]);

  if (total === 0) {
    return null;
  }

  // APG carousel pattern: each card is a "slide" group named by its
  // position, inside the "carousel" region rendered below.
  const getSlideProps = (item) => ({
    role: "group",
    "aria-roledescription": t("a11y.slide", "slide"),
    "aria-label": t("a11y.slide_position", "{{index}} of {{total}}", {
      index: item.index + 1,
      total,
    }),
  });

  const announcement = hasNavigated
    ? t(
        "a11y.testimonial_slide_status",
        "Testimonial {{index}} of {{total}}: {{name}}",
        {
          index: centerItem.index + 1,
          total,
          name: centerItem.name,
        },
      )
    : "";

  return (
    <div
      id={id}
      role="region"
      aria-roledescription={t("a11y.carousel", "carousel")}
      // Not "Testimonials": that is the section heading, and two regions
      // with the same name are indistinguishable to screen readers.
      aria-label={t("a11y.testimonials_carousel", "Client reviews")}
      className="w-full"
    >
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {announcement}
      </div>
      {/* Desktop (>= md / 768px): the original left/center/right sliding
                3-up layout, untouched - see this file's header comment for its
                full history. Simply not rendered below `md` now (was an
                unconditional `flex`) - the mobile single-card slide further
                down takes over there instead. */}
      <div className="hidden w-full md:flex flex-col items-center overflow-x-clip">
        <DraggableTrack
          enabled={isDraggable}
          onNext={onNext}
          onPrev={onPrev}
          className="relative w-full max-w-6xl px-4 flex items-stretch justify-center"
        >
          {/* `relative` here (not on the old per-card motion.div) is the
                        positioned ancestor an exiting card anchors to once it
                        switches itself to `position: absolute` - see
                        TestimonialCard's `useIsPresent()` fix above. */}
          <div className="relative flex flex-row items-stretch justify-center w-full">
            <AnimatePresence>
              {visibleItems.map((item, index) => {
                const isCenter = item.position === "center";

                return (
                  <React.Fragment key={item.id}>
                    {index > 0 && <TestimonialDivider />}
                    <TestimonialCard
                      item={item}
                      isCenter={isCenter}
                      shouldReduceMotion={shouldReduceMotion}
                      slideProps={getSlideProps(item)}
                    />
                  </React.Fragment>
                );
              })}
            </AnimatePresence>
          </div>
        </DraggableTrack>
      </div>

      {/* Mobile (< md / 768px): single-card horizontal slide - see this
                file's "Mobile fix" header comment above TestimonialCardMobile
                for what was wrong with letting the desktop 3-up row collapse
                down to one card via CSS alone. `overflow-hidden` masks the
                card while it's translated off to either side, so it reads as
                sliding within the carousel's own window rather than bleeding
                into neighboring page content. `exitBeforeEnter` (this file's
                own established single-slot-swap idiom, see the top header
                comment) guarantees only one card is ever mounted at a time,
                so there's no sibling to squeeze/overlap regardless of how
                differently-sized two consecutive quotes are. */}
      <div className="w-full md:hidden md:px-4 overflow-hidden">
        <DraggableTrack enabled={isDraggable} onNext={onNext} onPrev={onPrev}>
          <AnimatePresence
            custom={{ direction, shouldReduceMotion }}
            exitBeforeEnter
          >
            <TestimonialCardMobile
              key={centerItem.id}
              item={centerItem}
              direction={direction}
              shouldReduceMotion={shouldReduceMotion}
              slideProps={getSlideProps(centerItem)}
            />
          </AnimatePresence>
        </DraggableTrack>
      </div>
    </div>
  );
};

export default TestimonialCarousel;
