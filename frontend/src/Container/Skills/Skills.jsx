import React, {useState, useEffect, Fragment} from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import withAppWrap from '../../HOC/withAppWrap';
import ReactTooltip from "react-tooltip";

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

const Skills = () => {
    const [skills, setSkills] = useState([]);
    const [experiences, setExperiences] = useState([]);
    const shouldReduceMotion = useReducedMotion();


    useEffect(()=>{
        const query = '*[_type == "skills"]';
        const experienceQuery = '*[_type == "experiences"]';

        client.fetch(query)
            .then((data)=> {
                setSkills(data);
            })

        client.fetch(experienceQuery)
            .then((data)=> {
                setExperiences(data);
            })
    }, []);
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
                {experiences?.map((experience, ind)=>{
                    return (
                            <motion.div
                                className="app__skills-exp-item"
                                key={experience._id}
                            >
                                <div className="app__skills-exp-year">
                                    <p className="bold-text">{experience.year}</p>
                                </div>
                                <motion.div
                                    className="app__slills-exp-works"
                                    initial="hidden"
                                    whileInView="visible"
                                    viewport={{ once: true, amount: 0.2 }}
                                    variants={getStaggerContainerVariants(experience?.works?.length ?? 0, shouldReduceMotion)}
                                >
                                        {experience?.works?.map((work)=>{
                                            return (
                                            <Fragment key={work._key}>
                                                <motion.div
                                                    variants={getRevealItemVariants(shouldReduceMotion)}
                                                    className="app__skills-exp-work"
                                                    data-tip
                                                    data-for={work.name}
                                                >
                                                    <h4 className="bold-text">{work.name}</h4>
                                                    <p className="p-text">{work.company}</p>
                                                    <ReactTooltip
                                                        id={work.name}
                                                        effect="solid"
                                                        arrowColor="#fff"
                                                        className="skills-tooltip"
                                                    >
                                                        {work.description}
                                                    </ReactTooltip>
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
