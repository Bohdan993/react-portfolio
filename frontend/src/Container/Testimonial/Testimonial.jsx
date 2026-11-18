import React, {useState, useEffect, useMemo} from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { withMotionWrap, withAppWrap } from '../../HOC';
import { urlFor, client } from '../../Api/sanity';
import { TestimonialCarousel, TestimonialNavButtons, useTestimonialCarousel } from '../../Components/TestimonialCarousel';
import { SectionTitle } from '../../Components/SectionTitle';

// Put on the section <h2> and used by withAppWrap (bottom of this file) as the
// section's aria-labelledby target.
const HEADING_ID = 'testimonial-heading';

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

// Mobile redistribution (see Components/Circles/Circles.jsx's own
// CIRCLE_CLASS_MAP header comment): `circle-position-10` is Testimonial-only
// so it keeps the bare token; `circle-position-8`/`-6` are shared with an
// earlier section (Work), so those two use their forked `-testimonial`
// mobile variants - same desktop values, `max-lg:` overrides tuned to
// Testimonial's own 3-circle, 625px-tall mobile box, which previously left a
// large empty band across its entire upper-middle on mobile.
const classNames = [
    ['circle-1', 'circle-position-8-testimonial', 'circle-type-5'],
    ['circle-3', 'circle-position-6-testimonial', 'circle-type-3'],
    ['circle-4', 'circle-position-10', 'circle-type-2'],
]

const Testimonial = () => {
    const { t } = useTranslation();
    // const [brands, setBrands] = useState([]);
    const [testimonials, setTestimonials] = useState([]);
    const [error, setError] = useState(false);

    // Mapped once per `testimonials` change (rather than inline in JSX) so
    // `useTestimonialCarousel` below receives a stable array reference across
    // re-renders that don't actually change the underlying data - avoids
    // needlessly recomputing its `visibleItems` memo every render.
    const carouselItems = useMemo(
        () =>
            testimonials.map((t) => ({
                id: t._id,
                name: t.name,
                role: t.company,
                // 2x the carousel's 48px avatar. Width only, no server-side
                // crop: the <img>'s object-cover object-top does the framing.
                imageUrl: t.image ? urlFor(t.image).width(96).url() : undefined,
                quote: t.feedback,
            })),
        [testimonials]
    );

    // Lifted state: this hook used to live inside TestimonialCarousel itself.
    // Calling it here lets the nav buttons (rendered next to the heading,
    // below) and the sliding card row (rendered further down) share the same
    // `currentIndex` - see useTestimonialCarousel.js's own header comment.
    const { visibleItems, total, handlePrev, handleNext, direction } = useTestimonialCarousel(carouselItems);

    useEffect(()=>{
        const query = '*[_type == "testimonials"]';
        // const brandsnceQuery = '*[_type == "brands"]';

        client.fetch(query)
            .then((data)=> {
                setTestimonials(data);
            })
            .catch(() => {
                setError(true);
            })

        // client.fetch(brandsnceQuery)
        //     .then((data)=> {
        //         setBrands(data);
        //     })
    }, []);

    return (
        <>
            {/* Heading + nav buttons share one fixed-position row at the top of
                the section (per the reference screenshot's layout idea only -
                NOT its serif heading styling, which this site doesn't use).
                The buttons no longer live below the card row, so they can't
                shift position as differently-sized testimonials slide through
                the center card below - the whole point of this move. Guarded
                by the same `total > 1` condition TestimonialCarousel's nav
                buttons used to check internally. */}
            <div className="w-full flex flex-row items-center justify-between">
                <SectionTitle id={HEADING_ID} lead={t('testimonial.heading', 'Testimonial')} />
                {total > 1 && <TestimonialNavButtons handlePrev={handlePrev} handleNext={handleNext} />}
            </div>
            {error ? (
                // Reuses Footer.jsx's established error-message convention
                // (bg-white + text-danger + font-bold text-lg chip, verified
                // there against index.css's --color-danger token) rather
                // than inventing a new error style - see the fetch
                // .catch() above. The heading row above stays visible;
                // only the data-dependent carousel is swapped out.
                <p role="alert" className="inline-block bg-white text-danger font-bold text-lg leading-tight rounded-md px-3 py-2 mt-8">
                    {t('testimonial.load_error', 'Something went wrong loading testimonials. Please try again later.')}
                </p>
            ) : (
                testimonials.length > 0 && (
                    <TestimonialCarousel visibleItems={visibleItems} total={total} direction={direction} />
                )
            )}
            {/* <div
                className="app__flex flex-wrap w-full mt-8"
            >
                {brands.map(brand => {
                    return(
                        <motion.div
                            whileInView={{opacity: [0,1]}}
                            viewport={{ once: true }}
                            transition={{duration: 0.5, type: 'tween'}}
                            key={brand._id}
                            className="group w-[150px] m-6 xxxl:w-[210px] xxxl:m-8 max-sm:w-[120px] max-sm:m-4"
                        >
                            {brand.image && <img className="w-full h-auto object-cover [filter:grayscale(1)] group-hover:[filter:grayscale(0)]" src={urlFor(brand.image).url()} alt={brand.name}/>}
                        </motion.div>
                    )
                })}
            </div> */}
        </>
    );
};

export default withAppWrap(withMotionWrap(Testimonial, 'flex-1 w-full flex-col'), 'testimonial', 'testimonial-container', classNames, HEADING_ID);
