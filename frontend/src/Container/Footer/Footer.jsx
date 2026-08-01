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
            <div className="app__footer-cards">
                <div className="app__footer-card">
                    <img src={images.email} alt="email"/>
                    <a href="mailto:bohdan1trush@gmail.com" className="p-text">
                        bohdan1trush@gmail.com
                    </a>
                </div>
                <div className="app__footer-card">
                    <img src={images.mobile} alt="mobile"/>
                    <a href="tel:+38 (097) 414-02-12" className="p-text">
                        +38 (097) 414-02-12
                    </a>
                </div>
            </div>
            {!isFormSubmitted ? (
                <div className="app__footer-form app__flex">
                    <div className="app__flex">
                        <input className="p-text" type="text" placeholder="Your Name" name="name" value={name} onChange={handleChangeInput}/>
                    </div>
                    <div className="app__flex">
                        <input className="p-text" type="email" placeholder="Your Email" name="email" value={email} onChange={handleChangeInput}/>
                    </div>
                    <div>
                        <textarea
                            className="p-text"
                            placeholder="Your Message"
                            value={message}
                            name="message"
                            onChange={handleChangeInput}
                        ></textarea>
                    </div>
                    {error && (
                        <p className="p-text app__footer-form-error">{error}</p>
                    )}
                    <button type="button" aria-disabled={loading} className="p-text" onClick={handleSubmit}>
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

export default withAppWrap(withMotionWrap(Footer, 'app__footer'), 'footer', 'footer-container');