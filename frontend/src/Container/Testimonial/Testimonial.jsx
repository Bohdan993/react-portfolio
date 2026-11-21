import React, {useState, useEffect, useMemo, useRef} from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { localize } from '../../Utils/localize';
import { withMotionWrap, withAppWrap } from '../../HOC';
import { urlFor, client } from '../../Api/sanity';
import { TestimonialCarousel, TestimonialNavButtons, useTestimonialCarousel } from '../../Components/TestimonialCarousel';
import { SectionTitle } from '../../Components/SectionTitle';
import './Testimonial.scss';

// Put on the section <h2> and used by withAppWrap (bottom of this file) as the
// section's aria-labelledby target.
const HEADING_ID = 'testimonial-heading';

// The carousel region's id, referenced by the prev/next buttons' aria-controls.
const CAROUSEL_ID = 'testimonial-carousel';

// Space reserved while the testimonials load, so the section doesn't grow
// (and push the footer down) when the data arrives. Heights measured on the
// dev server with the live Sanity data at its first slide: from md up the
// region is a constant 449px (fixed 300px-wide cards); below md it steps with
// the first quote's wrapping as the viewport narrows (403 / 375 / 345 / 317 /
// 289 / 261 / 233px, boundaries found by sweeping 320-768px one pixel at a
// time; the quote is 20px below md, 25px from md up). The heading row is the
// h2 (36px at 30px/1.2) stacked above the nav buttons below sm (56px buttons
// + 2 x 16px margin) and side by side from sm up (the buttons lose their
// vertical margin there: 56px below md, 72px = the h2's line box from md, and
// 100px at xxxl where the buttons are taller than the h2).
const PLACEHOLDER_CLASSES = 'w-full h-[403px] min-[335px]:h-[375px] min-[341px]:h-[345px] min-[377px]:h-[317px] min-[421px]:h-[289px] min-[472px]:h-[261px] min-[584px]:h-[233px] md:h-[449px]';
const LOADING_HEADING_ROW_CLASSES = 'min-h-[124px] sm:min-h-[56px] md:min-h-[72px] xxxl:min-h-[100px]';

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
    const { t, i18n } = useTranslation();
    const { language } = i18n;
    // const [brands, setBrands] = useState([]);
    // `null` until the fetch settles, so "still loading" and "loaded, but
    // empty" stay distinguishable (the placeholder below shows only for the first).
    const [testimonials, setTestimonials] = useState(null);
    const [error, setError] = useState(false);
    const isLoading = testimonials === null && !error;

    // Holds both the heading row's nav buttons and the carousel - the scope
    // in which the arrow keys change the slide (see useTestimonialCarousel.js).
    const keyboardScopeRef = useRef(null);

    // Mapped once per `testimonials` change (rather than inline in JSX) so
    // `useTestimonialCarousel` below receives a stable array reference across
    // re-renders that don't actually change the underlying data - avoids
    // needlessly recomputing its `visibleItems` memo every render.
    const carouselItems = useMemo(
        () =>
            (testimonials ?? []).map((t) => ({
                id: t._id,
                name: t.name,
                role: localize(t, 'company', language),
                // 2x the carousel's 48px avatar. Width only, no server-side
                // crop: the <img>'s object-cover object-top does the framing.
                imageUrl: t.image ? urlFor(t.image).width(96).url() : undefined,
                quote: localize(t, 'feedback', language),
            })),
        [testimonials, language]
    );

    // Lifted state: this hook used to live inside TestimonialCarousel itself.
    // Calling it here lets the nav buttons (rendered next to the heading,
    // below) and the sliding card row (rendered further down) share the same
    // `currentIndex` - see useTestimonialCarousel.js's own header comment.
    const { visibleItems, total, handlePrev, handleNext, direction } = useTestimonialCarousel(carouselItems, keyboardScopeRef);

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
            {/* Keyboard scope: holds both the nav buttons and the carousel.
                `contents` gives it no box of its own, so the heading row and
                carousel stay direct flex items of withMotionWrap's column
                exactly as before. */}
            <div ref={keyboardScopeRef} className="contents">
                {/* Heading + nav buttons share one fixed-position row at the top of
                    the section (per the reference screenshot's layout idea only -
                    NOT its serif heading styling, which this site doesn't use).
                    The buttons no longer live below the card row, so they can't
                    shift position as differently-sized testimonials slide through
                    the center card below - the whole point of this move. Guarded
                    by the same `total > 1` condition TestimonialCarousel's nav
                    buttons used to check internally. */}
                <div className={`w-full mb-[calc(var(--title-gap)-1rem)] sm:mb-[var(--title-gap)] flex flex-col sm:flex-row items-center justify-between ${isLoading ? LOADING_HEADING_ROW_CLASSES : ''}`}>
                    <SectionTitle id={HEADING_ID} lead={t('testimonial.heading', 'Testimonial')} />
                    {total > 1 && <TestimonialNavButtons handlePrev={handlePrev} handleNext={handleNext} controls={CAROUSEL_ID} />}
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
                ) : isLoading ? (
                    <>
                        <div role="status" className="sr-only">{t('a11y.loading_testimonials', 'Loading testimonials')}</div>
                        <div aria-hidden="true" data-testid="testimonial-placeholder" className={PLACEHOLDER_CLASSES} />
                    </>
                ) : (
                    testimonials.length > 0 && (
                        <TestimonialCarousel id={CAROUSEL_ID} visibleItems={visibleItems} total={total} direction={direction} onNext={handleNext} onPrev={handlePrev} />
                    )
                )}
            </div>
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
