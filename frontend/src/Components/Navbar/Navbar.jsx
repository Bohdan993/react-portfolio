import React, {useState, useMemo} from 'react';
import {HiMenuAlt4, HiX} from 'react-icons/hi';
import { motion, AnimatePresence } from 'framer-motion';
import { LanguageSelect } from '../../Components/LanguageSelect';
import './Navbar.scss';
import { images } from '../../Constants';
import bgWhite from '../../Assets/bgWhite.png';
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
        {name: t('about'), id: 'about'}, 
        {name: t('portfolio'), id: 'work'}, 
        {name: t('skills'), id: 'skills'}, 
        {name: t('contacts'), id: 'footer'}
    ], [t]);
    return (
        <nav
            className="app__navbar fixed w-full z-[2] flex justify-between items-center py-4 px-8 bg-surface-glass border border-border-glass backdrop-blur-sm"
        >
            <div
                className="app__navbar-logo flex justify-start items-center"
            >
                <img
                    className="w-[90px] min-[2000px]:w-[180px] min-[2000px]:h-10"
                    src={images.logo}
                    alt="logo"
                ></img>
            </div>
            <ul
                className="app__navbar-links flex-1 flex justify-center items-center list-none max-[900px]:hidden"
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
                            className="app__navbar-link relative inline-block py-2 px-4 no-underline uppercase font-semibold text-black min-[2000px]:py-4 min-[2000px]:px-8"
                            href={`#${item.id}`}
                            aria-current={isActive ? 'page' : undefined}
                        >
                            {item.name}
                        </a>
                    </li>
                )})}
            </ul>
                <LanguageSelect />
            <div
                className="app__navbar-menu relative flex justify-center items-center min-[900px]:hidden"
            >
                <button
                    type="button"
                    className="app__navbar-menu-btn_open bg-secondary border-none p-0 [font:inherit] w-[35px] h-[35px] rounded-full flex justify-center items-center cursor-pointer"
                    aria-label="Open menu"
                    onClick={()=>setToggle(true)}
                >
                    <HiMenuAlt4 className="w-[70%] h-[70%] text-white"></HiMenuAlt4>
                </button>
                <AnimatePresence>
                    {
                        toggle && (
                            <motion.div
                                initial={{ x: '100%'}}
                                animate={{ x: 0}}
                                exit={{ x: '100%' }}
                                transition={{duration: 0.75, ease: 'easeOut'}}
                                className="fixed top-0 bottom-0 right-0 z-[5] p-4 w-4/5 h-screen flex flex-col justify-end items-end shadow-overlay bg-white bg-cover bg-repeat"
                                style={{ backgroundImage: `url(${bgWhite})` }}
                            >
                                <button
                                    type="button"
                                    className="app__navbar-menu-btn_close bg-transparent border-none p-0 [font:inherit] cursor-pointer"
                                    aria-label="Close menu"
                                    onClick={()=>setToggle(false)}
                                >
                                    <HiX className="w-8 h-8 text-secondary my-2 mx-4"></HiX>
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
                                                className="app__navbar-link-mobile inline-block py-2 px-4 rounded-full text-black no-underline text-base uppercase font-semibold transition-[color] duration-base ease-standard hover:bg-secondary-hover hover:text-secondary-dark"
                                                href={`#${item.id}`}
                                                onClick={()=>setToggle(false)}
                                            >
                                                {item.name}
                                            </a>
                                        </motion.li>
                                    ))}
                                </ul>
                            </motion.div>
                        )
                    }
                </AnimatePresence>
            </div>
        </nav>
    );
};

export default Navbar;