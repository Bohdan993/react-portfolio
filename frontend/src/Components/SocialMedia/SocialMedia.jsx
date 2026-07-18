import React from 'react';
import {BsInstagram, BsTwitter} from 'react-icons/bs';
import {FaFacebook} from 'react-icons/fa';

// TODO(owner): placeholder hrefs — no real Facebook/Instagram/Twitter profile
// URLs exist anywhere in this codebase (Constants, Footer, backend schemas were
// all searched). Replace "#" below with the actual profile URLs.
const SocialMedia = () => {
    return (
        <div className='app__social'>
            <div>
                <a href="#" target="_blank" rel="noreferrer">
                    <FaFacebook></FaFacebook>
                </a>
            </div>
            <div>
                <a href="#" target="_blank" rel="noreferrer">
                    <BsInstagram></BsInstagram>
                </a>
            </div>
            <div>
                <a href="#" target="_blank" rel="noreferrer">
                    <BsTwitter></BsTwitter>
                </a>
            </div>
        </div>
    );
};

export default SocialMedia;