import React, {useState, useEffect} from 'react';
import {withAppWrap, withMotionWrap} from '../../HOC';
import {motion, useReducedMotion} from 'framer-motion';
import { useTranslation } from 'react-i18next';

import { urlFor, client } from '../../Api/sanity';
import { EASE_EMPHASIS } from '../../Constants/motion';
import { localize } from '../../Utils/localize';
import { FlipCards } from '../../Components/FlipCards';
import { SectionTitle } from '../../Components/SectionTitle';

// Put on the section <h2> and used by withAppWrap (bottom of this file) as the
// section's aria-labelledby target.
const HEADING_ID = 'about-heading';


// Mobile redistribution (see Components/Circles/Circles.jsx's own
// CIRCLE_CLASS_MAP header comment): About is not the "primary" (first-in-app)
// consumer of `circle-position-3`/`-4` (Header is), so its two `circle-2`
// entries use the forked `-about` mobile variants instead of the bare
// tokens - same desktop `left/top` values, a different `max-[900px]`
// override tuned to this section's own (much taller, 3-circle) mobile box.
// `circle-position-6`'s bare token is kept as-is here: About is the first
// (primary) consumer of that token in app order (Header -> About -> ...).
const classNames = [
    ['circle-2', 'circle-position-3-about', 'circle-type-1'],
    ['circle-2', 'circle-position-4-about', 'circle-type-3'],
    ['circle-3', 'circle-position-6', 'circle-type-5'],
]

// Restrained reveal, matching the pattern established in Skills.jsx's
// getRevealItemVariants: explicit at-rest hidden state (replaces the old
// no-op `whileInView={{opacity: 1}}` with no `initial`, which animated to a
// value identical to the default opacity - i.e. nothing), fade + rise on
// scroll-into-view, once per page load (`viewport={{ once: true }}`).
// `shouldReduceMotion` supplements the app-level MotionConfig
// reducedMotion="user" (App.jsx) - see withMotionWrap.js for why that
// wrapper alone (transform-only) isn't enough to neutralize this opacity
// fade under prefers-reduced-motion.
const getRevealItemVariants = (shouldReduceMotion) => ({
    hidden: shouldReduceMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 },
    visible: {
        opacity: 1,
        y: 0,
        transition: { duration: shouldReduceMotion ? 0 : 0.4, ease: EASE_EMPHASIS },
    },
});


// Loading placeholders: one box per card, in FlipCards' own grid and at its
// card heights (200px stacked card below lg, h-80 / 420px flip card from lg /
// xxxl), so the section is already its loaded height while Sanity answers
// instead of growing by a whole card grid and pushing the page down. Four =
// one desktop row, the current number of `abouts` documents.
const PLACEHOLDER_CARD_COUNT = 4;

const AboutCardPlaceholders = () => (
    <div className="app__after-title flex w-full justify-center">
        <div
            data-testid="about-placeholders"
            aria-hidden="true"
            className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
            {Array.from({ length: PLACEHOLDER_CARD_COUNT }, (_, index) => (
                <div key={index} className="h-[200px] rounded-xl bg-white/60 motion-safe:animate-pulse lg:h-80 xxxl:h-[420px]" />
            ))}
        </div>
    </div>
);


const About = () => {

    const initialState = {
        data: [],
        error: null,
        loading: true
    }

    const [data, setData] = useState(initialState);
    const shouldReduceMotion = useReducedMotion();
    const { t, i18n } = useTranslation();


    const fetchData = async (client, query) => {
        // setData(initialState);
        try {
            const result = await client.fetch(query);
            setData({
                data: result,
                loading: false,
                error: false
            });
        } catch(error) {
            setData({
                data: null,
                loading: false,
                error
            });
        }
    }

    useEffect(()=>{
        // `order` is set per card in Studio; _createdAt keeps unnumbered cards stable.
        const query = '*[_type == "abouts"] | order(order asc, _createdAt asc)';

        fetchData(client, query);

    }, []);

    const {error, loading, data: abouts} = data;

    if(error) {
        return <div role="alert">{t('about_section.error', 'Something went wrong')}</div>
    }

    // console.log(abouts)

    // Two-line heading: passed as children (not lead/accent) so its markup
    // stays exactly as before. Shared by the loading and loaded states, so
    // the heading (and the section's aria-labelledby target) is there from
    // the first render.
    const heading = (
        <SectionTitle id={HEADING_ID}>
            {t('about_section.heading_intro', 'I build')}
            <span> {t('about_section.heading_good_design', 'Custom Websites')}</span>
            <br/>
            {t('about_section.heading_means', 'that')}
            <span> {t('about_section.heading_good_business', 'Grow Your Business')}</span>
        </SectionTitle>
    );

    if(loading) {
        // The status text stays for screen readers; sighted users get the
        // (aria-hidden) placeholders instead.
        return (
            <>
                {heading}
                <div role="status" className="sr-only">{t('about_section.loading', 'Loading')}</div>
                <AboutCardPlaceholders />
            </>
        );
    }

    return (
        <>
            {heading}

            {/* Round 7 (flip-card visual pass): the previous static row (a card
                per about-item showing title + description simultaneously,
                every card border/shadow/image inline below) is replaced with
                FlipCards - the site's real about-item data (title, image if
                the Sanity document has one, and description) is unchanged,
                only its presentation moves: title (+ image/accent
                background) stays visible up front, description moves behind
                a Y-axis hover/focus flip. FlipCards owns its own internal
                per-card hover/flip mechanics (no per-card whileHover here
                anymore - that would have fought with FlipCards' own
                group-hover/grid de-emphasis + group-hover/card flip
                transforms on the same elements), so the scroll-reveal this
                section already had is now applied once to the whole grid
                instead of once per card.

                `w-full` is load-bearing, not decorative: this motion.div's
                parent is withMotionWrap's `flex-col app__flex` element, and
                `.app__flex` sets `align-items: center` - so on the cross
                (horizontal) axis its children are shrink-to-fit, never
                stretched. The previous markup got away with that because each
                card carried an explicit `w-[190px]`; FlipCards' grid instead
                declares `w-full max-w-6xl`, which resolves against this
                wrapper. Without `w-full` here the wrapper sizes to its
                max-content width, and since every visible part of a FlipCard
                is `absolute inset-0` (zero intrinsic contribution) that width
                is 0 - the grid computed `grid-template-columns: 0px 0px 0px
                0px`, giving four 320px-tall, 0px-wide cards, i.e. a tall empty
                gap where the section's content should be. */}
            <motion.div
                initial="hidden"
                whileInView="visible"
                // 'some', not a fraction: on a phone the one-column grid can
                // be many viewports tall - see withMotionWrap.js.
                viewport={{ once: true, amount: 'some', margin: '0px 0px -10% 0px' }}
                variants={getRevealItemVariants(shouldReduceMotion)}
                className="app__after-title flex w-full justify-center"
            >
                <FlipCards
                    items={abouts.map((t) => ({
                        id: t._id ?? t.title,
                        title: localize(t, 'title', i18n.language),
                        description: localize(t, 'description', i18n.language),
                        // CSS background (bg-cover): the widest render is the
                        // xxxl card, 420px tall x 4:3 image = 560px -> 2x.
                        imageUrl: t.image ? urlFor(t.image).width(1120).url() : undefined,
                    }))}
                />
            </motion.div>
        </>
    );
};

// 'flex-1 w-full flex-col' replaces About.scss's `.app__about` (Tailwind
// migration step 3) - withMotionWrap concatenates this string with its own
// hardcoded 'app__flex' (display:flex/justify-center/items-center, still
// defined in the shared App.scss, untouched) onto the same motion.div, so
// the two class-sets combine exactly as `.app__about.app__flex` did before.
export default withAppWrap(withMotionWrap(About, 'flex-1 w-full flex-col'), 'about', 'about-container', classNames, HEADING_ID);
