import React, {useState, useEffect} from 'react';
import {AiFillEye, AiFillGithub} from 'react-icons/ai';
import { motion, useReducedMotion } from 'framer-motion';
import {withAppWrap, withMotionWrap} from '../../HOC';
import { useTranslation } from "react-i18next";

import { urlFor, client } from '../../Api/sanity';
import { Masonry } from '../../Components/Masonry';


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
            <div className="flex flex-row justify-start items-center flex-wrap w-full mt-16 mb-8" role="group" aria-label="Filter works by category">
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
            {/* Masonry (Round 5): CSS-columns layout (Components/Masonry) replaces
                the previous `flex flex-wrap justify-center items-center`
                container. Round 4c's per-item AnimatePresence enter/exit
                (replacing the old setTimeout(500) opacity-swap crossfade
                that blanked the whole grid for ~500ms on every filter click)
                is unchanged in behavior - it now lives inside Masonry.jsx
                itself rather than here, which is a component-boundary
                necessity, not a behavior change: see Masonry.jsx's own
                header comment for exactly why AnimatePresence has to wrap
                its own per-child map rather than being wrapped around this
                array from the outside. Everything below (each card's own
                content, motion props, the `_id`-stable key from the F6 fix,
                the hover-reveal overlay, the urlFor null-guard) is untouched. */}
            <Masonry>
                {filterWork.map((work)=>{
                    return(
                        // Card shell restyled (Round 6 - reference-card visual pass) to match
                        // an externally-supplied reference card's look (rounded-xl,
                        // border-0/overflow-hidden, a constant soft shadow + hover lift,
                        // bottom-row tag pill) while keeping this app's own tokens/colors
                        // (shadow-overlay in place of the reference's raw `shadow-2xl/10` -
                        // this Tailwind version is 3.4.19, which doesn't support opacity
                        // modifiers on non-color shadow utilities; secondary-dark/
                        // secondary-light green accents in place of the reference's
                        // blue/rainbow-tag treatment, to stay on this site's established
                        // single-accent-color system) and this component's own mechanisms
                        // untouched (motion props, urlFor null-guard, hover-reveal overlay).
                        // The fixed `w-[270px]`/`m-8` sizing is dropped: Masonry's own
                        // column-gap (`gap-4`) and per-item wrapper (`break-inside-avoid
                        // mb-4`) already provide the gutter/spacing a masonry layout needs,
                        // so the card itself now sizes to `w-full` of its column - keeping
                        // the old `m-8` alongside `w-full` would have pushed the card wider
                        // than its column (100% + horizontal margins), reintroducing the
                        // overflow class of bug Masonry.jsx's own `w-full max-w-full` fix
                        // just closed one layer up.
                        <motion.div className='group rounded-xl border-0 overflow-hidden bg-white text-black cursor-pointer shadow-overlay transition-all duration-base ease-standard hover:translate-y-lift-md w-full min-[2000px]:rounded-lg'
                            key={work._id}
                            initial={{ opacity: shouldReduceMotion ? 1 : 0, y: shouldReduceMotion ? 0 : 16 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: shouldReduceMotion ? 1 : 0, y: shouldReduceMotion ? 0 : -16 }}
                            transition={{ duration: shouldReduceMotion ? 0 : 0.3, ease: 'easeInOut' }}
                        >
                            {/* Reference's `relative overflow-hidden p-4` image wrapper - the
                                p-4 breathing room also means the image's own
                                group-hover:scale-105 zoom grows into the padding rather than
                                getting hard-clipped at the image's own rounded corners. The
                                inner div below (unchanged bounds/positioning) is still exactly
                                what the hover-reveal overlay is absolutely positioned against,
                                so the eye/github overlay keeps covering only the image, not
                                this new padding. */}
                            <div className="relative overflow-hidden p-4">
                                <div className="app__flex w-full h-[230px] relative min-[2000px]:h-[350px]"
                                >
                                    {work.image && <img className="w-full h-full rounded-md object-cover transition-transform duration-base ease-standard group-hover:scale-105" src={urlFor(work.image).url()} alt={work.name}/>}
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
                            </div>
                            <div className="p-5 min-[2000px]:p-6">
                                <h4 className="bold-text leading-body mb-2 transition-colors duration-base ease-standard group-hover:text-secondary-dark">
                                    {work.title}
                                </h4>
                                <p className="p-text">{work.description}</p>
                                <div className="mt-3 flex items-center text-xs">
                                    <span className="bg-secondary-light text-secondary-dark px-2 py-1 rounded-full">
                                        {work.tags[0]}
                                    </span>
                                </div>
                            </div>
                        </motion.div>
                    )
                })}
            </Masonry>
        </>
    );
};

// 'flex-1 w-full flex-col' replaces Work.scss's `.app__works` (Tailwind
// migration step 5) - same convention as About.jsx/Skills.jsx: withMotionWrap
// concatenates this string with its own hardcoded 'app__flex' onto the same
// motion.div, so the two class-sets combine exactly as `.app__works.app__flex`
// did before.
export default withAppWrap(withMotionWrap(Work, 'flex-1 w-full flex-col'), 'work', 'work-container', classNames);
