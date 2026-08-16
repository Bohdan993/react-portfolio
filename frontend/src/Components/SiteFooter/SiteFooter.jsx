import React from 'react';
import { useTranslation } from 'react-i18next';
import { FaGithub, FaLinkedin } from 'react-icons/fa';

import './SiteFooter.scss';

// The REAL site footer bar (not to be confused with Container/Footer, which
// despite its name is the Contact section - see that folder's own comments).
// Deliberately NOT rendered through HOC/withAppWrap - that HOC is for the
// numbered scroll-spy sections (Circles background + nav anchor id), and this
// is a plain full-bleed bar that sits outside SECTION_IDS/the
// IntersectionObserver in App.jsx entirely. Only the real, verified social
// links (see Components/SocialMedia/SocialMedia.jsx) are reused here, kept in
// perfect sync with that file's exact href/icon pairing to avoid a
// copy-paste typo introducing a broken/wrong link.
const SiteFooter = () => {
    const { t } = useTranslation();
    const year = new Date().getFullYear();

    return (
        <footer className="w-full bg-black">
            <div className="max-w-[1440px] mx-auto flex flex-col items-center gap-4 px-4 py-6 text-center md:px-5 lg:px-6 sm:flex-row sm:justify-between sm:text-left">
                {/* Deliberately NOT the shared `.p-text` class here: that
                    class's plain (unlayered) CSS `color: var(--gray-color)`
                    wins the cascade tie over a combined Tailwind `text-white`
                    utility (see index.css's own comment on this exact
                    quirk, and Footer.jsx's inputs for a live example of the
                    same tie). Gray-on-dark-bar would fail the WCAG AA 4.5:1
                    contrast floor, so this line uses plain Tailwind text
                    utilities instead, with no conflicting color class to
                    lose to. */}
                <p className="m-0 text-base leading-body text-white">
                    {t('footer_copyright', { year, name: t('bohdan') })}
                </p>
                <div className="flex flex-row items-center gap-2">
                    <a
                        className="app__site-footer-link flex items-center justify-center w-10 h-10 rounded-full text-white transition-[background-color,color] duration-base ease-standard hover:bg-white/10 hover:text-secondary-dark"
                        href="https://github.com/bohdan993"
                        target="_blank"
                        rel="noreferrer"
                        aria-label="GitHub"
                    >
                        <FaGithub className="w-6 h-6" />
                    </a>
                    <a
                        className="app__site-footer-link flex items-center justify-center w-10 h-10 rounded-full text-white transition-[background-color,color] duration-base ease-standard hover:bg-white/10 hover:text-secondary-dark"
                        href="https://www.linkedin.com/in/bohdan-trush-2a677620a/"
                        target="_blank"
                        rel="noreferrer"
                        aria-label="LinkedIn"
                    >
                        <FaLinkedin className="w-6 h-6" />
                    </a>
                </div>
            </div>
        </footer>
    );
};

export default SiteFooter;
