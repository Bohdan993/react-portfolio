import React from 'react';

const Navigation = ({active}) => {
    return (
        <div className="app__navigation">
                {['home', 'about', 'work', 'skills', 'testimonial','footer'].map((item, i)=>(
                        <a
                            href={`#${item}`}
                            key={item + i}
                            className="app__navigation-dot"
                            style={active===item ? {backgroundColor: '#0cd448'} : {}} 
                        >
                        </a>
                ))}
        </div>
    );
};

export default Navigation;