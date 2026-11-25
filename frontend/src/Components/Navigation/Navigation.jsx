import React from 'react';
import { useTranslation } from 'react-i18next';
import './Navigation.scss';

// Must match App.jsx's actual render order (Header -> Work -> Numbers -> About -> Skills
// -> Testimonial -> Footer) and its SECTION_IDS constant, so scrolling down
// lights dots in a strictly increasing sequence (Round 4b fix - this list
// previously read 'home, about, work, ...', out of step with the real DOM
// order, causing the active dot to jump backward mid-scroll).
const SECTION_IDS = ['home', 'work', 'numbers', 'about', 'skills', 'testimonial', 'footer'];

// Readable section names for the dots' accessible names (WCAG 2.4.4/4.1.2),
// reusing the Navbar's own translated labels for the same section ids;
// 'testimonial' has no Navbar entry, so it gets its own a11y key.
const getSectionName = (t, id) => ({
    home: t('home'),
    work: t('portfolio'),
    numbers: t('numbers.eyebrow', 'In numbers'),
    about: t('about'),
    skills: t('skills'),
    testimonial: t('a11y.section_testimonials', 'Testimonials'),
    footer: t('contacts'),
}[id]);

// Tailwind migration (final step - App.scss) - was the shared
// `.app__navigation`/`.app__navigation-dot`/`.app__navigation-dot--active`
// App.scss classes (single consumer: this file). Layout/color/hover/
// active-state/responsive-hide is now inline Tailwind; `app__navigation-dot`
// is kept as a bare marker class (Navigation.scss) only for the shared
// _focus.scss mixin's exact 3-rule focus-ring sequence, same convention as
// every other focusable-control residual in this app (Header.scss's
// `.button--split`, etc.).
const BASE_DOT_CLASSES = 'app__navigation-dot w-[10px] h-[10px] rounded-full bg-black m-2 transition-[background-color,transform,box-shadow] duration-fast ease-standard hover:bg-secondary xxxl:w-5 xxxl:h-5';
// Active-section indicator (Round 4b fix, F1 - see the original App.scss
// comment history for the full contrast rationale: --secondary-color-dark
// fill + a --black-color box-shadow ring + a 1.3x scale, so the active dot
// stays visually distinct even against the Footer's own green section
// background). `hover:bg-secondary-dark` here (after the base classes'
// `hover:bg-secondary`) keeps the persistent active fill on hover instead of
// flashing to the resting hover green.
const ACTIVE_DOT_CLASSES = 'bg-secondary-dark shadow-[0_0_0_2px_var(--black-color)] scale-[1.3] hover:bg-secondary-dark';

const Navigation = ({active}) => {
    const { t } = useTranslation();
    return (
        <nav aria-label={t('a11y.section_navigation', 'Section navigation')} className="app__navigation flex flex-col justify-center items-center fixed right-0 top-1/2 -translate-y-1/2 z-10 p-4 max-lg:hidden">
                {SECTION_IDS.map((item, i)=>{
                    const isActive = active === item;
                    return (
                        <a
                            href={`#${item}`}
                            key={item + i}
                            className={`${BASE_DOT_CLASSES}${isActive ? ` ${ACTIVE_DOT_CLASSES}` : ''}`}
                            aria-label={t('a11y.go_to_section', 'Go to {{section}} section', { section: getSectionName(t, item) })}
                            aria-current={isActive ? 'location' : undefined}
                        >
                        </a>
                    );
                })}
        </nav>
    );
};

export default Navigation;
