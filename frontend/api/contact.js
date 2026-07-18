// Vercel serverless function — POST /api/contact
//
// Replaces the old browser-side `client.create(contact)` call (which required shipping a
// Sanity write-scoped token to every visitor's browser via REACT_APP_TOKEN). This function runs
// server-side only, on Vercel's infrastructure, and reads its Sanity token from a non-
// `REACT_APP_`-prefixed environment variable so it is never bundled into the client build.
//
// Required environment variables (set in Vercel project settings -> Environment Variables,
// NOT in frontend/.env — see frontend/api/README.md):
//   SANITY_WRITE_TOKEN — Sanity API token with write access to the `contact` document type
//   RESEND_API_KEY     — Resend API key used to email a notification on new submissions
//
// CommonJS (module.exports) to match frontend/package.json, which does not set "type": "module".

const sanityClient = require('@sanity/client');

const SANITY_PROJECT_ID = 'l60w9avc';
const SANITY_DATASET = 'production';
const SANITY_API_VERSION = '2022-02-01';

// Matches the address rendered in the static contact card in Footer.jsx — keep in sync with it.
const NOTIFICATION_RECIPIENT = 'bohdan1trush@gmail.com';

// Resend's shared sandbox sender — works with no domain verification. Swap for a verified
// custom-domain address once one is set up in the Resend dashboard.
const NOTIFICATION_SENDER = 'Portfolio Contact Form <onboarding@resend.dev>';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateContactPayload(body) {
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim() : '';
    const message = typeof body.message === 'string' ? body.message.trim() : '';

    if (!name || !email || !message) {
        return { valid: false, error: 'Name, email, and message are all required.' };
    }

    if (!EMAIL_REGEX.test(email)) {
        return { valid: false, error: 'Please provide a valid email address.' };
    }

    return { valid: true, data: { name, email, message } };
}

async function saveContactToSanity({ name, email, message }) {
    if (!process.env.SANITY_WRITE_TOKEN) {
        throw new Error('SANITY_WRITE_TOKEN is not configured');
    }

    const client = sanityClient({
        projectId: SANITY_PROJECT_ID,
        dataset: SANITY_DATASET,
        apiVersion: SANITY_API_VERSION,
        useCdn: false,
        token: process.env.SANITY_WRITE_TOKEN,
    });

    return client.create({
        _type: 'contact',
        name,
        email,
        message,
    });
}

async function sendNotificationEmail({ name, email, message }) {
    if (!process.env.RESEND_API_KEY) {
        // Not configured yet — skip silently, the Sanity write already succeeded above.
        console.warn('RESEND_API_KEY is not configured; skipping contact notification email');
        return;
    }

    const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        },
        body: JSON.stringify({
            from: NOTIFICATION_SENDER,
            to: [NOTIFICATION_RECIPIENT],
            reply_to: email,
            subject: `New portfolio contact message from ${name}`,
            text: `New message from the portfolio contact form:\n\nName: ${name}\nEmail: ${email}\n\nMessage:\n${message}`,
        }),
    });

    if (!response.ok) {
        const errorBody = await response.text().catch(() => '');
        // Log status/body only — never log the submitter's message content or credentials.
        console.error(`Resend notification failed with status ${response.status}: ${errorBody}`);
    }
}

module.exports = async (req, res) => {
    if (req.method !== 'POST') {
        res.setHeader('Allow', 'POST');
        return res.status(405).json({ success: false, error: 'Method not allowed' });
    }

    const validation = validateContactPayload(req.body || {});

    if (!validation.valid) {
        return res.status(400).json({ success: false, error: validation.error });
    }

    try {
        await saveContactToSanity(validation.data);
    } catch (error) {
        console.error('Failed to save contact submission to Sanity:', error.message);
        return res.status(500).json({ success: false, error: 'Could not save your message. Please try again later.' });
    }

    // Email notification is best-effort — the submission is already durably saved in Sanity, so a
    // failure here must not turn into a 500 for the visitor.
    try {
        await sendNotificationEmail(validation.data);
    } catch (error) {
        console.error('Failed to send contact notification email:', error.message);
    }

    return res.status(200).json({ success: true });
};
