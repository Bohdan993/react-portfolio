// @sanity/client throws at construction time without a projectId, and
// sanity.js builds its client on import - so the env var is stubbed before
// the module is (dynamically) imported.
const loadUrlFor = async () => {
    vi.stubEnv('VITE_PROJECT_ID', 'testproject');
    const { urlFor } = await import('./sanity');
    return urlFor;
};

const image = { asset: { _ref: 'image-abc123-800x600-png' } };

const paramsOf = (url) => new URL(url).searchParams;

afterAll(() => {
    vi.unstubAllEnvs();
});

describe('urlFor', () => {
    test('serves every image in the browser\'s preferred format, never upscaled', async () => {
        const urlFor = await loadUrlFor();

        const params = paramsOf(urlFor(image).url());

        expect(params.get('auto')).toBe('format');
        expect(params.get('fit')).toBe('max');
    });

    test('still returns a chainable builder, so call sites can size the image', async () => {
        const urlFor = await loadUrlFor();

        const params = paramsOf(urlFor(image).width(400).url());

        expect(params.get('w')).toBe('400');
        expect(params.get('auto')).toBe('format');
        expect(params.get('fit')).toBe('max');
    });

    test('returns null when there is no image', async () => {
        const urlFor = await loadUrlFor();

        expect(urlFor(undefined)).toBeNull();
    });
});
