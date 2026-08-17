import React, {useState} from 'react';

import {images} from '../../Constants';
import {withAppWrap, withMotionWrap} from '../../HOC';

import './Footer.scss';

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
const classNames = [
    ['circle-3', 'circle-position-1', 'circle-type-5'],
    ['circle-1', 'circle-position-10', 'circle-type-2'],
    ['circle-2', 'circle-position-3', 'circle-type-1'],
    ['circle-4', 'circle-position-6', 'circle-type-3'],
    ['circle-3', 'circle-position-8', 'circle-type-4'],
    ['circle-5', 'circle-position-9', 'circle-type-5'],
];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const Footer = () => {
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        message: ''
    });
    const [isFormSubmitted, setIsFormSubmitted] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const { email, name, message} = formData;
    const handleChangeInput = (e) => {
        const {name, value} = e.target;

        setFormData({...formData, [name]: value})
    }

    const validateForm = () => {
        if (!name.trim() || !email.trim() || !message.trim()) {
            return 'Please fill in your name, email, and message.';
        }

        if (!EMAIL_REGEX.test(email.trim())) {
            return 'Please provide a valid email address.';
        }

        return '';
    }

    const handleSubmit = (e) => {
        if (loading) {
            return;
        }

        const validationError = validateForm();

        if (validationError) {
            setError(validationError);
            return;
        }

        setError('');
        setLoading(true);

        fetch('/api/contact', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({name, email, message})
        })
        .then(async (response) => {
            const data = await response.json().catch(() => ({}));

            if (!response.ok || !data.success) {
                throw new Error(data.error || 'Something went wrong. Please try again later.');
            }

            setLoading(false);
            setIsFormSubmitted(true);
        })
        .catch((submitError) => {
            setLoading(false);
            setError(submitError.message || 'Something went wrong. Please try again later.');
        })
    }

    return (
        <>
            {/* Round (dizme.vercel.app/#contact adaptation): centered
                eyebrow + heading + subtext header, then a two-column
                info-list/form layout below - replaces the old evenly-wrapped
                icon-tile row + centered form. The reference's decorative
                hand-drawn circle/brush-stroke doodles are intentionally NOT
                reproduced here - this section already renders the shared
                Circles background via withAppWrap (see the bottom of this
                file), so no bespoke SVGs are added.

                The reference's right-column form is a 2x2 grid (Name+Email,
                Phone+Subject) above a full-width message textarea - this
                site's real contact form only ever had Name/Email/Message
                (no Phone/Subject field, and no backend handling for either),
                so the grid *technique* is kept (Name+Email share one row)
                without inventing fake fields with nowhere to go - same
                "adapt the layout technique to the real field set, don't
                literally port placeholder fields" call TestimonialCarousel.jsx
                and FlipCards.jsx document at their own header comments for
                their own reference integrations.

                Contrast note (re-verified after this section's background
                went from the solid accent green `bg-secondary` to
                transparent/`bg-primary` - see the withAppWrap call at the
                bottom of this file): the `.p-text` class's `--gray-color`
                is still not used directly on the page background here (it's
                only used inside the light `bg-primary` form-field chips
                below, where it's always been fine), but the reasoning for
                the eyebrow/heading/subtext colors changed. This section's
                background is now the same light `bg-primary` every other
                section (About/Skills/Testimonial/Work) already renders its
                `text-black` heading text and green `.head-text span` accent
                on, so this file now uses that same established
                default-on-primary-background pairing instead of the
                green-background-specific overrides it used to need:
                - The eyebrow and subtext use plain `text-black` (not the
                  `--text-on-accent` token) - both tokens resolve to the
                  exact same color today, but `--text-on-accent` specifically
                  means "safe text color for content sitting on the accent
                  green" (see its own definition comment in index.css), which
                  no longer describes this section's background.
                - The heading's accent span dropped the `variant-2` class
                  (which forced it to `--text-on-accent`/black, to avoid a
                  green-on-green disappearing act against the old green
                  background) and now renders as a plain `.head-text span`,
                  picking up the default green (`--secondary-color-dark`) -
                  the same accent-on-primary-background pairing every other
                  section's heading already uses. */}
            <div className="text-center max-w-2xl mx-auto mb-12">
                <p className="text-sm font-bold uppercase tracking-title text-black mb-3">
                    Contact Me
                </p>
                <h2 className="head-text">
                    I Want To Hear <span>From You</span>
                </h2>
                <p className="text-base leading-body text-black mt-4">
                    Have a project in mind or just want to say hello? Send a message below and I'll get back to you as soon as I can.
                </p>
            </div>

            <div className="flex flex-row items-start justify-between gap-10 w-full max-[1200px]:flex-col">
                {/* LEFT: contact-info list. Each row is a single real <a>
                    (mailto:/tel:) rather than a plain-text label sitting next
                    to a separate link - the label + value both describe the
                    same action, so folding them into one focusable element
                    gives a single, larger (>=40px tall) hit area instead of
                    two small independent targets. Kept on the same
                    `bg-surface-secondary` card treatment the original tiles
                    used (proven-safe contrast for the black label/value text,
                    see the comment above) - only the arrangement (stacked
                    list instead of a wrapped row) and the circular icon badge
                    are new. Badge tint differs per row using two more of this
                    project's own existing tokens (`secondary-light`/`white`)
                    rather than invented pastel colors.

                    Re-verified against this section's new transparent/
                    `bg-primary` background: `--surface-secondary`
                    (oklch(0.951 0.025 236.824)) is already this project's
                    established "sit apart from the page background" token
                    against `--primary-color` (oklch(0.975 0.013 244.251)) -
                    see index.css's own definition comment, and Skills.jsx's
                    icon-trigger circles, which already render this exact
                    `bg-surface-secondary` on `bg-primary` today. Paired with
                    `border border-lightGray` (already present), these cards
                    still read as distinct tiles rather than blending into
                    the page background. */}
                <div className="flex flex-col gap-4 w-full max-w-[360px] max-[1200px]:max-w-full">
                    <a
                        href="mailto:bohdan1trush@gmail.com"
                        className="app__footer-link flex flex-row items-center gap-4 p-4 rounded-md no-underline cursor-pointer bg-surface-secondary border border-lightGray transition-[box-shadow,transform] duration-base ease-standard hover:shadow-hover hover:translate-y-lift-sm"
                    >
                        <span className="flex-shrink-0 w-14 h-14 rounded-full bg-secondary-light flex justify-center items-center" aria-hidden="true">
                            <img className="w-7 h-7" src={images.email} alt=""/>
                        </span>
                        <span className="flex flex-col items-start">
                            <span className="text-sm font-bold text-black">Email</span>
                            <span className="text-base font-semibold text-black">bohdan1trush@gmail.com</span>
                        </span>
                    </a>
                    <a
                        href="tel:+380974140212"
                        className="app__footer-link flex flex-row items-center gap-4 p-4 rounded-md no-underline cursor-pointer bg-surface-secondary border border-lightGray transition-[box-shadow,transform] duration-base ease-standard hover:shadow-hover hover:translate-y-lift-sm"
                    >
                        <span className="flex-shrink-0 w-14 h-14 rounded-full bg-white flex justify-center items-center" aria-hidden="true">
                            <img className="w-7 h-7" src={images.mobile} alt=""/>
                        </span>
                        <span className="flex flex-col items-start">
                            <span className="text-sm font-bold text-black">Phone</span>
                            <span className="text-base font-semibold text-black">+38 (097) 414-02-12</span>
                        </span>
                    </a>
                </div>

                {/* RIGHT: the real contact form. */}
                <div className="flex-1 w-full">
                    {!isFormSubmitted ? (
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
                                (`border-lightGray`, the exact class the email/phone
                                info-cards above already use) rather than inventing a new
                                gray.
                                Kept `bg-primary` (NOT switched to the info-cards'
                                `bg-surface-secondary`) deliberately, checked both live:
                                `bg-surface-secondary` made a field read as "one more info
                                tile" (same tint, same border - a fillable box should look
                                like a distinct kind of control, not a clone of the static
                                info-cards beside it). Kept as-is it also renders a MORE
                                visible border than the info-cards get: `border-lightGray`
                                (oklch L 0.928) against `bg-primary` (L 0.975) is a bigger
                                lightness step than the same border against
                                `bg-surface-secondary` (L 0.951), so the field reads as a
                                real bordered box at rest without copying the info-card
                                treatment wholesale.
                                Focus is intentionally left to the existing
                                `.app__footer-input`/`_focus.scss` outline+halo ring (see
                                Footer.scss) rather than also recoloring this wrapper's
                                border - that ring already renders a full accent-colored
                                outline around the input on `:focus-visible`, unambiguous
                                on its own; adding a second, competing border-color change
                                here would be redundant, not clearer. */}
                            <div className="flex flex-row gap-4 w-full max-w-[720px] my-3 max-[450px]:flex-col">
                                <div className="app__flex flex-1 rounded-md cursor-pointer bg-primary border border-lightGray transition-shadow duration-base ease-standard hover:shadow-hover">
                                    <input className="app__footer-input p-text w-full p-[0.95rem] border-none rounded-md bg-primary font-base text-black" type="text" placeholder="Your Name" name="name" value={name} onChange={handleChangeInput}/>
                                </div>
                                <div className="app__flex flex-1 rounded-md cursor-pointer bg-primary border border-lightGray transition-shadow duration-base ease-standard hover:shadow-hover">
                                    <input className="app__footer-input p-text w-full p-[0.95rem] border-none rounded-md bg-primary font-base text-black" type="email" placeholder="Your Email" name="email" value={email} onChange={handleChangeInput}/>
                                </div>
                            </div>
                            <div className="w-full max-w-[720px] my-3 rounded-md cursor-pointer bg-primary border border-lightGray transition-shadow duration-base ease-standard hover:shadow-hover">
                                <textarea
                                    className="app__footer-input p-text w-full p-[0.95rem] border-none rounded-md bg-primary font-base text-black h-[170px]"
                                    placeholder="Your Message"
                                    value={message}
                                    name="message"
                                    onChange={handleChangeInput}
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
                            {error && (
                                <p className="inline-block bg-white text-danger font-bold text-lg leading-tight rounded-md px-3 py-2 mt-2 max-w-[720px]">{error}</p>
                            )}
                            {/* Submit CTA recolored to this app's established
                                accent-button convention instead of the old
                                neutral bg-primary/text-gray treatment - the
                                exact same two-tone pairing Header.jsx's
                                `button--split` CTA already uses
                                (`bg-secondary-dark`+`text-white` at rest,
                                `bg-secondary`+`text-text-on-accent` on
                                hover), both verified-safe pairings per
                                index.css's `--secondary-color-dark`/
                                `--text-on-accent` comments. NOT the old
                                `p-text` class (would silently force gray
                                text back via the cascade-tie the
                                head-text/p-text migration comment above
                                documents).

                                Re-verified after this section's background
                                went transparent: the original reason to avoid
                                a plain `bg-secondary` button here (this
                                section's own matching green background - the
                                button would disappear into it) no longer
                                applies, since the background is `bg-primary`
                                now. Kept `bg-secondary-dark`+`text-white`
                                anyway rather than switching to plain
                                `bg-secondary` - this is still the correct
                                call on its own merits: it's the exact same
                                pairing already used elsewhere in the app for
                                a "primary/high-emphasis" accent button
                                (Header CTA's own right/trailing segment,
                                FlipCards' back-face), while plain
                                `bg-secondary` is this app's "secondary/
                                lower-emphasis" accent surface (Header CTA's
                                left segment, Work.jsx's active filter chip) -
                                a form submit action reads as the
                                higher-emphasis case. */}
                            {/* Hover-lift + shadow + active-press (button audit fix):
                                this was the one CONFIRMED-missing case in the audit - every
                                other property (background/text-color transition on hover)
                                was already themed, but there was no shadow, no lift, and no
                                pressed-down feedback at all, unlike this app's established
                                action-button reference (Header.jsx's "Let's talk" CTA:
                                `hover:shadow-hover hover:translate-y-lift-sm
                                active:translate-y-px` on a `transition-[transform,box-shadow]`
                                base). A true action-button-to-action-button comparison (this
                                submit button vs. that CTA - both single, real "do a thing"
                                controls) with no distinguishing UI role, so it gets the exact
                                same treatment: `box-shadow`/`transform` added to the
                                transitioned-properties list alongside the pre-existing
                                `background-color`/`color`, plus the same
                                `hover:shadow-hover hover:translate-y-lift-sm
                                active:translate-y-px` utilities Header's CTA uses. The
                                `aria-disabled:hover:shadow-none aria-disabled:hover:translate-y-0
                                aria-disabled:active:translate-y-0` additions extend this file's
                                own pre-existing "neutralize hover/active during the loading
                                state" pattern (previously only reasserting
                                bg-secondary-dark/text-white) to the two new properties, so a
                                disabled/loading button doesn't lift or shadow either. */}
                            <button
                                type="button"
                                aria-disabled={loading}
                                className="app__footer-submit-btn font-base text-base leading-body font-semibold text-white bg-secondary-dark border-none rounded-md py-4 px-8 mt-8 cursor-pointer transition-[background-color,color,transform,box-shadow] duration-base ease-standard hover:bg-secondary hover:text-text-on-accent hover:shadow-hover hover:translate-y-lift-sm active:translate-y-px aria-disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:hover:bg-secondary-dark aria-disabled:hover:text-white aria-disabled:hover:shadow-none aria-disabled:hover:translate-y-0 aria-disabled:active:translate-y-0"
                                onClick={handleSubmit}
                            >
                                {loading ? 'Sending...' : 'Send Message'}
                            </button>
                        </div>
                    ) : (
                        <div>
                            <h3 className="head-text">
                                Thank you for getting in touch!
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
export default withAppWrap(withMotionWrap(Footer, 'flex-1 w-full flex-col'), 'footer', 'footer-container', classNames);
