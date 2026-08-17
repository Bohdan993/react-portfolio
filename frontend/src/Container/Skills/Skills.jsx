import React, {useState, useEffect, Fragment} from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { HiChevronDown } from 'react-icons/hi';
import withAppWrap from '../../HOC/withAppWrap';
import { CursorTooltip } from '../../Components/CursorTooltip';

import { urlFor, client } from '../../Api/sanity';

import './Skills.scss';
// Tailwind migration (Round 5b) - see Skills.scss's own header comment for
// what's left in that file and why (only the accordion toggle button's
// focus-ring, reusing the shared _focus.scss mixin exactly like
// Header.scss's `.button--split`). Everything else that used to live in
// Skills.scss is now inline Tailwind utility classes below.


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
           <div className="flex flex-row w-full mt-12 max-[900px]:w-full max-[900px]:flex-col">
            <motion.div
                key={skills.length}
                className="flex-1 flex flex-wrap justify-start items-start mr-20 max-[900px]:mr-0 max-[900px]:justify-center max-[900px]:items-center"
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: 0.2 }}
                variants={getStaggerContainerVariants(skills?.length ?? 0, shouldReduceMotion)}
            >
                {skills?.map((skill)=>{
                    return (
                        <motion.div
                            variants={getRevealItemVariants(shouldReduceMotion)}
                            className="app__flex flex-col text-center m-4 transition-shadow duration-base ease-standard min-[2000px]:mx-8"
                            key={skill._id}
                        >
                        {/* Round 6: the name used to render as an always-visible
                            <p> label below the circle - now surfaced only via a
                            cursor-following tooltip on hover (mouse) or on focus
                            (keyboard), see Components/CursorTooltip. CursorTooltip
                            clones its child and injects `aria-label`/`tabIndex`
                            itself, so the icon's accessible name doesn't disappear
                            for keyboard/screen-reader users just because the
                            always-visible text is gone - see that component's own
                            header comment for the full accessibility rationale
                            (why the floating box itself is aria-hidden instead of
                            wired as a WAI-ARIA "tooltip" pattern). */}
                        <CursorTooltip label={skill.name}>
                            <div
                                className="app__skills-icon-trigger app__flex w-[90px] h-[90px] rounded-full bg-surface-secondary hover:shadow-hover min-[2000px]:w-[150px] min-[2000px]:h-[150px] max-[450px]:w-[70px] max-[450px]:h-[70px]"
                                style={{backgroundColor: skill.bgColor}}
                            >
                                {/* aria-hidden: the accessible name now lives on this
                                    div's own aria-label (injected by CursorTooltip),
                                    not here - kept as a decorative image (with `alt`
                                    still set, so a broken-image fallback still reads
                                    sensibly) rather than exposing the same name to
                                    assistive tech twice from two different elements. */}
                                {skill.icon && <img aria-hidden="true" className="w-1/2 h-1/2" src={urlFor(skill.icon).url()} alt={skill.name}/>}
                            </div>
                        </CursorTooltip>
                    </motion.div>
                    )
                })}
            </motion.div>
            <motion.div className="flex-1 flex justify-start items-start flex-col max-[900px]:mt-8">
                {experiences?.map((experience)=>{
                    return (
                            <motion.div
                                className="w-full flex flex-row justify-start items-start my-4"
                                key={experience._id}
                            >
                                <div className="mr-12 max-[450px]:mr-4">
                                    <p className="text-sm font-bold text-secondary-dark">{experience.year}</p>
                                </div>
                                <motion.div
                                    key={experience?.works?.length ?? 0}
                                    // Round 5 fix: this className was a pre-existing typo
                                    // ("slills" instead of "skills"), meaning every rule in
                                    // Skills.scss scoped under the correctly-spelled
                                    // `.app__skills-exp-works` (the nested .app__skills-exp-work
                                    // flex/typography rules, and now this accordion's
                                    // focus-visible ring) was silently never matching. Confirmed
                                    // via a live focus-ring check that no custom style applied to
                                    // the accordion header until this was corrected.
                                    //
                                    // Tailwind migration (Round 5b): this wrapper class carried
                                    // zero of its own styling once the typo was fixed - only the
                                    // *nested* .app__skills-exp-work-toggle focus-ring depended on
                                    // it being spelled correctly. Now that the toggle button's
                                    // focus-ring is scoped directly on its own
                                    // `.app__skills-exp-work-toggle` class (Skills.scss), this
                                    // wrapper no longer needs a className at all for CSS purposes
                                    // - kept only as inline Tailwind utilities (flex-1/w-full).
                                    className="flex-1 w-full"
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
                                                    className="flex flex-col justify-start items-stretch mb-4 w-full"
                                                >
                                                    {/* Round 5: replaces the old hover-only ReactTooltip
                                                        (invisible on touch devices, unreachable via
                                                        keyboard - a real WCAG accessibility gap) with a
                                                        real accordion. Native <button> gives Enter/Space
                                                        activation for free; aria-expanded/aria-controls
                                                        wire the disclosure relationship to the panel
                                                        below by its `id`. */}
                                                    {/* `app__skills-exp-work-toggle` is a bare marker
                                                        class (Skills.scss) for the shared 3-rule
                                                        :focus/:focus:not(:focus-visible)/:focus-visible
                                                        focus-ring pattern only - see Skills.scss and
                                                        Header.scss's `.button--split` for the same
                                                        convention. Every other rule (layout/spacing/
                                                        cursor/typography reset) is inline Tailwind. */}
                                                    {/* Button-theme audit (live user feedback pass): deliberately
                                                        NOT given Header.jsx CTA's hover-lift+shadow+active-press
                                                        treatment. This is an accordion disclosure toggle (expand/
                                                        collapse a panel of bullets in place) - a state-toggle
                                                        control like AnimatedTabs.jsx's filter chips, not a one-off
                                                        action button - lifting/shadowing it on hover would
                                                        wrongly suggest "this navigates/submits something"
                                                        instead of "this expands in place." The chevron's own
                                                        rotate-180 on `isOpen` already communicates the toggle
                                                        state without borrowing a different control's motion
                                                        language. */}
                                                    <button
                                                        type="button"
                                                        className="app__skills-exp-work-toggle flex flex-row justify-between items-center w-full bg-transparent border-none p-0 m-0 cursor-pointer text-left text-inherit [font:inherit] rounded-sm"
                                                        aria-expanded={isOpen}
                                                        aria-controls={panelId}
                                                        onClick={() => toggleWorkPanel(panelId)}
                                                    >
                                                        <span className="flex flex-col items-start">
                                                            <h4 className="bold-text font-semibold">{work.name}</h4>
                                                            <p className="p-text font-normal text-gray mt-[5px]">{work.company}</p>
                                                        </span>
                                                        <HiChevronDown
                                                            aria-hidden="true"
                                                            className={`flex-shrink-0 ml-4 text-gray transition-transform duration-base ease-standard${isOpen ? ' rotate-180' : ''}`}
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
                                                                className="overflow-hidden"
                                                                initial={{ height: 0, opacity: shouldReduceMotion ? 1 : 0 }}
                                                                animate={{ height: 'auto', opacity: 1 }}
                                                                exit={{ height: 0, opacity: shouldReduceMotion ? 1 : 0 }}
                                                                transition={{ duration: shouldReduceMotion ? 0 : 0.3, ease: 'easeInOut' }}
                                                            >
                                                                <ul className="list-disc mt-3 ml-5 p-0 text-base min-[2000px]:text-lg">
                                                                    {bullets.map((bullet, bulletIndex) => (
                                                                        // eslint-disable-next-line react/no-array-index-key
                                                                        <li key={bulletIndex} className="font-normal text-gray leading-body mb-2 last:mb-0">{bullet}</li>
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
