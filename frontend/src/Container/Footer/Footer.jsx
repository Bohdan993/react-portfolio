import React, {useState} from 'react';

import {images} from '../../Constants';
import {withAppWrap, withMotionWrap} from '../../HOC';

import './Footer.scss';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const Footer = () => {
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        message: ''
    });
    const [isFormSubmitted, setIsFormSubmitted] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const { email, name, message} = formData;
    const handleChangeInput = (e) => {
        const {name, value} = e.target;

        setFormData({...formData, [name]: value})
    }

    const validateForm = () => {
        if (!name.trim() || !email.trim() || !message.trim()) {
            return 'Please fill in your name, email, and message.';
        }

        if (!EMAIL_REGEX.test(email.trim())) {
            return 'Please provide a valid email address.';
        }

        return '';
    }

    const handleSubmit = (e) => {
        if (loading) {
            return;
        }

        const validationError = validateForm();

        if (validationError) {
            setError(validationError);
            return;
        }

        setError('');
        setLoading(true);

        fetch('/api/contact', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({name, email, message})
        })
        .then(async (response) => {
            const data = await response.json().catch(() => ({}));

            if (!response.ok || !data.success) {
                throw new Error(data.error || 'Something went wrong. Please try again later.');
            }

            setLoading(false);
            setIsFormSubmitted(true);
        })
        .catch((submitError) => {
            setLoading(false);
            setError(submitError.message || 'Something went wrong. Please try again later.');
        })
    }

    return (
        <>
            <h2 className="head-text">My <span className="variant-2">contacts</span></h2>
            <div className="flex justify-evenly items-center flex-wrap w-3/5 mt-16 mx-8 mb-8 max-[768px]:w-full">
                <div className="flex flex-row justify-start items-center min-w-[290px] my-4 p-4 rounded-md cursor-pointer bg-surface-secondary border border-lightGray transition-[box-shadow,transform] duration-base ease-standard hover:shadow-hover hover:translate-y-lift-sm max-[450px]:w-full">
                    <img className="w-10 h-10 mx-[0.7rem]" src={images.email} alt="email"/>
                    <a href="mailto:bohdan1trush@gmail.com" className="app__footer-link p-text no-underline font-semibold">
                        bohdan1trush@gmail.com
                    </a>
                </div>
                <div className="flex flex-row justify-start items-center min-w-[290px] my-4 p-4 rounded-md cursor-pointer bg-surface-secondary border border-lightGray transition-[box-shadow,transform] duration-base ease-standard hover:shadow-hover hover:translate-y-lift-sm max-[450px]:w-full">
                    <img className="w-10 h-10 mx-[0.7rem]" src={images.mobile} alt="mobile"/>
                    <a href="tel:+380974140212" className="app__footer-link p-text no-underline font-semibold">
                        +38 (097) 414-02-12
                    </a>
                </div>
            </div>
            {!isFormSubmitted ? (
                <div className="app__flex flex-col w-3/5 my-4 mx-8 max-[768px]:w-full max-[768px]:mx-0">
                    <div className="app__flex w-full my-3 rounded-md cursor-pointer bg-primary transition-shadow duration-base ease-standard hover:shadow-hover">
                        <input className="app__footer-input p-text w-full p-[0.95rem] border-none rounded-md bg-primary font-base text-black" type="text" placeholder="Your Name" name="name" value={name} onChange={handleChangeInput}/>
                    </div>
                    <div className="app__flex w-full my-3 rounded-md cursor-pointer bg-primary transition-shadow duration-base ease-standard hover:shadow-hover">
                        <input className="app__footer-input p-text w-full p-[0.95rem] border-none rounded-md bg-primary font-base text-black" type="email" placeholder="Your Email" name="email" value={email} onChange={handleChangeInput}/>
                    </div>
                    <div className="w-full my-3 rounded-md cursor-pointer bg-primary transition-shadow duration-base ease-standard hover:shadow-hover">
                        <textarea
                            className="app__footer-input p-text w-full p-[0.95rem] border-none rounded-md bg-primary font-base text-black h-[170px]"
                            placeholder="Your Message"
                            value={message}
                            name="message"
                            onChange={handleChangeInput}
                        ></textarea>
                    </div>
                    {error && (
                        <p className="p-text text-danger font-semibold mt-2">{error}</p>
                    )}
                    <button
                        type="button"
                        aria-disabled={loading}
                        className="app__footer-submit-btn p-text font-base font-semibold text-gray bg-primary border-none rounded-md py-4 px-8 mt-8 cursor-pointer transition-[background-color,color] duration-base ease-standard hover:bg-secondary-hover hover:text-black aria-disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:hover:bg-primary aria-disabled:hover:text-gray"
                        onClick={handleSubmit}
                    >
                        {loading ? 'Sending...' : 'Send Message'}
                    </button>
                </div>
            ) : (
                <div>
                    <h3 className="head-text">
                        Thank you for getting in touch!
                    </h3>
                </div>
            )}

        </>
    );
};

export default withAppWrap(withMotionWrap(Footer, 'flex-1 w-full flex-col'), 'footer', 'bg-secondary');
