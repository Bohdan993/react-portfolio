import React, {useState} from 'react';

import {images} from '../../Constants';
import {withAppWrap, withMotionWrap} from '../../HOC';

import './Footer.scss';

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
                            <div className="flex flex-row gap-4 w-full max-w-[720px] my-3 max-[450px]:flex-col">
                                <div className="app__flex flex-1 rounded-md cursor-pointer bg-primary transition-shadow duration-base ease-standard hover:shadow-hover">
                                    <input className="app__footer-input p-text w-full p-[0.95rem] border-none rounded-md bg-primary font-base text-black" type="text" placeholder="Your Name" name="name" value={name} onChange={handleChangeInput}/>
                                </div>
                                <div className="app__flex flex-1 rounded-md cursor-pointer bg-primary transition-shadow duration-base ease-standard hover:shadow-hover">
                                    <input className="app__footer-input p-text w-full p-[0.95rem] border-none rounded-md bg-primary font-base text-black" type="email" placeholder="Your Email" name="email" value={email} onChange={handleChangeInput}/>
                                </div>
                            </div>
                            <div className="w-full max-w-[720px] my-3 rounded-md cursor-pointer bg-primary transition-shadow duration-base ease-standard hover:shadow-hover">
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
                            <button
                                type="button"
                                aria-disabled={loading}
                                className="app__footer-submit-btn font-base text-base leading-body font-semibold text-white bg-secondary-dark border-none rounded-md py-4 px-8 mt-8 cursor-pointer transition-[background-color,color] duration-base ease-standard hover:bg-secondary hover:text-text-on-accent aria-disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:hover:bg-secondary-dark aria-disabled:hover:text-white"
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
export default withAppWrap(withMotionWrap(Footer, 'flex-1 w-full flex-col'), 'footer', 'footer-container');
