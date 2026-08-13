import React, {useState, useEffect} from 'react';
import {withAppWrap, withMotionWrap} from '../../HOC';
import {motion} from 'framer-motion';
import './About.scss';

import { urlFor, client } from '../../Api/sanity';


const classNames = [
    ['circle-2', 'circle-position-3', 'circle-type-1'],
    ['circle-2', 'circle-position-4', 'circle-type-3'],
    ['circle-3', 'circle-position-6', 'circle-type-5'],
]


const About = () => {

    const initialState = {
        data: [],
        error: null,
        loading: true
    }

    const [data, setData] = useState(initialState);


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
                            whileInView={{opacity: 1}}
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
                            <h2
                                className="bold-text"
                                style={{marginTop: 20}}
                            >
                                {t.title}
                            </h2>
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
