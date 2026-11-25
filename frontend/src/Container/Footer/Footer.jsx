import React, { useEffect, useRef, useState } from "react";
import { HiArrowRight } from "react-icons/hi";
import { HiMail, HiPhone } from "react-icons/hi";
import { FaTelegramPlane, FaViber } from "react-icons/fa";
import { useTranslation } from "react-i18next";

import { withAppWrap, withMotionWrap } from "../../HOC";
import { SectionTitle } from "../../Components/SectionTitle";
import { RollText } from "../../Components/RollText";
import "./Footer.scss";

// Put on the section <h2> and used by withAppWrap (bottom of this file) as the
// section's aria-labelledby target.
const HEADING_ID = "contact-heading";

// Decorative background circles (withAppWrap's 4th arg - see Header.jsx/
// Work.jsx for the same convention). This section previously passed none at
// all (the call at the bottom of this file stopped at 3 args), so
// Circles.jsx's own `classNames = []` default rendered zero circles here -
// not an intentional "sparser than About.jsx" choice, just a missing
// argument. Sized to Work.jsx's density (6) rather than About.jsx's (3):
// this section's new two-column layout (info-list left / form right, see
// the JSX below) plus the centered heading above it gives circles more
// distinct areas to occupy without bunching, and - now that this section
// sits on the same transparent/`bg-primary` background as every other
// section instead of the old solid `bg-secondary` green fill - they're
// actually visible here (translucent green blobs against a light page
// background) rather than blending into a same-color section fill, so a
// richer treatment reads correctly instead of being wasted.
//
// Positions picked against the section's own two real content regions
// (`circle-position-N` percentages are relative to this section's own box,
// not the page) rather than reused wholesale from another Container:
//   - position-1 (10%,15%) top-left, behind the email info-card
//   - position-10 (81%,7%) top-right, above the form's top row
//   - position-3 (84%,35%) right side, behind the form body
//   - position-6 (12%,75%) bottom-left, behind the phone info-card
//   - position-8 (33%,41%) center, a small pale anchor bridging the two
//     columns rather than a wall of empty space between them
//   - position-9 (57%,19%) upper-middle-right, the richest/most opaque
//     (circle-type-5) accent - see the correction note below for why this
//     one isn't at position-7 anymore
// None of these overlap the centered heading/eyebrow block, which sits in
// the horizontal middle of the top ~15% of the section.
//
// Second correction (live-measured via Playwright, same technique as the
// first correction below, re-run after Circles.jsx's amplitude rework
// raised the 80px bucket's half-range from ~64.5px to up to 90px): the
// `circle-3`/80px entry at `position-6` (12%,75% - low in the section) went
// from a comfortable margin under the old, smaller half-range to as little
// as ~11px of worst-case clearance above the SiteFooter bar across repeated
// randomized-jitter trials at 1440px - thin enough to risk tipping over on
// an unlucky draw, even though no trial actually bled. Its sibling
// `circle-3`/80px entry at `position-8` (33%,41% - mid-section, further from
// the bottom edge) was unaffected (still ~250px+ of clearance). Rather than
// shrink the 80px bucket back down (which would undo the amplitude rework's
// whole point for that size), swapped the SIZE token between `position-1`
// (10%,15% - near the section's TOP, where clearance is governed by margin
// to the heading above, not the footer below, and is ample regardless of
// circle size) and `position-6` - same swap-slots-not-shrink-circles
// convention the first correction below already used. `circle-4`/40px (the
// smallest bucket, max half-range 50px) now sits at `position-6` instead,
// re-verified via the same Playwright sweep to clear the SiteFooter bar by
// a comfortable margin across the same randomized-jitter trials; `circle-3`/
// 80px now sits at `position-1`, re-verified to still clear the top-of-
// section heading block exactly as position-1 always has (it's a
// `left-[10%]` circle, off to the side of the horizontally-centered
// heading, not underneath it).
//
// Correction (live-measured, both against this section's OWN bottom edge
// and the separate sibling SiteFooter bar rendered directly below it): a
// circle's *static* `top-N%` placement is not the whole story once the
// scroll-linked parallax in Circles.jsx is added on top - each circle's
// OUTER wrapper also swings by +/-halfRange px (see Circles.jsx's
// PARALLAX_MIN/MAX_HALF_RANGE) as the page scrolls through its crossing
// window, so the box that actually needs to clear the section's bottom
// edge is `top% * sectionHeight + size + halfRange`, not just `top% *
// sectionHeight + size`. Two of the six original entries missed that and
// bled into (or past) the SiteFooter bar at some point during that swing,
// confirmed via a full scroll-depth sweep (Playwright, sampling every
// circle's bounding box across the section's entire scroll range, at both
// 1440px and ~375px viewports):
//   - the 245px/circle-type-5 circle at the old `position-7` (88%,82%) -
//     the original bug: at 1440px its worst-case box reached ~296px past
//     this section's own bottom edge and ~208px past the SiteFooter's own
//     bottom edge, clearly bleeding through the footer's otherwise clean
//     solid bar. Moved to `position-9` (57%,19%) instead - same size/type
//     (kept as the section's richest accent), just far enough up the
//     section that even its full downward parallax swing lands with
//     ~147px of clearance above the section's bottom edge.
//   - the 300px/circle-1 circle at `position-3` (84%,35%) - not flagged in
//     the original screenshot, but the same sweep showed it dipping ~92px
//     past the section's own bottom edge and ~4px past the SiteFooter's
//     bottom edge at its own worst-case scroll depth (this is exactly the
//     "large sweep circle deliberately overflows its section" convention
//     Circles.jsx documents for `circle-1`/`position-3` elsewhere - fine
//     everywhere else, not fine here specifically, since this section's
//     very next sibling is the plain SiteFooter bar rather than more
//     circle-covered page). Swapped sizes with the position-10 entry
//     instead of shrinking either circle: `circle-1` (300px) now sits at
//     `position-10` (7% from the top, ~105px worst-case clearance) and
//     `circle-2` (175px) now sits at `position-3` (~171px worst-case
//     clearance) - the section keeps one 300px "big sweep" circle and one
//     175px circle, just at swapped slots, with every circle re-verified
//     (via the same sweep) to clear both the section's own bottom edge and
//     the SiteFooter bar at every scroll depth, at both breakpoints.
// Mobile redistribution (see Components/Circles/Circles.jsx's own
// CIRCLE_CLASS_MAP header comment): `circle-position-9` is Footer-only, so it
// keeps the bare token - and, being this section's largest/riskiest circle
// (245px), its mobile override keeps the SAME "high in the section, safest
// slot" placement strategy the desktop clearance analysis above already
// established, rather than an arbitrary evenly-spaced slot. The other four
// entries (`-1`/`-3`/`-6`/`-8`) are all shared with an earlier section
// (Header/About/Work), so they use their forked `-footer` mobile variants -
// same desktop values, `max-lg:` overrides tuned to this section's own
// 5-circle, ~933px-tall mobile box. Re-verified via a real (non-reduced-
// motion) scroll-depth sweep at 375px that every circle's full parallax
// swing still clears the SiteFooter bar below - see that sweep's own
// results in this pass's report, same technique the desktop analysis above
// used at 1440px.
const classNames = [
  ["circle-3", "circle-position-1-footer", "circle-type-5"],
  // ["circle-1", "circle-position-10", "circle-type-2"],
  ["circle-2", "circle-position-3-footer", "circle-type-1"],
  ["circle-4", "circle-position-6-footer", "circle-type-3"],
  ["circle-3", "circle-position-8-footer", "circle-type-4"],
  ["circle-5", "circle-position-9", "circle-type-5"],
];

// Shared hover/keyboard-focus feedback for all four contact items (transforms
// and colours only, so nothing shifts layout; the global reduced-motion rule in
// index.css collapses the durations).
const CONTACT_BADGE_CLASS =
  "shrink-0 w-[75px] h-[75px] rounded-full bg-secondary-light flex justify-center items-center transition-colors duration-base ease-standard group-hover:bg-accent-200 group-focus-visible:bg-accent-200";
const CONTACT_ICON_CLASS =
  "w-8 h-8 text-secondary-dark transition-transform duration-base ease-standard group-hover:scale-110 group-focus-visible:scale-110";
const CONTACT_VALUE_CLASS =
  "text-base font-normal text-gray [overflow-wrap:anywhere] transition-colors duration-base ease-standard group-hover:text-secondary-dark group-focus-visible:text-secondary-dark";

// Extra contact channels shown under the email link, same badge pattern.
// `isExternal` links open in a new tab (web URL); viber:/tel: hand off to the
// installed app, so they stay in the same tab. The aria-label always contains
// the visible label and value so the accessible name matches what is seen.
const CONTACT_LINKS = [
  {
    key: "telegram",
    href: "https://t.me/bohdan193",
    isExternal: true,
    Icon: FaTelegramPlane,
    label: "Telegram",
    value: "@bohdan193",
    ariaKey: "contact.telegram_aria",
    ariaDefault: "Chat on Telegram",
  },
  {
    key: "viber",
    href: "viber://chat?number=%2B380974140212",
    isExternal: false,
    Icon: FaViber,
    label: "Viber",
    value: "+380 97 414 0212",
    ariaKey: "contact.viber_aria",
    ariaDefault: "Chat on Viber",
  },
  {
    key: "phone",
    href: "tel:+380974140212",
    isExternal: false,
    Icon: HiPhone,
    labelKey: "contact.phone_label",
    labelDefault: "Phone",
    value: "+380 97 414 0212",
    ariaKey: "contact.phone_aria",
    ariaDefault: "Phone: call",
  },
];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ERROR_MESSAGE_ID = "footer-contact-error";

const Footer = () => {
  const { t } = useTranslation();
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    message: "",
  });
  const [isFormSubmitted, setIsFormSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  // True after a submit attempt fails validation, false once one passes -
  // so fields are only flagged aria-invalid after the user tried to submit.
  const [hasFieldErrors, setHasFieldErrors] = useState(false);
  const thankYouHeadingRef = useRef(null);
  const { email, name, message } = formData;

  // The form (and the focused submit button) unmounts on success; move focus
  // to the thank-you heading so it is announced instead of focus being lost.
  useEffect(() => {
    if (isFormSubmitted) {
      thankYouHeadingRef.current.focus();
    }
  }, [isFormSubmitted]);

  // Per-field view of validateForm's rules, live, so a field's aria-invalid
  // clears as soon as the user fixes it.
  const invalidFields = {
    name: !name.trim(),
    email: !EMAIL_REGEX.test(email.trim()),
    message: !message.trim(),
  };
  const getFieldErrorProps = (fieldName) =>
    hasFieldErrors && invalidFields[fieldName]
      ? { "aria-invalid": "true", "aria-describedby": ERROR_MESSAGE_ID }
      : {};

  const handleChangeInput = (e) => {
    const { name, value } = e.target;

    setFormData({ ...formData, [name]: value });
  };

  const validateForm = () => {
    if (!name.trim() || !email.trim() || !message.trim()) {
      return t(
        "contact.error_required",
        "Please fill in your name, email, and message.",
      );
    }

    if (!EMAIL_REGEX.test(email.trim())) {
      return t("contact.error_email", "Please provide a valid email address.");
    }

    return "";
  };

  const handleSubmit = (e) => {
    if (loading) {
      return;
    }

    const validationError = validateForm();

    if (validationError) {
      setError(validationError);
      setHasFieldErrors(true);
      return;
    }

    setError("");
    setHasFieldErrors(false);
    setLoading(true);

    fetch("/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, message }),
    })
      .then(async (response) => {
        const data = await response.json().catch(() => ({}));

        if (!response.ok || !data.success) {
          throw new Error(
            data.error ||
              t(
                "contact.error_generic",
                "Something went wrong. Please try again later.",
              ),
          );
        }

        setLoading(false);
        setIsFormSubmitted(true);
      })
      .catch((submitError) => {
        setLoading(false);
        setError(
          submitError.message ||
            t(
              "contact.error_generic",
              "Something went wrong. Please try again later.",
            ),
        );
      });
  };

  // Real <form> submit (Enter in a field, or the type="submit" button) -
  // stops the native page navigation, then defers to handleSubmit unchanged.
  const handleFormSubmit = (e) => {
    e.preventDefault();
    handleSubmit(e);
  };

  return (
    <>
      {/* Two-column layout restructure (title+description+email on the
                left, form on the right - reference-style proportions, not
                reference colors/fonts/button treatment): the heading block
                used to be centered above both columns; it now opens the LEFT
                column, left-aligned, immediately followed by the email link,
                matching the reference's "title top-left, description below
                it, contact info near the bottom of that column" rhythm. The
                phone tile that used to sit under the email tile is dropped
                entirely here (not relocated) - only the email was asked for
                in this column.

                Row uses `items-stretch` (not the old `items-start`) so both
                columns share one height once the form (naturally taller,
                three fields + a button) sits beside the shorter title/
                description/email column; the left column then uses its own
                `justify-between` to let that extra height push the email
                down toward the bottom of the column, the same "info near the
                bottom" placement the reference shows, without needing a
                fixed/guessed pixel height on either side. */}
      <div className="flex flex-row items-stretch justify-between gap-10 w-full max-xl:flex-col">
        {/* LEFT: heading + description + email, left-aligned. */}
        <div className="flex flex-col justify-between gap-10 w-full max-w-[600px] max-xl:max-w-full">
          <div className="text-left">
            <SectionTitle
              id={HEADING_ID}
              eyebrow={t("contact.eyebrow", "Contact Me")}
              lead={t("contact.heading", "I Want To Hear")}
              accent={t("contact.heading_highlight", "From You")}
              align="left"
            />
            {/* Kept text-black (not the body gray): a decorative circle sits
                behind this paragraph on mobile, where gray drops to ~2.5:1. */}
            <p className="text-base leading-body text-black mt-4 max-w-125">
              {t(
                "contact.intro",
                "Need a custom WordPress site, a Figma design brought to life, or an API integration? Tell me a little about your project and I'll get back to you as soon as I can.",
              )}
            </p>
          </div>

          <div className="grid grid-cols-1 min-[620px]:grid-cols-2 gap-x-6 gap-y-6">
            {/* Email link: simplified from the old two-tile info-list
                        (that treatment made sense for a *list* of two rows;
                        here it's the column's one remaining contact detail,
                        folded into the text flow instead of a standalone
                        card) while still keeping the same icon-badge language
                        Skills.jsx's icon-trigger circles already establish
                        elsewhere in this app, and the same "single real <a>
                        as one full hit area" pattern the old tiles used. */}
            <a
              href="mailto:bohdan1trush@gmail.com"
              className="app__footer-link inline-flex flex-row items-center gap-3 no-underline cursor-pointer w-fit min-w-0 group"
            >
              {/* Restyled to match the DizMe reference's own email contact-info
                        item (proportions/hierarchy adapted, not its raw pixel
                        values): a much bigger circular badge - reusing
                        Skills.jsx's own `w-[75px] h-[75px]`/`w-1/2 h-1/2` icon
                        icon-trigger-circle convention verbatim rather than
                        inventing a new size - under a bigger, medium-weight
                        label (`text-2xl`/31.25px, this project's closest type-
                        scale step to the reference's 30px) with the actual
                        email address demoted to a smaller, regular-weight,
                        muted-gray value (`text-base`/16px + `text-gray`, the
                        same "muted gray body text" role `.p-text` already
                        establishes elsewhere) below it - the reference's
                        "big label, small gray value" hierarchy, this project's
                        own tokens. */}
              <span
                className={CONTACT_BADGE_CLASS}
                aria-hidden="true"
              >
                {/* Swapped the old colorful chat-bubble-with-heart raster
                            (Assets/email.png) for a plain outline envelope -
                            react-icons' Feather set (`FiMail`) is the closest
                            match to the DizMe reference's thin-stroke,
                            open-flap, no-fill mail glyph. Colored
                            `text-secondary-dark` rather than the reference's
                            literal white: this badge's own bg
                            (`bg-secondary-light`, a pale mint tint) is not the
                            reference's solid green fill, so white would sit
                            at near-zero contrast here. `text-secondary-dark`
                            reuses the exact pairing index.css already
                            verified against this same token
                            (rgb(0,127,37)/rgb(209,250,229) = 4.549:1, clears
                            AA) rather than introducing an unverified color. */}
                <HiMail className={CONTACT_ICON_CLASS} />
              </span>
              <span className="flex flex-col items-start gap-1 min-w-0">
                <span className="text-xl max-sm:text-lg font-medium text-black">
                  {t("contact.email_label", "Email")}
                </span>
                <span className={CONTACT_VALUE_CLASS}>
                  bohdan1trush@gmail.com
                </span>
              </span>
            </a>
            {CONTACT_LINKS.map(
              ({
                key,
                href,
                isExternal,
                Icon,
                label,
                labelKey,
                labelDefault,
                value,
                ariaKey,
                ariaDefault,
              }) => {
                const visibleLabel = labelKey
                  ? t(labelKey, labelDefault)
                  : label;

                return (
                  <a
                    key={key}
                    href={href}
                    {...(isExternal && {
                      target: "_blank",
                      rel: "noopener noreferrer",
                    })}
                    aria-label={`${t(ariaKey, ariaDefault)} ${value}`}
                    className="app__footer-link inline-flex flex-row items-center gap-3 no-underline cursor-pointer w-fit min-w-0 group"
                  >
                    <span
                      className={CONTACT_BADGE_CLASS}
                      aria-hidden="true"
                    >
                      <Icon
                        className={CONTACT_ICON_CLASS}
                        aria-hidden="true"
                      />
                    </span>
                    <span className="flex flex-col items-start gap-1 min-w-0">
                      <span className="text-xl max-sm:text-lg font-medium text-black">
                        {visibleLabel}
                      </span>
                      <span className={CONTACT_VALUE_CLASS}>
                        {value}
                      </span>
                    </span>
                  </a>
                );
              },
            )}
          </div>
        </div>

        {/* RIGHT: the real contact form. */}
        <div className="flex-1 w-full">
          {!isFormSubmitted ? (
            <form noValidate onSubmit={handleFormSubmit}>
              <div className="app__flex flex-col w-full">
                {/* Visible-at-rest field borders (live user feedback fix):
                                this section's background went from a solid green fill to
                                transparent/`bg-primary` in an earlier pass (see the
                                withAppWrap-call comment at the bottom of this file), but
                                these field wrappers' own background is ALSO `bg-primary` -
                                identical to the page behind them - so with the old
                                `border-none` a field was genuinely invisible until
                                `hover:shadow-hover` kicked in. Reuses this section's own
                                already-established "distinct tile" border token
                                (`border-lightGray`) rather than inventing a new gray.
                                Focus target moved from the inner `<input>`/`<textarea>` to
                                this wrapper `<div>` (see Footer.scss/`.app__footer-field`)
                                so the shared focus-ring wraps the whole bordered field
                                instead of sitting flush against the wrapper's own border -
                                see that file for the full investigation. */}
                <div className="flex flex-row gap-4 w-full max-w-[720px] my-3 max-sm:flex-col">
                  <div className="app__footer-field app__flex flex-1 rounded-md cursor-pointer">
                    <label htmlFor="footer-contact-name" className="sr-only">
                      {t("a11y.contact_name", "Your name")}
                    </label>
                    <input
                      className="p-text w-full p-[0.95rem] border rounded-md font-base text-black outline-hidden focus:border-focus-ring focus:ring-2 focus:ring-focus-ring transition-shadow border-secondary-dark bg-white/90 placeholder:text-gray"
                      type="text"
                      placeholder={t("contact.placeholder_name", "Your Name")}
                      name="name"
                      value={name}
                      onChange={handleChangeInput}
                      id="footer-contact-name"
                      required
                      aria-required="true"
                      {...getFieldErrorProps("name")}
                      autoComplete="name"
                    />
                  </div>
                  <div className="app__footer-field app__flex flex-1 rounded-md cursor-pointer">
                    <label htmlFor="footer-contact-email" className="sr-only">
                      {t("a11y.contact_email", "Your email")}
                    </label>
                    <input
                      className="p-text w-full p-[0.95rem] border rounded-md font-base text-black outline-hidden focus:border-focus-ring focus:ring-2 focus:ring-focus-ring transition-shadow border-secondary-dark bg-white/90 placeholder:text-gray"
                      type="email"
                      placeholder={t("contact.placeholder_email", "Your Email")}
                      name="email"
                      value={email}
                      onChange={handleChangeInput}
                      id="footer-contact-email"
                      required
                      aria-required="true"
                      {...getFieldErrorProps("email")}
                      autoComplete="email"
                    />
                  </div>
                </div>
                <div className="app__footer-field w-full max-w-[720px] my-3 rounded-md cursor-pointer  ">
                  <label htmlFor="footer-contact-message" className="sr-only">
                    {t("a11y.contact_message", "Your message")}
                  </label>
                  <textarea
                    className="p-text w-full p-[0.95rem]  border rounded-md font-base text-black h-[170px] outline-hidden focus:border-focus-ring focus:ring-2 focus:ring-focus-ring transition-shadow border-secondary-dark bg-white/90 placeholder:text-gray"
                    placeholder={t(
                      "contact.placeholder_message",
                      "Your Message",
                    )}
                    value={message}
                    name="message"
                    onChange={handleChangeInput}
                    id="footer-contact-message"
                    required
                    aria-required="true"
                    {...getFieldErrorProps("message")}
                  ></textarea>
                </div>
                {/* Not `p-text text-danger` (the original class
                                list): both fail here. `.p-text`'s gray
                                currently wins that cascade tie (see the
                                head-text/p-text migration comment in
                                index.css), and even the intended red only
                                measures ~1.65:1 against this section's own
                                green background - a real failure, and a
                                red/green pairing to boot. Reuses this app's
                                own already-established safe convention for
                                `text-danger` instead (ErrorIndicator.css:
                                large + bold text, which only needs 3:1) on a
                                light chip so the red renders at its intended
                                color with real contrast (~3.8:1 large-bold on
                                white). */}
                {/* Persistent assertive live region (always mounted, empty
                                until an error appears) so every error is
                                announced reliably; `flex` keeps the <p>
                                blockified exactly as it was as a direct flex
                                item, so the visuals are unchanged. */}
                <div className="flex" aria-live="assertive" aria-atomic="true">
                  {error && (
                    <p
                      id={ERROR_MESSAGE_ID}
                      className="inline-block bg-white text-danger font-bold text-lg leading-tight rounded-md px-3 py-2 mt-2 max-w-[720px]"
                    >
                      {error}
                    </p>
                  )}
                </div>
                <span className="sr-only" role="status">
                  {loading ? t("contact.sending", "Sending...") : ""}
                </span>
                {/* Split two-tone button (theme unification, live user
                                feedback): rebuilt to genuinely match Header.jsx's
                                "Let's talk" CTA structure - not just its color
                                tokens - since these are the app's only two real
                                rectangular/text-labeled action buttons (a
                                just-completed button-theme audit confirmed every
                                other clickable control is a selection/toggle/
                                icon-button, a different UI category left alone on
                                purpose). Same division of responsibility as
                                Header's outer `<a>` vs its two inner `<span>`s:
                                this outer `<button>` carries the shared
                                `transition-[transform,box-shadow]
                                duration-base ease-standard hover:shadow-hover
                                active:translate-y-px` shadow/press treatment
                                (no hover lift; plus `aria-disabled`
                                neutralization of both during loading),
                                while the two inner spans carry the static
                                two-tone fill + one-sided corner rounding
                                (`bg-secondary`/`text-text-on-accent` label span,
                                `bg-secondary-dark`/`text-white` icon span) - the
                                exact same `HiArrowRight` icon Header's CTA uses,
                                so the two buttons read as one shared design
                                token rather than a similar-but-different pair.
                                No hover color-swap here (Header's CTA never had
                                one either - a genuine two-segment split already
                                reads as two-tone without needing one). The icon
                                span stays `aria-hidden="true"`, so the button's
                                accessible name still comes from the visible
                                label text inside the first span. */}
                <button
                  type="submit"
                  aria-disabled={loading}
                  className="app__footer-submit-btn btn-roll inline-flex justify-center text-center cursor-pointer font-bold mt-8 transition-[transform,box-shadow] duration-base ease-standard hover:shadow-hover active:translate-y-px aria-disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:hover:shadow-none aria-disabled:active:translate-y-0"
                >
                  <span className="inline-flex items-center justify-center text-base py-[0.9rem] px-7 bg-secondary text-text-on-accent rounded-tl-md rounded-bl-md">
                    <RollText>
                      {loading
                        ? t("contact.sending", "Sending...")
                        : t("contact.submit", "Send Message")}
                    </RollText>
                  </span>
                  <span
                    className="btn-roll__icon inline-flex items-center justify-center text-base py-[0.9rem] px-4 bg-secondary-dark text-white rounded-tr-md rounded-br-md [&>svg]:w-[1em] [&>svg]:h-[1em]"
                    aria-hidden="true"
                  >
                    <HiArrowRight />
                  </span>
                </button>
              </div>
            </form>
          ) : (
            <div>
              {/* Receives focus on success (see the effect above); it is not
                                interactive, so no focus outline. */}
              <h3
                ref={thankYouHeadingRef}
                tabIndex={-1}
                className="head-text !text-2xl max-sm:!text-xl focus:outline-none"
              >
                {t("contact.success", "Thank you for getting in touch!")}
              </h3>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

// 'footer-container' (not the old 'bg-secondary' background-color
// className) - this section's solid green background was removed so the
// Contact section now sits on the same transparent/`bg-primary` background
// every other section (Header/About/Skills/Work/Testimonial) already uses,
// matching the scoped-SCSS-hook-class convention documented in
// HOC/withAppWrap.js's own header comment. See Footer.scss for why this
// hook currently carries no CSS rule of its own.
export default withAppWrap(
  withMotionWrap(Footer, "flex-1 w-full flex-col"),
  "footer",
  "footer-container",
  classNames,
  HEADING_ID,
);
