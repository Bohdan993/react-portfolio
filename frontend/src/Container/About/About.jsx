import React, {useState, useEffect} from 'react';
import {withAppWrap, withMotionWrap} from '../../HOC';
import {motion, useReducedMotion} from 'framer-motion';
import './About.scss';

import { urlFor, client } from '../../Api/sanity';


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

            <div className="app__profiles">
                {
                    abouts.map((t, i)=>(
                        <motion.div
                            key={t.title}
                            initial="hidden"
                            whileInView="visible"
                            viewport={{ once: true, amount: 0.2 }}
                            variants={getRevealItemVariants(shouldReduceMotion)}
                            whileHover={{scale: 1.02, y: -4}}
                            transition={{duration: 0.3, type: 'tween'}}
                            className="app__profile-item"
                        >
                            {t.image && (
                                <img
                                    src={urlFor(t.image).url()}
                                    alt={t.title}
                                ></img>
                            )}
                            {/* h4, not h2 - matches the sitewide convention for
                                card/item titles at this semantic level (Work.jsx's
                                project title, Testimonial.jsx's name, both
                                h4.bold-text). The section's own heading above
                                ("I know that Good Design...") is already the page's
                                h2; giving every card title the same h2 tag produced
                                multiple same-level headings in the document outline
                                even though they're visually a smaller, subordinate
                                heading (bold-text, 16px) than the section title
                                (head-text, 48px). */}
                            <h4
                                className="bold-text"
                                style={{marginTop: 20}}
                            >
                                {t.title}
                            </h4>
                            <p
                                className="p-text"
                                style={{marginTop: 10}}
                            >
                                {t.description}
                            </p>
                        </motion.div>
                    ))
                }
            </div>
        </>
    );
};

export default withAppWrap(withMotionWrap(About, 'app__about'), 'about', 'about-container', classNames);
