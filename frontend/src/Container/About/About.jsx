import React, {useState, useEffect} from 'react';
import {withAppWrap, withMotionWrap} from '../../HOC';
import {motion, useReducedMotion} from 'framer-motion';

import { urlFor, client } from '../../Api/sanity';
import { FlipCards } from '../../Components/FlipCards';


const classNames = [
    ['circle-2', 'circle-position-3', 'circle-type-1'],
    ['circle-2', 'circle-position-4', 'circle-type-3'],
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
        transition: { duration: shouldReduceMotion ? 0 : 0.4, ease: [0.22, 1, 0.36, 1] },
    },
});


const About = () => {

    const initialState = {
        data: [],
        error: null,
        loading: true
    }

    const [data, setData] = useState(initialState);
    const shouldReduceMotion = useReducedMotion();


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
        const query = '*[_type == "abouts"]';

        fetchData(client, query);

    }, []);

    const {error, loading, data: abouts} = data;

    if(error) {
        return <div>Something gone wrong</div>
    }

    // console.log(abouts)

    if(loading) {
        return <div>Loading</div>
    }

    return (
        <>
            <h2
                className="head-text"
            >
                I know that
                <span> Good Design</span>
                <br/>
                means
                <span> Good Business</span>
            </h2>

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
                instead of once per card. */}
            <motion.div
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: 0.2 }}
                variants={getRevealItemVariants(shouldReduceMotion)}
                className="mt-8 flex justify-center"
            >
                <FlipCards
                    items={abouts.map((t) => ({
                        id: t._id ?? t.title,
                        title: t.title,
                        description: t.description,
                        imageUrl: t.image ? urlFor(t.image).url() : undefined,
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
export default withAppWrap(withMotionWrap(About, 'flex-1 w-full flex-col'), 'about', 'about-container', classNames);
