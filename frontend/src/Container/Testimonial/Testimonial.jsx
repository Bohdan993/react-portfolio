import React, {useState, useEffect} from 'react';
import { motion } from 'framer-motion';
import { withMotionWrap, withAppWrap } from '../../HOC';
import { urlFor, client } from '../../Api/sanity';
import { TestimonialCarousel } from '../../Components/TestimonialCarousel';

import './Testimonial.scss';
// Tailwind migration (step 6) - see Testimonial.scss's own header comment for
// what's left in that file and why (only the prev/next nav buttons'
// focus-ring, reusing the shared _focus.scss mixin exactly like
// Header.scss's `.button--split` / Work.scss's `.app__work-filter-item` /
// Skills.scss's `.app__skills-exp-work-toggle`). Everything else that used
// to live in Testimonial.scss is now inline Tailwind utility classes,
// mostly inside TestimonialCarousel.jsx now (see below).
//
// Round (sliding 3-up carousel): the previous single-card
// AnimatePresence/motion.div crossfade + its own prev/next buttons (this
// file's own history) is replaced with TestimonialCarousel
// (Components/TestimonialCarousel) - a left/center/right sliding-card
// visual adapted from a pasted Next.js/TSX reference. TestimonialCarousel
// is a presentation-only component (like FlipCards): this file stays
// responsible for the real Sanity data + field names (`_id`/`name`/
// `company`/`image`/`feedback`) and maps them to the carousel's generic
// `{id, name, role, imageUrl, quote}` item shape, exactly like About.jsx
// already does for FlipCards' `{id, title, description, imageUrl}`. The
// section heading above and the brands strip below are untouched - this
// reference only supplies a new visual mechanism for the cards/carousel
// itself, not a full section rewrite.



const classNames = [
    ['circle-1', 'circle-position-8', 'circle-type-5'],
    ['circle-3', 'circle-position-6', 'circle-type-3'],
    ['circle-4', 'circle-position-10', 'circle-type-2'],
]

const Testimonial = () => {
    const [brands, setBrands] = useState([]);
    const [testimonials, setTestimonials] = useState([]);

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
                <TestimonialCarousel
                    items={testimonials.map((t) => ({
                        id: t._id,
                        name: t.name,
                        role: t.company,
                        imageUrl: t.image ? urlFor(t.image).url() : undefined,
                        quote: t.feedback,
                    }))}
                />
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
