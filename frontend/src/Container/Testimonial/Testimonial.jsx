import React, {useState, useEffect} from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {HiChevronLeft, HiChevronRight} from 'react-icons/hi';
import { withMotionWrap, withAppWrap } from '../../HOC';
import { urlFor, client } from '../../Api/sanity';

import './Testimonial.scss';



const classNames = [
    ['circle-1', 'circle-position-8', 'circle-type-5'],
    ['circle-3', 'circle-position-6', 'circle-type-3'],
    ['circle-4', 'circle-position-10', 'circle-type-2'],
]

const Testimonial = () => {
    const [brands, setBrands] = useState([]);
    const [testimonials, setTestimonials] = useState([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const shouldReduceMotion = useReducedMotion();


    const onClickHandler = (index) => {
        setCurrentIndex(index)
    }

    useEffect(()=>{
        const query = '*[_type == "testimonials"]';
        const brandsnceQuery = '*[_type == "brands"]';

        client.fetch(query)
            .then((data)=> {
                setTestimonials(data);
            })

        client.fetch(brandsnceQuery)
            .then((data)=> {
                setBrands(data);
            })
    }, []);


    return (
        <>
            <h2 className="head-text">Testimonial</h2>
            {testimonials.length > 0 && (
                <>
                    {/* Round 4c: crossfade slide transitions. This app is
                        pinned to framer-motion v6.5.1, whose AnimatePresence
                        predates the `mode="wait"` API (that string-enum prop
                        was introduced in a later major version) - v6 instead
                        exposes the equivalent behavior as the boolean
                        `exitBeforeEnter` prop. Verified directly against the
                        installed package (node_modules/framer-motion/dist/cjs/index.js
                        destructures `exitBeforeEnter`, not `mode`) rather than
                        assumed - passing `mode="wait"` here is silently
                        dropped as an unknown DOM-ish prop and AnimatePresence
                        falls back to its default simultaneous
                        exit-and-enter, which is exactly the "old slide
                        replaced instantly (with an added double-fade)"
                        overlap this task's mode-choice note warns against.
                        `exitBeforeEnter` is deliberate (vs. the default) -
                        this is a one-thing-replaces-another carousel, so the
                        outgoing slide should fully fade out before the
                        incoming one fades in, rather than the two
                        testimonials briefly stacking on top of each other.
                        Keyed by the current testimonial's stable Sanity
                        `_id` (F8 prerequisite fix above also lives in this
                        render path) so AnimatePresence treats every
                        prev/next click as a genuine exit+enter, not an
                        in-place content mutation. `shouldReduceMotion`
                        supplements the app-level MotionConfig
                        reducedMotion="user" (App.jsx), which only neutralizes
                        transform props, not this opacity fade - without it,
                        content would still (briefly) animate to/from
                        invisible under prefers-reduced-motion. */}
                    <AnimatePresence exitBeforeEnter>
                        <motion.div
                            key={testimonials[currentIndex]?._id ?? currentIndex}
                            className="app__testimonial-item app__flex"
                            initial={{ opacity: shouldReduceMotion ? 1 : 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: shouldReduceMotion ? 1 : 0 }}
                            transition={{ duration: shouldReduceMotion ? 0 : 0.3, ease: 'easeInOut' }}
                        >
                            {testimonials[currentIndex]?.image && (
                                <img
                                    src={urlFor(testimonials[currentIndex].image).url()}
                                    alt="Testimonial"
                                />
                            )}
                            <div
                                className="app__testimonial-content"
                            >
                                <p
                                    className="p-text"
                                >
                                    {testimonials[currentIndex]?.feedback}
                                </p>
                                <div>
                                    <h4
                                        className="bold-text"
                                    >
                                        {testimonials[currentIndex]?.name}
                                    </h4>
                                    <h5
                                        className="p-text"
                                    >
                                        {testimonials[currentIndex]?.company}
                                    </h5>
                                </div>
                            </div>
                        </motion.div>
                    </AnimatePresence>
                    <div
                        className="app__testimonial-btns app__flex"
                    >
                        <button
                            type="button"
                            className="app__flex"
                            aria-label="Previous testimonial"
                            onClick={() => onClickHandler(currentIndex === 0 ? testimonials.length - 1 : currentIndex - 1)}
                        >
                            <HiChevronLeft/>
                        </button>
                        <button
                            type="button"
                            className="app__flex"
                            aria-label="Next testimonial"
                            onClick={() => onClickHandler(currentIndex === testimonials.length - 1 ? 0 : currentIndex + 1)}
                        >
                            <HiChevronRight/>
                        </button>
                    </div>
                </>
            )}
            <div
                className="app__testimonial-brands app__flex"
            >
                {brands.map(brand => {
                    return(
                        <motion.div
                            whileInView={{opacity: [0,1]}}
                            viewport={{ once: true }}
                            transition={{duration: 0.5, type: 'tween'}}
                            key={brand._id}
                        >
                            {brand.image && <img src={urlFor(brand.image).url()} alt={brand.name}/>}
                        </motion.div>
                    )
                })}
            </div>
        </>
    );
};

export default withAppWrap(withMotionWrap(Testimonial, 'app__testimonial'), 'testimonial', 'testimonial-container', classNames);
