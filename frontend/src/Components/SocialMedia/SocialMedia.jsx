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
    // Single source of truth for the disabled state: drives both the button's
    // aria-disabled and the parent div's guard class below, so the two can
    // never drift out of sync (the parent div is what actually renders the
    // hover feedback in App.scss, and plain CSS can't reach it from the
    // child's [aria-disabled] without a class hook here).
    const isDisabled = true;

    return (
        <div className='app__social'>
            <div className={isDisabled ? 'app__social-icon--disabled' : undefined}>
                <button type="button" className="app__social-btn" aria-disabled={isDisabled} onClick={noop}>
                    <FaFacebook></FaFacebook>
                </button>
            </div>
            <div className={isDisabled ? 'app__social-icon--disabled' : undefined}>
                <button type="button" className="app__social-btn" aria-disabled={isDisabled} onClick={noop}>
                    <BsInstagram></BsInstagram>
                </button>
            </div>
            <div className={isDisabled ? 'app__social-icon--disabled' : undefined}>
                <button type="button" className="app__social-btn" aria-disabled={isDisabled} onClick={noop}>
                    <BsTwitter></BsTwitter>
                </button>
            </div>
        </div>
    );
};

export default SocialMedia;