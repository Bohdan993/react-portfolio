// Vercel serverless function — POST /api/contact
//
// Receives two kinds of submission from the site:
//   - "message" (default): the contact form — { name, email, message }
//   - "audit": the free site-check offer — { kind: "audit", siteUrl, contact }
//
// Each submission goes to up to three channels at once:
//   1. Sanity  — a `contact` document (backup / history)            needs SANITY_WRITE_TOKEN
//   2. Email   — via Resend                                         needs RESEND_API_KEY
//   3. Telegram — a bot message to the owner's chat                  needs TELEGRAM_BOT_TOKEN + TELEGRAM_CHAT_ID
// A channel whose variables are not set is skipped. The visitor gets success when at least one
// channel really took the submission, and an error only when none did, so one broken channel
// never loses a message silently. See frontend/api/README.md for setup.
//
// Variables are set in Vercel → Project Settings → Environment Variables, never in frontend/.env.
// CommonJS (module.exports) to match frontend/package.json, which does not set "type": "module".

const sanityClient = require('@sanity/client');

const SANITY_PROJECT_ID = 'l60w9avc';
const SANITY_DATASET = 'production';
const SANITY_API_VERSION = '2022-02-01';

// Matches the address rendered in the contact section in Footer.jsx — keep in sync with it.
const NOTIFICATION_RECIPIENT = 'bohdan1trush@gmail.com';

// Resend's shared sandbox sender works without domain verification, but it only delivers to the
// email address the Resend account was created with. Swap for a verified-domain sender later.
const NOTIFICATION_SENDER = 'Portfolio Contact Form <onboarding@resend.dev>';

const TELEGRAM_API = 'https://api.telegram.org';
// Telegram rejects messages over 4096 characters.
const TELEGRAM_MAX_LENGTH = 4000;

const MAX_LENGTH = { name: 100, email: 254, message: 5000, siteUrl: 2048, contact: 254 };

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^\+?[\d\s().-]{7,20}$/;
const TELEGRAM_HANDLE_REGEX = /^@[A-Za-z0-9_]{5,32}$/;

const CHANNEL_SENT = 'sent';
const CHANNEL_SKIPPED = 'skipped';

const asTrimmedString = (value) => (typeof value === 'string' ? value.trim() : '');

const tooLong = (data) => Object.entries(data).some(([field, value]) => value.length > MAX_LENGTH[field]);

function validateMessage(body) {
    const data = {
        name: asTrimmedString(body.name),
        email: asTrimmedString(body.email),
        message: asTrimmedString(body.message),
    };

    if (!data.name || !data.email || !data.message) {
        return { valid: false, error: 'Name, email, and message are all required.' };
    }
    if (!EMAIL_REGEX.test(data.email)) {
        return { valid: false, error: 'Please provide a valid email address.' };
    }
    if (tooLong(data)) {
        return { valid: false, error: 'Your message is too long.' };
    }
    return { valid: true, data: { kind: 'message', ...data } };
}

// Accepts "example.com" as well as "https://example.com"; only http(s) addresses with a dot in the
// host name pass.
function normalizeSiteUrl(raw) {
    const withScheme = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    try {
        const url = new URL(withScheme);
        return url.hostname.includes('.') ? url.href : null;
    } catch {
        return null;
    }
}

const isReachableContact = (contact) =>
    EMAIL_REGEX.test(contact) || PHONE_REGEX.test(contact) || TELEGRAM_HANDLE_REGEX.test(contact);

function validateAudit(body) {
    const rawSiteUrl = asTrimmedString(body.siteUrl);
    const contact = asTrimmedString(body.contact);

    if (!rawSiteUrl || !contact) {
        return { valid: false, error: 'Please enter your site address and how to reach you.' };
    }
    if (tooLong({ siteUrl: rawSiteUrl, contact })) {
        return { valid: false, error: 'One of the fields is too long.' };
    }
    const siteUrl = normalizeSiteUrl(rawSiteUrl);
    if (!siteUrl) {
        return { valid: false, error: 'Please enter a valid site address.' };
    }
    if (!isReachableContact(contact)) {
        return { valid: false, error: 'Please enter a phone number, email or Telegram username.' };
    }
    return { valid: true, data: { kind: 'audit', siteUrl, contact } };
}

function validateSubmission(body) {
    return body.kind === 'audit' ? validateAudit(body) : validateMessage(body);
}

// One plain-text rendering shared by the email and Telegram channels.
function formatNotification(submission) {
    if (submission.kind === 'audit') {
        return {
            subject: `Free site check request: ${submission.siteUrl}`,
            text: `New free site check request:\n\nSite: ${submission.siteUrl}\nContact: ${submission.contact}`,
        };
    }
    return {
        subject: `New portfolio contact message from ${submission.name}`,
        text: `New message from the portfolio contact form:\n\nName: ${submission.name}\nEmail: ${submission.email}\n\nMessage:\n${submission.message}`,
    };
}

function toSanityDocument(submission) {
    if (submission.kind === 'audit') {
        return { _type: 'contact', kind: 'audit', siteUrl: submission.siteUrl, contact: submission.contact };
    }
    const { name, email, message } = submission;
    return { _type: 'contact', name, email, message };
}

async function saveToSanity(submission) {
    if (!process.env.SANITY_WRITE_TOKEN) return CHANNEL_SKIPPED;

    const client = sanityClient({
        projectId: SANITY_PROJECT_ID,
        dataset: SANITY_DATASET,
        apiVersion: SANITY_API_VERSION,
        useCdn: false,
        token: process.env.SANITY_WRITE_TOKEN,
    });
    await client.create(toSanityDocument(submission));
    return CHANNEL_SENT;
}

function replyToAddress(submission) {
    if (submission.kind === 'audit') return EMAIL_REGEX.test(submission.contact) ? submission.contact : undefined;
    return submission.email;
}

async function sendEmail(submission) {
    if (!process.env.RESEND_API_KEY) return CHANNEL_SKIPPED;

    const { subject, text } = formatNotification(submission);
    const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        },
        body: JSON.stringify({
            from: NOTIFICATION_SENDER,
            to: [NOTIFICATION_RECIPIENT],
            reply_to: replyToAddress(submission),
            subject,
            text,
        }),
    });
    if (!response.ok) {
        const errorBody = await response.text().catch(() => '');
        throw new Error(`Resend responded ${response.status}: ${errorBody}`);
    }
    return CHANNEL_SENT;
}

async function sendTelegram(submission) {
    const token = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHAT_ID;
    if (!token || !chatId) return CHANNEL_SKIPPED;

    const { text } = formatNotification(submission);
    // Plain text (no parse_mode), so nothing the visitor typed can break the formatting.
    const response = await fetch(`${TELEGRAM_API}/bot${token}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            chat_id: chatId,
            text: text.slice(0, TELEGRAM_MAX_LENGTH),
            disable_web_page_preview: true,
        }),
    });
    if (!response.ok) {
        // Telegram's error body is a short description ("chat not found"); the token is only in the URL.
        const errorBody = await response.text().catch(() => '');
        throw new Error(`Telegram responded ${response.status}: ${errorBody}`);
    }
    return CHANNEL_SENT;
}

const CHANNELS = [
    ['sanity', saveToSanity],
    ['email', sendEmail],
    ['telegram', sendTelegram],
];

// Runs every channel; returns true when at least one really delivered. Logs channel names and
// errors only — never the visitor's details, never tokens.
async function deliver(submission) {
    const results = await Promise.allSettled(CHANNELS.map(([, send]) => send(submission)));
    results.forEach((result, index) => {
        if (result.status === 'rejected') {
            console.error(`Contact channel "${CHANNELS[index][0]}" failed: ${result.reason && result.reason.message}`);
        }
    });
    const deliveredCount = results.filter((result) => result.status === 'fulfilled' && result.value === CHANNEL_SENT).length;
    if (deliveredCount === 0) console.error('Contact submission was not delivered by any channel');
    return deliveredCount > 0;
}

module.exports = async (req, res) => {
    if (req.method !== 'POST') {
        res.setHeader('Allow', 'POST');
        return res.status(405).json({ success: false, error: 'Method not allowed' });
    }

    const validation = validateSubmission(req.body || {});
    if (!validation.valid) {
        return res.status(400).json({ success: false, error: validation.error });
    }

    const delivered = await deliver(validation.data);
    if (!delivered) {
        return res.status(500).json({ success: false, error: 'Could not send your message. Please try again later.' });
    }
    return res.status(200).json({ success: true });
};
