import React, {useState, useEffect} from 'react';
import {AiFillEye, AiFillGithub} from 'react-icons/ai';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {withAppWrap, withMotionWrap} from '../../HOC';
import { useTranslation } from "react-i18next";

import { urlFor, client } from '../../Api/sanity';


import './Work.scss';
// Tailwind migration (step 5) - see Work.scss's own header comment for what's
// left in that file and why (the two focus-ring marker classes - filter
// chips + hover-overlay links - and the `.work-container .app__wrapper`
// padding-top override, which targets an element rendered by the shared
// withAppWrap HOC, not by this component; same exception category as
// Header.scss's `#home`/`.home-container` rules). Everything else that used
// to live in Work.scss is now inline Tailwind utility classes below.
//
// This component renders no Material-UI elements (no @material-ui/core
// import here) - the filter "chips" are plain divs with role="button", not
// MUI <Chip>/<Tabs>. The MUI/Tailwind cascade-interaction caution that
// applies elsewhere in this app doesn't apply to this file.


// Filter chip classes: shared layout/typography/transition classes apply to
// every chip regardless of state; state-specific classes (bg/text colors)
// are appended based on whether this chip is the active filter. Kept as a
// small helper (rather than one long ternary inline) since the JSX below is
// already dense.
//
// The original Work.scss also excluded hover styling only for the active
// chip (`:not(.item-active):hover`) and gated everything behind
// `:not([aria-disabled="true"])` - `aria-disabled` is never actually set on
// these chips anywhere in this component (dead/defensive CSS in the source
// file), so that guard is dropped here rather than reproduced with an unused
// Tailwind `aria-disabled:` variant.
const getFilterChipClasses = (isActive) => {
    const shared = 'app__work-filter-item app__flex p-text py-2 px-4 rounded-md font-bold cursor-pointer transition-[background-color,color] duration-base ease-standard m-2 active:bg-secondary-dark active:text-white min-[2000px]:py-4 min-[2000px]:px-8 min-[2000px]:rounded-lg';
    const stateClasses = isActive
        ? 'bg-secondary text-text-on-accent'
        : 'bg-white text-black hover:bg-secondary-hover hover:text-text-on-accent';

    return `${shared} ${stateClasses}`;
};

const classNames = [
    ['circle-2', 'circle-position-3', 'circle-type-1'],
    ['circle-2', 'circle-position-4', 'circle-type-3'],
    ['circle-3', 'circle-position-7', 'circle-type-2'],
    ['circle-3', 'circle-position-8', 'circle-type-4'],
    ['circle-4', 'circle-position-1', 'circle-type-5'],
    ['circle-5', 'circle-position-6', 'circle-type-5'],
]


const Work = () => {

    const { t } = useTranslation();
    const shouldReduceMotion = useReducedMotion();
    const [activeFilter, setActiveFilter] = useState('All');
    const [works, setWorks] = useState([]);
    const [filterWork, setFilterWork] = useState([]);


    const onClickHandler = (category) => {
        setActiveFilter(category);

        if(category === "All") {
            setFilterWork(works);
        } else {
            setFilterWork(works.filter(work=>work.tags.includes(category)));
        }
    }

    useEffect(()=>{
        const query = '*[_type == "works"]';

        client.fetch(query)
            .then((data)=> {
                setWorks(data);
                setFilterWork(data);
            })
    }, []);

    return (
        <>
            <h2
                className="head-text"
            >
                {t('my')} <span>{t('works')}</span>
            </h2>
            <div className="flex flex-row justify-start items-center flex-wrap mt-16 mb-8" role="group" aria-label="Filter works by category">
                {['HTML/CSS', 'Emails', 'React JS', 'Opencart', 'All'].map((cat, i)=>{
                    return (
                        <div key={i}
                            role="button"
                            tabIndex={0}
                            aria-pressed={activeFilter === cat}
                            onClick={()=> onClickHandler(cat)}
                            onKeyDown={(event)=> {
                                if (event.key === 'Enter') {
                                    onClickHandler(cat);
                                } else if (event.key === ' ') {
                                    event.preventDefault();
                                    onClickHandler(cat);
                                }
                            }}
                            className={getFilterChipClasses(activeFilter === cat)}
                        >
                        {cat}
                        </div>
                    )
                })}
            </div>
            <div className="flex flex-wrap justify-center items-center">
                {/* Round 4c: replaced the old setTimeout(500) opacity-swap
                    crossfade (which blanked the whole grid for ~500ms on every
                    filter click) with AnimatePresence-driven per-item
                    enter/exit. Keyed by the Sanity document's stable `_id`
                    (F6 prerequisite fix - array-index keys broke
                    reconciliation, so AnimatePresence couldn't tell which
                    items were actually leaving vs. staying). Duration/ease
                    hardcode --duration-base (0.3s) / --ease-standard
                    (ease-in-out), same values used elsewhere in this
                    codebase (see the hover-reveal transition below) and the
                    same restrained-style budget as withMotionWrap.js.
                    `shouldReduceMotion` is a manual supplement to the
                    app-level MotionConfig reducedMotion="user" (App.jsx):
                    that wrapper only neutralizes transform props (x/y/scale),
                    not opacity, so without this check the fade itself would
                    still animate under prefers-reduced-motion. */}
                <AnimatePresence>
                    {filterWork.map((work)=>{
                        return(
                            <motion.div className='group app__flex flex-col w-[270px] m-8 p-4 rounded-md border border-lightGray bg-white text-black cursor-pointer transition-[box-shadow,transform] duration-base ease-standard hover:shadow-hover hover:translate-y-lift-sm min-[2000px]:w-[470px] min-[2000px]:p-5 min-[2000px]:rounded-lg max-[300px]:w-full max-[300px]:m-4'
                                key={work._id}
                                initial={{ opacity: shouldReduceMotion ? 1 : 0, y: shouldReduceMotion ? 0 : 16 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: shouldReduceMotion ? 1 : 0, y: shouldReduceMotion ? 0 : -16 }}
                                transition={{ duration: shouldReduceMotion ? 0 : 0.3, ease: 'easeInOut' }}
                            >
                                <div className="app__flex w-full h-[230px] relative min-[2000px]:h-[350px]"
                                >
                                    {work.image && <img className="w-full h-full rounded-md object-cover" src={urlFor(work.image).url()} alt={work.name}/>}
                                    <motion.div
                                        whileHover={{opacity: [0, 1]}}
                                        transition={{duration: 0.25, ease: 'easeInOut', staggerChildren: 0.5}}
                                        className="app__flex absolute inset-0 w-full h-full bg-black-500 rounded-md opacity-0 transition-opacity duration-base ease-standard group-focus-within:opacity-100"
                                    >
                                        <a href={work.projectLink} target="_blank" rel="noreferrer" className="app__work-hover-link">
                                            <motion.div
                                                whileInView={{scale: [0, 1]}}
                                                viewport={{ once: true }}
                                                whileHover={{scale: [1, 0.9]}}
                                                transition={{duration: 0.25}}
                                                className="app__flex w-[50px] h-[50px] rounded-full bg-black-500 text-white m-4 font-base font-bold cursor-pointer transition-[background-color] duration-base ease-standard"
                                            >
                                                <AiFillEye className="w-6 h-6 text-white"/>
                                            </motion.div>
                                        </a>
                                        <a href={work.codeLink} target="_blank" rel="noreferrer" className="app__work-hover-link">
                                            <motion.div
                                                whileInView={{scale: [0, 1]}}
                                                viewport={{ once: true }}
                                                whileHover={{scale: [1, 0.9]}}
                                                transition={{duration: 0.25}}
                                                className="app__flex w-[50px] h-[50px] rounded-full bg-black-500 text-white m-4 font-base font-bold cursor-pointer transition-[background-color] duration-base ease-standard"
                                            >
                                                <AiFillGithub className="w-6 h-6 text-white"/>
                                            </motion.div>
                                        </a>
                                    </motion.div>
                                </div>
                                <div className="app__flex p-2 w-full relative flex-col">
                                    <h4 className="bold-text mt-4 leading-body min-[2000px]:mt-12">
                                        {work.title}
                                    </h4>
                                    <p className="p-text" style={{marginTop: 10}}>{work.description}</p>
                                    <div
                                        className='app__flex absolute py-2 px-4 rounded-full bg-white top-[-25px]'
                                    >
                                        <p className="p-text">{work.tags[0]}</p>
                                    </div>
                                </div>
                            </motion.div>
                        )
                    })}
                </AnimatePresence>
            </div>
        </>
    );
};

// 'flex-1 w-full flex-col' replaces Work.scss's `.app__works` (Tailwind
// migration step 5) - same convention as About.jsx/Skills.jsx: withMotionWrap
// concatenates this string with its own hardcoded 'app__flex' onto the same
// motion.div, so the two class-sets combine exactly as `.app__works.app__flex`
// did before.
export default withAppWrap(withMotionWrap(Work, 'flex-1 w-full flex-col'), 'work', 'work-container', classNames);
