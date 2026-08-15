import React, {useState, useEffect} from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {HiChevronLeft, HiChevronRight} from 'react-icons/hi';
import { withMotionWrap, withAppWrap } from '../../HOC';
import { urlFor, client } from '../../Api/sanity';

import './Testimonial.scss';
// Tailwind migration (step 6) - see Testimonial.scss's own header comment for
// what's left in that file and why (only the prev/next nav buttons'
// focus-ring, reusing the shared _focus.scss mixin exactly like
// Header.scss's `.button--split` / Work.scss's `.app__work-filter-item` /
// Skills.scss's `.app__skills-exp-work-toggle`). Everything else that used
// to live in Testimonial.scss is now inline Tailwind utility classes below.
//
// Two paragraphs below (the feedback quote and the name heading) drop the
// shared `.p-text`/`.bold-text` App.scss classes entirely rather than
// combining them with overriding Tailwind utilities - those global classes
// set font-size/color values that genuinely conflict with this component's
// own (larger/darker) values, and App.scss's plain CSS rule is emitted after
// Tailwind's utilities layer in the final bundle (component styles are
// imported later in the module graph than index.css's `@tailwind` layers),
// so a same-specificity Tailwind utility class would silently lose that
// cascade fight. Same fix already applied in Header.jsx's hero greeting/
// subtext paragraphs. The testimonial company `<h5>` keeps `.p-text` as-is
// (its overrides in the old SCSS were value-identical redundant rules, not
// real conflicts - same harmless precedent as Skills.jsx's accordion company
// line).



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
                            className="app__flex flex-row w-full min-h-[320px] bg-white p-8 rounded-lg border border-lightGray transition-[box-shadow,transform] duration-base ease-standard hover:shadow-hover hover:translate-y-lift-sm min-[2000px]:min-h-[450px] max-[600px]:flex-col"
                            initial={{ opacity: shouldReduceMotion ? 1 : 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: shouldReduceMotion ? 1 : 0 }}
                            transition={{ duration: shouldReduceMotion ? 0 : 0.3, ease: 'easeInOut' }}
                        >
                            {testimonials[currentIndex]?.image && (
                                <img
                                    className="w-[100px] h-[100px] rounded-full object-cover flex-shrink-0 min-[2000px]:w-[150px] min-[2000px]:h-[150px]"
                                    src={urlFor(testimonials[currentIndex].image).url()}
                                    alt="Testimonial"
                                />
                            )}
                            <div
                                className="flex-1 h-full max-w-[720px] px-8 text-left flex flex-col justify-around items-start max-[600px]:mt-8 max-[600px]:px-0 max-[600px]:max-w-full"
                            >
                                <p
                                    className="text-md leading-body text-black font-base text-left min-[2000px]:text-xl"
                                >
                                    {testimonials[currentIndex]?.feedback}
                                </p>
                                <div>
                                    <h4
                                        className="text-base font-semibold text-secondary-dark text-left mt-8 min-[2000px]:text-xl max-[450px]:text-sm"
                                    >
                                        {testimonials[currentIndex]?.name}
                                    </h4>
                                    <h5
                                        className="p-text mt-[5px]"
                                    >
                                        {testimonials[currentIndex]?.company}
                                    </h5>
                                </div>
                            </div>
                        </motion.div>
                    </AnimatePresence>
                    <div
                        className="app__flex flex-row mt-4"
                    >
                        <button
                            type="button"
                            className="app__testimonial-nav-btn app__flex w-[50px] h-[50px] rounded-full bg-white border-none cursor-pointer m-4 transition-[background-color] duration-base ease-standard hover:bg-secondary [&>svg]:w-6 [&>svg]:h-6 [&>svg]:text-secondary hover:[&>svg]:text-text-on-accent min-[2000px]:w-[100px] min-[2000px]:h-[100px] min-[2000px]:[&>svg]:w-10 min-[2000px]:[&>svg]:h-10"
                            aria-label="Previous testimonial"
                            onClick={() => onClickHandler(currentIndex === 0 ? testimonials.length - 1 : currentIndex - 1)}
                        >
                            <HiChevronLeft/>
                        </button>
                        <button
                            type="button"
                            className="app__testimonial-nav-btn app__flex w-[50px] h-[50px] rounded-full bg-white border-none cursor-pointer m-4 transition-[background-color] duration-base ease-standard hover:bg-secondary [&>svg]:w-6 [&>svg]:h-6 [&>svg]:text-secondary hover:[&>svg]:text-text-on-accent min-[2000px]:w-[100px] min-[2000px]:h-[100px] min-[2000px]:[&>svg]:w-10 min-[2000px]:[&>svg]:h-10"
                            aria-label="Next testimonial"
                            onClick={() => onClickHandler(currentIndex === testimonials.length - 1 ? 0 : currentIndex + 1)}
                        >
                            <HiChevronRight/>
                        </button>
                    </div>
                </>
            )}
            <div
                className="app__flex flex-wrap w-full mt-8"
            >
                {brands.map(brand => {
                    return(
                        <motion.div
                            whileInView={{opacity: [0,1]}}
                            viewport={{ once: true }}
                            transition={{duration: 0.5, type: 'tween'}}
                            key={brand._id}
                            className="group w-[150px] m-6 min-[2000px]:w-[210px] min-[2000px]:m-8 max-[450px]:w-[120px] max-[450px]:m-4"
                        >
                            {brand.image && <img className="w-full h-auto object-cover [filter:grayscale(1)] group-hover:[filter:grayscale(0)]" src={urlFor(brand.image).url()} alt={brand.name}/>}
                        </motion.div>
                    )
                })}
            </div>
        </>
    );
};

export default withAppWrap(withMotionWrap(Testimonial, 'flex-1 w-full flex-col'), 'testimonial', 'testimonial-container', classNames);
