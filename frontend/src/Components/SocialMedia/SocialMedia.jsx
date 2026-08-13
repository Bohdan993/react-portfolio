import React from 'react';
import {FaGithub, FaLinkedin} from 'react-icons/fa';

// Only real, verified profile URLs are linked here. A third (Upwork) icon
// was considered per the design brief, but no verified Upwork profile URL
// was supplied, so it is intentionally omitted rather than guessed.
const SocialMedia = () => {
    return (
        <div className='app__social'>
            <div>
                <a
                    className="app__social-btn"
                    href="https://github.com/bohdan993"
                    target="_blank"
                    rel="noreferrer"
                    aria-label="GitHub"
                >
                    <FaGithub></FaGithub>
                </a>
            </div>
            <div>
                <a
                    className="app__social-btn"
                    href="https://www.linkedin.com/in/bohdan-trush-2a677620a/"
                    target="_blank"
                    rel="noreferrer"
                    aria-label="LinkedIn"
                >
                    <FaLinkedin></FaLinkedin>
                </a>
            </div>
        </div>
    );
};

export default SocialMedia;
