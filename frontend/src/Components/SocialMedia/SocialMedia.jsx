import React from 'react';
import {FaGithub, FaLinkedin} from 'react-icons/fa';
import './SocialMedia.scss';

// Only real, verified profile URLs are linked here. A third (Upwork) icon
// was considered per the design brief, but no verified Upwork profile URL
// was supplied, so it is intentionally omitted rather than guessed.
//
// Tailwind migration (final step - App.scss) - was the shared `.app__social`/
// `.app__social-btn` App.scss classes (single consumer: this file). Layout/
// color/hover/responsive-hide is now inline Tailwind; `app__social-btn` is
// kept as a bare marker class (SocialMedia.scss) only for the shared
// _focus.scss mixin's exact 3-rule focus-ring sequence, same convention as
// every other focusable-control residual in this app (Header.scss's
// `.button--split`, etc.). Each icon's own `group` class lets the icon glyph
// react to its parent's hover state (was App.scss's `div:hover svg { color:
// white }` descendant rule).
const SocialMedia = () => {
    return (
        <div className="app__social flex flex-col justify-end items-center fixed left-0 bottom-8 z-10 p-4 max-[900px]:hidden">
            <div className="group w-10 h-10 rounded-full bg-white border border-lightGray my-1 flex justify-center items-center transition-[background-color,border-color] duration-base ease-standard hover:bg-secondary-dark hover:border-secondary-dark min-[2000px]:w-[70px] min-[2000px]:h-[70px] min-[2000px]:my-2">
                <a
                    className="app__social-btn flex items-center justify-center w-full h-full bg-transparent border-none cursor-pointer"
                    href="https://github.com/bohdan993"
                    target="_blank"
                    rel="noreferrer"
                    aria-label="GitHub"
                >
                    <FaGithub className="w-6 h-6 text-gray group-hover:text-white min-[2000px]:w-8 min-[2000px]:h-8"></FaGithub>
                </a>
            </div>
            <div className="group w-10 h-10 rounded-full bg-white border border-lightGray my-1 flex justify-center items-center transition-[background-color,border-color] duration-base ease-standard hover:bg-secondary-dark hover:border-secondary-dark min-[2000px]:w-[70px] min-[2000px]:h-[70px] min-[2000px]:my-2">
                <a
                    className="app__social-btn flex items-center justify-center w-full h-full bg-transparent border-none cursor-pointer"
                    href="https://www.linkedin.com/in/bohdan-trush-2a677620a/"
                    target="_blank"
                    rel="noreferrer"
                    aria-label="LinkedIn"
                >
                    <FaLinkedin className="w-6 h-6 text-gray group-hover:text-white min-[2000px]:w-8 min-[2000px]:h-8"></FaLinkedin>
                </a>
            </div>
        </div>
    );
};

export default SocialMedia;
