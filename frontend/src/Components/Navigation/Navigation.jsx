import React from 'react';

// Must match App.jsx's actual render order (Header -> Work -> About -> Skills
// -> Testimonial -> Footer) and its SECTION_IDS constant, so scrolling down
// lights dots in a strictly increasing sequence (Round 4b fix - this list
// previously read 'home, about, work, ...', out of step with the real DOM
// order, causing the active dot to jump backward mid-scroll).
const SECTION_IDS = ['home', 'work', 'about', 'skills', 'testimonial', 'footer'];

const Navigation = ({active}) => {
    return (
        <div className="app__navigation">
                {SECTION_IDS.map((item, i)=>{
                    const isActive = active === item;
                    return (
                        <a
                            href={`#${item}`}
                            key={item + i}
                            className={`app__navigation-dot${isActive ? ' app__navigation-dot--active' : ''}`}
                            aria-current={isActive ? 'page' : undefined}
                        >
                        </a>
                    );
                })}
        </div>
    );
};

export default Navigation;