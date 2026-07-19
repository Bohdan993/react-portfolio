import React from 'react';
import {BsInstagram, BsTwitter} from 'react-icons/bs';
import {FaFacebook} from 'react-icons/fa';

// TODO(owner): placeholder hrefs — no real Facebook/Instagram/Twitter profile
// URLs exist anywhere in this codebase (Constants, Footer, backend schemas were
// all searched). Replace "#" below with the actual profile URLs.
const SocialMedia = () => {
    // No real profile URL yet, so these render as inert placeholder buttons
    // (not fake "#" links) until the owner adds the real profile URLs above.
    const noop = () => {};

    return (
        <div className='app__social'>
            <div>
                <button type="button" className="app__social-btn" aria-disabled="true" onClick={noop}>
                    <FaFacebook></FaFacebook>
                </button>
            </div>
            <div>
                <button type="button" className="app__social-btn" aria-disabled="true" onClick={noop}>
                    <BsInstagram></BsInstagram>
                </button>
            </div>
            <div>
                <button type="button" className="app__social-btn" aria-disabled="true" onClick={noop}>
                    <BsTwitter></BsTwitter>
                </button>
            </div>
        </div>
    );
};

export default SocialMedia;