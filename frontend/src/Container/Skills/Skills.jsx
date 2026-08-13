import React, {useState, useEffect, Fragment} from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { HiChevronDown } from 'react-icons/hi';
import withAppWrap from '../../HOC/withAppWrap';

import { urlFor, client } from '../../Api/sanity';

import './Skills.scss';


const classNames = [
    ['circle-3', 'circle-position-4', 'circle-type-4'],
    ['circle-2', 'circle-position-2', 'circle-type-3'],
]

// Restrained-style cascade: each item fades + rises in on its own child
// variant, staggered by the parent. Per-item stagger step is capped so the
// total cascade never exceeds ~400ms even with many Sanity-driven items
// (e.g. 20 skills at a flat 0.05s step would take ~950ms end-to-end).
const REVEAL_STAGGER_STEP = 0.05;
const REVEAL_CASCADE_CAP = 0.4;

// `shouldReduceMotion` supplements the app-level MotionConfig
// reducedMotion="user" (see withMotionWrap.js) - collapses the stagger delay
// and per-item transition duration to 0, and the hidden state to the final
// values, so tiles are immediately visible under prefers-reduced-motion
// instead of still cascading in via opacity.
const getStaggerContainerVariants = (itemCount, shouldReduceMotion) => ({
    hidden: {},
    visible: {
        transition: {
            staggerChildren: (shouldReduceMotion || itemCount <= 1)
                ? 0
                : Math.min(REVEAL_STAGGER_STEP, REVEAL_CASCADE_CAP / (itemCount - 1)),
        },
    },
});

const getRevealItemVariants = (shouldReduceMotion) => ({
    hidden: shouldReduceMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 },
    // --ease-emphasis in index.css is the same curve as this array
    // (cubic-bezier(0.22, 1, 0.36, 1)).
    visible: {
        opacity: 1,
        y: 0,
        transition: { duration: shouldReduceMotion ? 0 : 0.4, ease: [0.22, 1, 0.36, 1] },
    },
});

// Round 5: Sanity's `description` field is free text, one achievement bullet
// per line, each prefixed "- " (see backend/schemas/workExperience.js data
// convention). Split on newlines, drop empty lines (trailing newlines /
// blank separators), and strip only a leading "- " if present - older
// documents (e.g. the pre-2026 single-paragraph entry) have no bullet
// prefix at all and should render as-is rather than losing their first two
// characters.
const parseDescriptionBullets = (description) => {
    if (!description) return [];

    return description
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line.length > 0)
        .map((line) => (line.startsWith('- ') ? line.slice(2) : line));
};

const Skills = () => {
    const [skills, setSkills] = useState([]);
    const [experiences, setExperiences] = useState([]);
    // Round 5 accordion: only one role's bullet panel is open at a time
    // (the more common accordion UX). Tracked by a composite
    // "{experience._id}-{work._key}" id rather than just work._key, since
    // _key is only guaranteed unique within a single experience's `works`
    // array, not globally across documents.
    const [openPanelId, setOpenPanelId] = useState(null);
    const shouldReduceMotion = useReducedMotion();


    useEffect(()=>{
        const query = '*[_type == "skills"]';
        // Fix (Round 5): with only 1 experience document this went
        // unnoticed, but Sanity's default order (by _id, effectively
        // creation-order/arbitrary) doesn't guarantee the most recent role
        // renders first. `year` is a free-text string (e.g. "2025 -
        // Present"), so a plain string-descending sort only produces the
        // correct chronological order because every value here starts with
        // an unpadded 4-digit year - verified directly against the live
        // production dataset: order(year desc) returns "2025 - Present" ->
        // "2020 - 2025" -> "2019 - current time" -> "2017 - 2020", i.e.
        // exact chronological descending order. If a future entry ever used
        // a differently-shaped year string (e.g. a 2-digit year, or no
        // leading year at all) this would need revisiting.
        const experienceQuery = '*[_type == "experiences"] | order(year desc)';

        client.fetch(query)
            .then((data)=> {
                setSkills(data);
            })

        client.fetch(experienceQuery)
            .then((data)=> {
                setExperiences(data);
            })
    }, []);

    const toggleWorkPanel = (panelId) => {
        setOpenPanelId((current) => (current === panelId ? null : panelId));
    };
    return (
        <>
           <h2 className="head-text">Skills & <span>Experience</span></h2>
           <div className="app__skills-container">
            <motion.div
                className="app__skills-list"
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: 0.2 }}
                variants={getStaggerContainerVariants(skills?.length ?? 0, shouldReduceMotion)}
            >
                {skills?.map((skill)=>{
                    return (
                        <motion.div
                            variants={getRevealItemVariants(shouldReduceMotion)}
                            className="app__skills-item app__flex"
                            key={skill._id}
                        >
                        <div className="app__flex" style={{backgroundColor: skill.bgColor}}>
                            {skill.icon && <img src={urlFor(skill.icon).url()} alt={skill.name}/>}
                        </div>
                        <p className="p-text">{skill.name}</p>
                    </motion.div>
                    )
                })}
            </motion.div>
            <motion.div className='app__skills-exp'>
                {experiences?.map((experience)=>{
                    return (
                            <motion.div
                                className="app__skills-exp-item"
                                key={experience._id}
                            >
                                <div className="app__skills-exp-year">
                                    <p className="bold-text">{experience.year}</p>
                                </div>
                                <motion.div
                                    // Round 5 fix: this className was a pre-existing typo
                                    // ("slills" instead of "skills"), meaning every rule in
                                    // Skills.scss scoped under the correctly-spelled
                                    // `.app__skills-exp-works` (the nested .app__skills-exp-work
                                    // flex/typography rules, and now this accordion's
                                    // focus-visible ring) was silently never matching. Confirmed
                                    // via a live focus-ring check that no custom style applied to
                                    // the accordion header until this was corrected.
                                    className="app__skills-exp-works"
                                    initial="hidden"
                                    whileInView="visible"
                                    viewport={{ once: true, amount: 0.2 }}
                                    variants={getStaggerContainerVariants(experience?.works?.length ?? 0, shouldReduceMotion)}
                                >
                                        {experience?.works?.map((work)=>{
                                            // Composite id - see openPanelId comment above for why
                                            // work._key alone isn't safe to use across documents.
                                            const panelId = `skills-exp-panel-${experience._id}-${work._key}`;
                                            const isOpen = openPanelId === panelId;
                                            const bullets = parseDescriptionBullets(work.description);

                                            return (
                                            <Fragment key={work._key}>
                                                <motion.div
                                                    variants={getRevealItemVariants(shouldReduceMotion)}
                                                    className="app__skills-exp-work"
                                                >
                                                    {/* Round 5: replaces the old hover-only ReactTooltip
                                                        (invisible on touch devices, unreachable via
                                                        keyboard - a real WCAG accessibility gap) with a
                                                        real accordion. Native <button> gives Enter/Space
                                                        activation for free; aria-expanded/aria-controls
                                                        wire the disclosure relationship to the panel
                                                        below by its `id`. */}
                                                    <button
                                                        type="button"
                                                        className="app__skills-exp-work-toggle"
                                                        aria-expanded={isOpen}
                                                        aria-controls={panelId}
                                                        onClick={() => toggleWorkPanel(panelId)}
                                                    >
                                                        <span className="app__skills-exp-work-heading">
                                                            <h4 className="bold-text">{work.name}</h4>
                                                            <p className="p-text">{work.company}</p>
                                                        </span>
                                                        <HiChevronDown
                                                            aria-hidden="true"
                                                            className={`app__skills-exp-chevron${isOpen ? ' is-open' : ''}`}
                                                        />
                                                    </button>
                                                    {/* Conditionally-mounted (vs. always-rendered +
                                                        CSS-collapsed) - simpler, and fine here since
                                                        there's no cross-fade/layout requirement beyond
                                                        the expand/collapse itself. `shouldReduceMotion`
                                                        supplements the app-level MotionConfig
                                                        reducedMotion="user" (only neutralizes transform
                                                        props), matching the pattern already established
                                                        in Work.jsx/Testimonial.jsx (Round 4c) - without
                                                        it the height/opacity transition would still
                                                        animate under prefers-reduced-motion. */}
                                                    <AnimatePresence initial={false}>
                                                        {isOpen && (
                                                            <motion.div
                                                                id={panelId}
                                                                role="region"
                                                                aria-label={`${work.name} achievements`}
                                                                className="app__skills-exp-panel"
                                                                initial={{ height: 0, opacity: shouldReduceMotion ? 1 : 0 }}
                                                                animate={{ height: 'auto', opacity: 1 }}
                                                                exit={{ height: 0, opacity: shouldReduceMotion ? 1 : 0 }}
                                                                transition={{ duration: shouldReduceMotion ? 0 : 0.3, ease: 'easeInOut' }}
                                                            >
                                                                <ul className="app__skills-exp-list">
                                                                    {bullets.map((bullet, bulletIndex) => (
                                                                        // eslint-disable-next-line react/no-array-index-key
                                                                        <li key={bulletIndex}>{bullet}</li>
                                                                    ))}
                                                                </ul>
                                                            </motion.div>
                                                        )}
                                                    </AnimatePresence>
                                                </motion.div>
                                            </Fragment>
                                            )
                                        })}
                                </motion.div>
                            </motion.div>
                    )
                })}
            </motion.div>
           </div>
        </>
    );
};

export default withAppWrap(Skills, 'skills', 'skills-container', classNames);
