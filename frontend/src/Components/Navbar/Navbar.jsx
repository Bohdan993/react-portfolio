import React, {useState, useMemo, useRef, useEffect} from 'react';
import { createPortal } from 'react-dom';
import {HiMenuAlt4, HiX} from 'react-icons/hi';
import { motion, AnimatePresence } from 'framer-motion';
import { LanguageSelect } from '../../Components/LanguageSelect';
import './Navbar.scss';
import { images } from '../../Constants';
import { useTranslation } from "react-i18next";



const variants = {
    visible: (custom) => ({
      opacity: 1,
      x: 0,
      transition: { delay: custom * 0.1, duration: 0.75 },

    }),
    exit: (custom) =>({
        opacity: 0,
        x: 100,
        transition: { delay: custom * 0.1, duration: 0.75 }
    })
  }

const MOBILE_MENU_ID = 'mobile-menu-drawer';
const FOCUSABLE_SELECTOR = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';



// Button-theme audit (live user feedback pass, see Footer.jsx's submit-btn
// fix + TestimonialNavButtons.jsx's own note): the hamburger open/close
// buttons below are intentionally NOT given Header.jsx CTA's
// hover-lift+shadow+active-press treatment - they're this app's circular
// icon-button family (shared, consistent fill-color-swap-on-hover
// convention with TestimonialNavButtons.jsx's prev/next controls), not a
// CTA-style action button, and changing this instance alone would break
// that family's consistency rather than serve it.
const Navbar = ({ active }) => {
    const [toggle, setToggle] = useState(false);
    const { t } = useTranslation();
    const menuItems = useMemo(()=> [
        {name: t('home'), id: 'home'},
        {name: t('portfolio'), id: 'work'},
        {name: t('about'), id: 'about'},
        {name: t('skills'), id: 'skills'},
        {name: t('testimonials', 'Testimonials'), id: 'testimonial'},
        {name: t('contacts'), id: 'footer'}
    ], [t]);
    const toggleRef = useRef(null);
    const drawerRef = useRef(null);
    const closeRef = useRef(null);

    // Modal-dialog behavior for the mobile drawer (WCAG 2.1.2 / 2.4.3). The
    // drawer is portaled to <body>, outside the app's #root, so making #root
    // inert (aria-hidden as a fallback for browsers without `inert`) hides
    // the rest of the page from Tab and screen readers. React 17 has no
    // `inert` prop, hence the direct DOM attribute. On every close path
    // (close button, Escape, backdrop, nav link) focus returns to the toggle:
    // it sits in the fixed navbar, so it's always in view and focusing it
    // doesn't fight a nav link's hash scroll to its section.
    useEffect(() => {
        if (!toggle) return undefined;

        const toggleButton = toggleRef.current;
        const appRoot = document.getElementById('root');
        if (appRoot) {
            appRoot.setAttribute('inert', '');
            appRoot.setAttribute('aria-hidden', 'true');
        }
        if (closeRef.current) closeRef.current.focus({ preventScroll: true });

        const handleKeyDown = (event) => {
            if (event.key === 'Escape') {
                // An inner widget already handled this Escape (e.g. the
                // drawer's LanguageSelect closing its open menu): close only
                // that, not the whole drawer.
                if (event.defaultPrevented) return;
                setToggle(false);
                return;
            }
            if (event.key !== 'Tab' || !drawerRef.current) return;

            const focusables = drawerRef.current.querySelectorAll(FOCUSABLE_SELECTOR);
            if (focusables.length === 0) return;
            const first = focusables[0];
            const last = focusables[focusables.length - 1];
            const isInside = drawerRef.current.contains(document.activeElement);

            if (event.shiftKey && (document.activeElement === first || !isInside)) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && (document.activeElement === last || !isInside)) {
                event.preventDefault();
                first.focus();
            }
        };
        document.addEventListener('keydown', handleKeyDown);

        return () => {
            document.removeEventListener('keydown', handleKeyDown);
            if (appRoot) {
                appRoot.removeAttribute('inert');
                appRoot.removeAttribute('aria-hidden');
            }
            if (toggleButton) toggleButton.focus({ preventScroll: true });
        };
    }, [toggle]);

    return (
        <nav
            aria-label={t('a11y.main_navigation', 'Main navigation')}
            className="app__navbar fixed w-full z-[2] flex justify-between items-center h-20 max-lg:h-16 px-4 md:px-5 lg:px-6 bg-surface-glass border border-border-glass backdrop-blur-sm"
        >
            <div
                className="app__navbar-logo flex justify-start items-center"
            >
                <img
                    className="w-[90px] xxxl:w-[180px]"
                    src={images.btLogo}
                    alt={t('a11y.logo_alt', 'Bohdan Trush')}
                ></img>
            </div>
            <ul
                className="app__navbar-links flex-1 flex justify-center items-center list-none max-lg:hidden"
            >
                { menuItems.map(item=>{
                    const isActive = item.id === active;
                    // Underline-slide indicator (stellarnav-style, see PR
                    // description): text color never changes between
                    // resting/hover/active - only a bottom-aligned bar under
                    // the link fades in and grows to full width (::after in
                    // Navbar.scss, keyed off this <li>'s `.active` class and
                    // `:hover`, both already asserted on in Navbar.test.js).
                    // `text-black` here resolves to the exact same
                    // `--black-color` CSS var as the old active state's
                    // `text-text-on-accent` (see tailwind.config.js), so this
                    // is a zero-change color for the active item and the
                    // pre-existing color for inactive/hover.
                    return (
                    <li
                        key={item.id}
                        className={`app__flex p-text mx-4 cursor-pointer${isActive ? ' active' : ''}`}
                    >
                        <a
                            className="app__navbar-link relative inline-block py-2 px-4 no-underline uppercase font-semibold text-black xxxl:py-4 xxxl:px-8"
                            href={`#${item.id}`}
                            aria-current={isActive ? 'location' : undefined}
                        >
                            {item.name}
                        </a>
                    </li>
                )})}
            </ul>
                {/* Language selector, desktop instance. Hidden in the mobile view (same
                lg breakpoint the desktop nav <ul> above already uses); below lg a
                second instance renders inside the slide-out drawer instead (WCAG
                1.4.10 - the switcher must not disappear on small screens). */}
                <div className="max-lg:hidden">
                    <LanguageSelect />
                </div>
            <div
                className="app__navbar-menu relative flex justify-center items-center lg:hidden"
            >
                <button
                    type="button"
                    className="app__navbar-menu-btn_open bg-secondary border-none p-0 [font:inherit] w-10 h-10 rounded-full flex justify-center items-center cursor-pointer"
                    aria-label={t('a11y.open_menu', 'Open menu')}
                    aria-expanded={toggle}
                    aria-controls={MOBILE_MENU_ID}
                    ref={toggleRef}
                    onClick={()=>setToggle(true)}
                >
                    {/* Dark icon on the green fill (text-on-accent, ~4.5:1); white measured ~2.3:1. */}
                    <HiMenuAlt4 className="w-[60%] h-[60%] text-text-on-accent"></HiMenuAlt4>
                </button>
                {createPortal(
                    <AnimatePresence>
                        {toggle && (
                            <React.Fragment key="mobile-menu">
                                {/* Backdrop scrim: darkens/blurs the page behind the drawer
                                while it's open, tapping it closes the menu (common mobile-nav
                                expectation). Reuses this app's existing `bg-black-500`
                                overlay token (see Work.jsx's project-card hover scrim /
                                FlipCards.jsx's gradient overlay - the same token, not a new
                                one) rather than the light `bg-surface-glass` panel token,
                                since that one is for glass-panel surfaces on light
                                backgrounds, not a page-darkening scrim. Sits below the
                                drawer (z-[5]) but above everything else (z-[4]), and fades
                                in/out on the exact same AnimatePresence lifecycle/duration as
                                the drawer itself so both animate in lockstep.
                                Portaled to document.body (along with the drawer below) rather
                                than rendered in place: `<nav>` itself carries
                                `backdrop-blur-sm` (a `backdrop-filter`), and per spec an
                                element with a `filter`/`backdrop-filter` becomes the
                                containing block for its `position: fixed` descendants - so
                                without the portal, this `inset-0` would resolve against
                                `<nav>`'s own (~70px-tall) box instead of the viewport,
                                collapsing the scrim to a thin strip under the nav bar
                                instead of covering the page. Verified live via Playwright
                                (getBoundingClientRect before/after this fix). */}
                                <motion.div
                                    key="mobile-menu-backdrop"
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    transition={{ duration: 0.75, ease: 'easeOut' }}
                                    className="fixed inset-0 z-[4] bg-black-500 backdrop-blur-sm"
                                    onClick={() => setToggle(false)}
                                    aria-hidden="true"
                                />
                                <motion.div
                                    key="mobile-menu-drawer"
                                    id={MOBILE_MENU_ID}
                                    ref={drawerRef}
                                    role="dialog"
                                    aria-modal="true"
                                    aria-label={t('a11y.menu', 'Menu')}
                                    initial={{ x: '100%'}}
                                    animate={{ x: 0}}
                                    exit={{ x: '100%' }}
                                    transition={{duration: 0.75, ease: 'easeOut'}}
                                    className="fixed top-0 bottom-0 right-0 z-[5] p-4 w-4/5 h-screen flex flex-col justify-end items-end shadow-overlay bg-white overflow-hidden"
                                >
                                    {/* Decorative circles: previously the raster bgWhite.png
                                    background image (blue/gray circles, off-palette). Replaced
                                    with the same green gradient stops Circles.jsx's
                                    CIRCLE_TYPE_MAP defines for circle-type-1/2/3 (--accent-700 ->
                                    --accent-600 -> --accent-300 -> --accent-200 -> --accent-100), reusing the same
                                    --accent-* tokens so this drawer matches the rest of the
                                    site's decorative-circle palette instead of inventing a new
                                    one. Plain static divs (not the animated <Circles/>
                                    component) - that component's scroll-linked parallax
                                    measures document position via offsetTop, which isn't
                                    meaningful inside this position:fixed drawer. */}
                                    <div
                                        aria-hidden="true"
                                        className="absolute -top-16 -right-16 w-64 h-64 rounded-full bg-[linear-gradient(to_right_top,var(--accent-700),var(--accent-600),var(--accent-300),var(--accent-200),var(--accent-100))] opacity-[0.27] blur-2xl pointer-events-none"
                                    />
                                    <div
                                        aria-hidden="true"
                                        className="absolute -bottom-24 -left-20 w-72 h-72 rounded-full bg-[linear-gradient(to_right_bottom,var(--accent-700),var(--accent-600),var(--accent-300),var(--accent-200),var(--accent-100))] opacity-[0.18] blur-2xl pointer-events-none"
                                    />
                                    <div
                                        aria-hidden="true"
                                        className="absolute top-1/3 -left-10 w-40 h-40 rounded-full bg-[linear-gradient(to_left,var(--accent-700),var(--accent-600),var(--accent-300),var(--accent-200),var(--accent-100))] opacity-[0.14] blur-xl pointer-events-none"
                                    />
                                    <button
                                        type="button"
                                        className="app__navbar-menu-btn_close bg-transparent border-none p-0 [font:inherit] cursor-pointer"
                                        aria-label={t('a11y.close_menu', 'Close menu')}
                                        ref={closeRef}
                                        onClick={()=>setToggle(false)}
                                    >
                                        {/* secondary-dark on white ~5.4:1 (text-secondary was ~2.3:1). */}
                                        <HiX className="w-8 h-8 text-secondary-dark my-2 mx-4"></HiX>
                                    </button>
                                    <ul
                                        className="app__navbar-links flex flex-col justify-start items-start h-full w-full m-0 p-0 list-none"
                                    >
                                        { menuItems.map((item, index) => (
                                            <motion.li
                                                key={item.id}
                                                custom={index}
                                                initial="exit"
                                                animate="visible"
                                                exit="exit"
                                                variants={variants}
                                                className="m-4"
                                            >
                                                <a
                                                    // NOTE (pixel-parity): the SCSS-era mobile drawer <ul> shared the
                                                    // exact same "app__navbar-links" class as the desktop <ul>, so the
                                                    // desktop `.app__navbar-links li a` rule's inline-block/padding/
                                                    // rounded-full/hover-fill bled through into these drawer links too
                                                    // (nothing in the mobile-specific selector reset those particular
                                                    // properties). That bleed-through is real, currently-rendered
                                                    // behavior - it sets this link's actual height/vertical rhythm in
                                                    // the drawer - so it's reproduced verbatim here (inline-block/py-2
                                                    // px-4/rounded-full/hover:bg-secondary-hover) rather than "cleaned
                                                    // up", to keep this conversion a pure mechanism swap.
                                                    // Hover colors later changed for WCAG AA: secondary-dark on
                                                    // secondary-hover measured ~1.7:1; white on secondary-dark ~5.4:1.
                                                    className="app__navbar-link-mobile inline-block py-2 px-4 rounded-full text-black no-underline text-base uppercase font-semibold transition-[color] duration-base ease-standard hover:bg-secondary-dark hover:text-white"
                                                    href={`#${item.id}`}
                                                    onClick={()=>setToggle(false)}
                                                >
                                                    {item.name}
                                                </a>
                                            </motion.li>
                                        ))}
                                    </ul>
                                    {/* Mobile language selector (the desktop one is hidden below lg).
                                    Sits at the drawer's bottom-left, aligned with the link text, so
                                    its menu opens upward and left-aligned to stay inside this
                                    overflow-hidden drawer. Choosing a language keeps the drawer
                                    open: the drawer re-renders in the new language as visible
                                    confirmation, and focus stays on the trigger. */}
                                    <div className="self-start m-4">
                                        <LanguageSelect menuClassName="left-0 bottom-full mb-2" />
                                    </div>
                                </motion.div>
                            </React.Fragment>
                        )}
                    </AnimatePresence>,
                    document.body,
                    'mobile-menu-portal'
                )}
            </div>
        </nav>
    );
};

export default Navbar;
