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

    test('Sanity write failure returns 500 without leaking SANITY_WRITE_TOKEN in the response body', async () => {
        const secretToken = process.env.SANITY_WRITE_TOKEN;
        mockCreate.mockRejectedValue(new Error(`Unauthorized - token ${secretToken} rejected by Sanity`));

        const req = createReq({ body: VALID_PAYLOAD });
        const res = createRes();

        await handler(req, res);

        expect(res.status).toHaveBeenCalledWith(500);
        const jsonBody = res.json.mock.calls[0][0];
        expect(JSON.stringify(jsonBody)).not.toContain(secretToken);
        expect(jsonBody).toEqual({
            success: false,
            error: 'Could not save your message. Please try again later.',
        });
    });

    test('Resend rejecting does not fail the response — the Sanity write already succeeded', async () => {
        global.fetch.mockRejectedValue(new Error('network error contacting Resend'));

        const req = createReq({ body: VALID_PAYLOAD });
        const res = createRes();

        await handler(req, res);

        expect(mockCreate).toHaveBeenCalledTimes(1);
        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith({ success: true });
    });

    test('Resend responding with a non-ok status does not fail the response', async () => {
        global.fetch.mockResolvedValue({
            ok: false,
            status: 422,
            text: jest.fn().mockResolvedValue('{"message":"invalid sender"}'),
        });

        const req = createReq({ body: VALID_PAYLOAD });
        const res = createRes();

        await handler(req, res);

        expect(mockCreate).toHaveBeenCalledTimes(1);
        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith({ success: true });
    });
});
