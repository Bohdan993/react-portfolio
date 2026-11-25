// Unit tests for the /api/contact Vercel serverless function.
//
// @sanity/client and the global `fetch` (used for the Resend HTTP call) are both mocked so these
// tests never hit a real network/Sanity project. The Vercel handler signature is just a plain
// `(req, res)` function, so req/res are hand-rolled mocks — no framework needed.

jest.mock('@sanity/client', () => jest.fn());

const sanityClient = require('@sanity/client');
const handler = require('./contact');

function createReq({ method = 'POST', body = {} } = {}) {
    return { method, body };
}

function createRes() {
    const res = {};
    res.setHeader = jest.fn().mockReturnValue(res);
    res.status = jest.fn().mockReturnValue(res);
    res.json = jest.fn().mockReturnValue(res);
    return res;
}

const VALID_PAYLOAD = {
    name: 'Jane Doe',
    email: 'jane@example.com',
    message: 'Hello, I would like to get in touch.',
};

describe('POST /api/contact', () => {
    let originalEnv;
    let mockCreate;

    beforeEach(() => {
        originalEnv = { ...process.env };
        process.env.SANITY_WRITE_TOKEN = 'test-sanity-write-token';
        process.env.RESEND_API_KEY = 'test-resend-api-key';

        mockCreate = jest.fn().mockResolvedValue({ _id: 'contact-123' });
        sanityClient.mockReturnValue({ create: mockCreate });

        global.fetch = jest.fn().mockResolvedValue({
            ok: true,
            status: 200,
            text: jest.fn().mockResolvedValue(''),
        });
    });

    afterEach(() => {
        process.env = originalEnv;
        jest.clearAllMocks();
        delete global.fetch;
    });

    test('valid submission writes to Sanity with the correct shape and returns 200', async () => {
        const req = createReq({ body: VALID_PAYLOAD });
        const res = createRes();

        await handler(req, res);

        expect(sanityClient).toHaveBeenCalledWith(
            expect.objectContaining({
                projectId: 'l60w9avc',
                dataset: 'production',
                useCdn: false,
                token: 'test-sanity-write-token',
            })
        );
        expect(mockCreate).toHaveBeenCalledWith({
            _type: 'contact',
            name: 'Jane Doe',
            email: 'jane@example.com',
            message: 'Hello, I would like to get in touch.',
        });
        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith({ success: true });
    });

    test.each([
        ['name', { ...VALID_PAYLOAD, name: '' }],
        ['email', { ...VALID_PAYLOAD, email: '' }],
        ['message', { ...VALID_PAYLOAD, message: '' }],
        ['name (whitespace only)', { ...VALID_PAYLOAD, name: '   ' }],
    ])('missing/blank %s returns 400 with a message and does not write to Sanity', async (_label, body) => {
        const req = createReq({ body });
        const res = createRes();

        await handler(req, res);

        expect(res.status).toHaveBeenCalledWith(400);
        expect(res.json).toHaveBeenCalledWith({
            success: false,
            error: 'Name, email, and message are all required.',
        });
        expect(mockCreate).not.toHaveBeenCalled();
    });

    test('malformed email returns 400 with a validation message', async () => {
        const req = createReq({ body: { ...VALID_PAYLOAD, email: 'not-an-email' } });
        const res = createRes();

        await handler(req, res);

        expect(res.status).toHaveBeenCalledWith(400);
        expect(res.json).toHaveBeenCalledWith({
            success: false,
            error: 'Please provide a valid email address.',
        });
        expect(mockCreate).not.toHaveBeenCalled();
    });

    test('non-POST method returns 405 and does not attempt a Sanity write', async () => {
        const req = createReq({ method: 'GET' });
        const res = createRes();

        await handler(req, res);

        expect(res.setHeader).toHaveBeenCalledWith('Allow', 'POST');
        expect(res.status).toHaveBeenCalledWith(405);
        expect(res.json).toHaveBeenCalledWith({ success: false, error: 'Method not allowed' });
        expect(sanityClient).not.toHaveBeenCalled();
        expect(mockCreate).not.toHaveBeenCalled();
    });


    test('fails with 500 only when no channel delivers, without leaking SANITY_WRITE_TOKEN', async () => {
        const secretToken = process.env.SANITY_WRITE_TOKEN;
        mockCreate.mockRejectedValue(new Error(`Unauthorized - token ${secretToken} rejected by Sanity`));
        global.fetch.mockRejectedValue(new Error('network error contacting Resend'));

        const res = createRes();
        await handler(createReq({ body: VALID_PAYLOAD }), res);

        expect(res.status).toHaveBeenCalledWith(500);
        const jsonBody = res.json.mock.calls[0][0];
        expect(JSON.stringify(jsonBody)).not.toContain(secretToken);
        expect(jsonBody).toEqual({ success: false, error: 'Could not send your message. Please try again later.' });
    });

    test('a Sanity failure still succeeds when the email is delivered', async () => {
        mockCreate.mockRejectedValue(new Error('Sanity is down'));

        const res = createRes();
        await handler(createReq({ body: VALID_PAYLOAD }), res);

        expect(global.fetch).toHaveBeenCalledWith('https://api.resend.com/emails', expect.anything());
        expect(res.status).toHaveBeenCalledWith(200);
    });

    test('an email failure still succeeds when the Sanity write worked', async () => {
        global.fetch.mockResolvedValue({ ok: false, status: 422, text: jest.fn().mockResolvedValue('invalid sender') });

        const res = createRes();
        await handler(createReq({ body: VALID_PAYLOAD }), res);

        expect(mockCreate).toHaveBeenCalledTimes(1);
        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith({ success: true });
    });

    test('fails with 500 when no channel is configured at all', async () => {
        delete process.env.SANITY_WRITE_TOKEN;
        delete process.env.RESEND_API_KEY;

        const res = createRes();
        await handler(createReq({ body: VALID_PAYLOAD }), res);

        expect(global.fetch).not.toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(500);
    });

    describe('Telegram channel', () => {
        const telegramCall = () => global.fetch.mock.calls.find(([url]) => url.startsWith('https://api.telegram.org/'));

        beforeEach(() => {
            process.env.TELEGRAM_BOT_TOKEN = '123:test-bot-token';
            process.env.TELEGRAM_CHAT_ID = '42';
        });

        test('sends the message as plain text to the configured chat', async () => {
            const res = createRes();
            await handler(createReq({ body: VALID_PAYLOAD }), res);

            const [url, options] = telegramCall();
            expect(url).toBe('https://api.telegram.org/bot123:test-bot-token/sendMessage');
            const body = JSON.parse(options.body);
            expect(body.chat_id).toBe('42');
            expect(body.parse_mode).toBeUndefined();
            expect(body.text).toContain('Name: Jane Doe');
            expect(body.text).toContain('Hello, I would like to get in touch.');
            expect(res.status).toHaveBeenCalledWith(200);
        });

        test('alone is enough to deliver when Sanity and email are not configured', async () => {
            delete process.env.SANITY_WRITE_TOKEN;
            delete process.env.RESEND_API_KEY;

            const res = createRes();
            await handler(createReq({ body: VALID_PAYLOAD }), res);

            expect(global.fetch).toHaveBeenCalledTimes(1);
            expect(res.status).toHaveBeenCalledWith(200);
        });

        test('is skipped when the chat id is missing', async () => {
            delete process.env.TELEGRAM_CHAT_ID;

            await handler(createReq({ body: VALID_PAYLOAD }), createRes());

            expect(telegramCall()).toBeUndefined();
        });

        test('cuts very long messages to fit Telegram\'s limit', async () => {
            await handler(createReq({ body: { ...VALID_PAYLOAD, message: 'x'.repeat(5000) } }), createRes());

            expect(JSON.parse(telegramCall()[1].body).text.length).toBeLessThanOrEqual(4000);
        });
    });

    describe('free site check (kind: "audit")', () => {
        const AUDIT = { kind: 'audit', siteUrl: 'example.com', contact: '+380 97 000 0000' };

        test('saves the request with a normalized https URL and notifies by email', async () => {
            const res = createRes();
            await handler(createReq({ body: AUDIT }), res);

            expect(mockCreate).toHaveBeenCalledWith({
                _type: 'contact',
                kind: 'audit',
                siteUrl: 'https://example.com/',
                contact: '+380 97 000 0000',
            });
            const email = JSON.parse(global.fetch.mock.calls[0][1].body);
            expect(email.subject).toBe('Free site check request: https://example.com/');
            expect(email.reply_to).toBeUndefined();
            expect(res.status).toHaveBeenCalledWith(200);
        });

        test('replies to the visitor when the contact is an email', async () => {
            await handler(createReq({ body: { ...AUDIT, contact: 'owner@shop.com' } }), createRes());

            expect(JSON.parse(global.fetch.mock.calls[0][1].body).reply_to).toBe('owner@shop.com');
        });

        test('accepts a Telegram username as the contact', async () => {
            const res = createRes();
            await handler(createReq({ body: { ...AUDIT, contact: '@shop_owner' } }), res);

            expect(res.status).toHaveBeenCalledWith(200);
        });

        test.each([
            ['missing site', { ...AUDIT, siteUrl: ' ' }, 'Please enter your site address and how to reach you.'],
            ['missing contact', { ...AUDIT, contact: '' }, 'Please enter your site address and how to reach you.'],
            ['host without a dot', { ...AUDIT, siteUrl: 'localhost' }, 'Please enter a valid site address.'],
            ['non-http scheme', { ...AUDIT, siteUrl: 'ftp://example.com' }, 'Please enter a valid site address.'],
            ['unreachable contact', { ...AUDIT, contact: 'call me' }, 'Please enter a phone number, email or Telegram username.'],
        ])('rejects a %s with 400 and writes nothing', async (_label, body, error) => {
            const res = createRes();
            await handler(createReq({ body }), res);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({ success: false, error });
            expect(mockCreate).not.toHaveBeenCalled();
            expect(global.fetch).not.toHaveBeenCalled();
        });
    });

    test('rejects an over-long contact message with 400', async () => {
        const res = createRes();
        await handler(createReq({ body: { ...VALID_PAYLOAD, message: 'x'.repeat(5001) } }), res);

        expect(res.status).toHaveBeenCalledWith(400);
        expect(mockCreate).not.toHaveBeenCalled();
    });
});
