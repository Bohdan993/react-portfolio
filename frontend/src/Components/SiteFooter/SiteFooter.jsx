import React from 'react';
import { useTranslation } from 'react-i18next';
import { FaGithub, FaLinkedin } from 'react-icons/fa';

import { RoundIconButton } from '../RoundIconButton';
import './SiteFooter.scss';

// The REAL site footer bar (not to be confused with Container/Footer, which
// despite its name is the Contact section - see that folder's own comments).
// Deliberately NOT rendered through HOC/withAppWrap - that HOC is for the
// numbered scroll-spy sections (Circles background + nav anchor id), and this
// is a plain full-bleed bar that sits outside SECTION_IDS/the
// IntersectionObserver in App.jsx entirely. The GitHub/LinkedIn links here
// are now this app's only social-links rail (the old always-mounted,
// desktop-only floating Components/SocialMedia rail was removed as
// redundant once this footer shipped - same href/icon pairing carried over
// verbatim).
//
// Background: `bg-secondary-dark` (this project's darkest green token, see
// index.css) instead of a plain black bar - matches the site's green brand
// accent instead of an unrelated neutral. Not `bg-secondary` (the site's
// main, lighter accent) or `bg-black` - `secondary-dark` is the token this
// codebase already treats as the "rich/dark" step of the green family for
// large surfaces under white text (Header CTA's right segment, FlipCards
// back-face), and white text/icons against it measure ~5.18:1 (rgb(0,127,37)
// - see index.css's own verified rgb value for this token), clearing the
// 4.5:1 text floor with margin. (Container/Footer's contact section, directly
// above this bar, is transparent/`bg-primary` now, not green - so there's no
// adjacent-green-tones concern here, just "is this dark enough and legible
// enough to read as a real footer bar", which it is.)
const SiteFooter = () => {
    const { t } = useTranslation();
    const year = new Date().getFullYear();

    return (
        <footer className="w-full bg-secondary-dark">
            <div className="max-w-[1440px] mx-auto flex flex-col items-center gap-4 px-4 py-6 text-center md:px-5 lg:px-6 sm:flex-row sm:justify-between sm:text-left">
                {/* Deliberately NOT the shared `.p-text` class here: that
                    class's plain (unlayered) CSS `color: var(--gray-color)`
                    wins the cascade tie over a combined Tailwind `text-white`
                    utility (see index.css's own comment on this exact
                    quirk, and Footer.jsx's inputs for a live example of the
                    same tie). Gray-on-dark-bar would fail the WCAG AA 4.5:1
                    contrast floor, so this line uses plain Tailwind text
                    utilities instead, with no conflicting color class to
                    lose to. Still passes at ~5.18:1 against the
                    `bg-secondary-dark` background above. */}
                <p className="m-0 text-base leading-body text-white">
                    {t('footer_copyright', { year, name: t('bohdan') })}
                </p>
                <div className="flex flex-row items-center gap-2">
                    {/* Hover treatment re-verified against the new green
                        background, and rebuilt on a real utility instead of
                        the old broken one. Two separate problems found here:
                        (1) the old `hover:text-secondary-dark` swapped the
                        icon to this exact same green the bar's own
                        background now is - composited under the old
                        `hover:bg-white/10` overlay that would measure only
                        ~1.2:1 (icon barely distinguishable from its own
                        slightly-lightened background), a real failure even
                        at the 3:1 floor WCAG 1.4.11 sets for graphical UI
                        objects like these icons; (2) independent of this
                        page's colors, `bg-white/10` never actually renders
                        in this codebase at all - Tailwind's opacity-modifier
                        syntax (`color/alpha`) needs a color defined via the
                        `rgb(var(...) / <alpha-value>)` pattern to compute an
                        alpha variant, but every color here (index.css) is a
                        plain `var(--token)` holding a full `oklch(...)`
                        function value, which Tailwind can't decompose - so
                        it silently emits no utility at all (confirmed: no
                        `color-mix`/rgba output for this class in the
                        compiled CSS, and a live hover computed
                        background-color of fully transparent). That's a
                        pre-existing, codebase-wide limitation out of scope
                        to fix everywhere here, but it does mean this hover
                        treatment was never providing the background
                        highlight it looked like it was - not "already
                        working" to preserve as-is. Replaced with a real,
                        working utility pair instead: `hover:bg-secondary-light
                        hover:text-secondary-dark`, the same
                        already-verified-safe token pairing this codebase
                        uses elsewhere (Work.jsx's skill tags, measured
                        4.549:1 in index.css's own comment - well past the
                        3:1 icon floor and the 4.5:1 text floor both).
                        UPDATE: the icons now use the shared RoundIconButton look
                        (white disc, green icon, accent-fill hover), so the
                        colors reasoned about above no longer apply here. */}
                    <RoundIconButton
                        as="a"
                        className="app__site-footer-link"
                        href="https://github.com/bohdan993"
                        target="_blank"
                        rel="noreferrer"
                        label={t('a11y.opens_new_tab', '{{label}} (opens in a new tab)', { label: 'GitHub' })}
                    >
                        <FaGithub aria-hidden="true" />
                    </RoundIconButton>
                    <RoundIconButton
                        as="a"
                        className="app__site-footer-link"
                        href="https://www.linkedin.com/in/bohdan-trush-2a677620a/"
                        target="_blank"
                        rel="noreferrer"
                        label={t('a11y.opens_new_tab', '{{label}} (opens in a new tab)', { label: 'LinkedIn' })}
                    >
                        <FaLinkedin aria-hidden="true" />
                    </RoundIconButton>
                </div>
            </div>
        </footer>
    );
};

export default SiteFooter;
