import React, {useState, useEffect} from 'react';
import {AiFillEye, AiFillGithub} from 'react-icons/ai';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {withAppWrap, withMotionWrap} from '../../HOC';
import { useTranslation } from "react-i18next";

import { urlFor, client } from '../../Api/sanity';


import './Work.scss';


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
            <div className="app__work-filter" role="group" aria-label="Filter works by category">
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
                            className={`app__work-filter-item app__flex p-text ${activeFilter === cat ? 'item-active' :  ''}`}
                        >
                        {cat}
                        </div>
                    )
                })}
            </div>
            <div className="app__work-portfolio">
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
                            <motion.div className='app__work-item app__flex'
                                key={work._id}
                                initial={{ opacity: shouldReduceMotion ? 1 : 0, y: shouldReduceMotion ? 0 : 16 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: shouldReduceMotion ? 1 : 0, y: shouldReduceMotion ? 0 : -16 }}
                                transition={{ duration: shouldReduceMotion ? 0 : 0.3, ease: 'easeInOut' }}
                            >
                                <div className="app__work-img app__flex"
                                >
                                    {work.image && <img src={urlFor(work.image).url()} alt={work.name}/>}
                                    <motion.div
                                        whileHover={{opacity: [0, 1]}}
                                        transition={{duration: 0.25, ease: 'easeInOut', staggerChildren: 0.5}}
                                        className="app__work-hover app__flex"
                                    >
                                        <a href={work.projectLink} target="_blank" rel="noreferrer">
                                            <motion.div
                                                whileInView={{scale: [0, 1]}}
                                                viewport={{ once: true }}
                                                whileHover={{scale: [1, 0.9]}}
                                                transition={{duration: 0.25}}
                                                className="app__flex"
                                            >
                                                <AiFillEye/>
                                            </motion.div>
                                        </a>
                                        <a href={work.codeLink} target="_blank" rel="noreferrer">
                                            <motion.div
                                                whileInView={{scale: [0, 1]}}
                                                viewport={{ once: true }}
                                                whileHover={{scale: [1, 0.9]}}
                                                transition={{duration: 0.25}}
                                                className="app__flex"
                                            >
                                                <AiFillGithub/>
                                            </motion.div>
                                        </a>
                                    </motion.div>
                                </div>
                                <div className="app__work-content app__flex">
                                    <h4 className="bold-text">
                                        {work.title}
                                    </h4>
                                    <p className="p-text" style={{marginTop: 10}}>{work.description}</p>
                                    <div
                                        className='app__work-tag app__flex'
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

export default withAppWrap(withMotionWrap(Work, 'app__works'), 'work', 'work-container', classNames);
