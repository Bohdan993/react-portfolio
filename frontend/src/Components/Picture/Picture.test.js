import React from 'react';
import '@testing-library/jest-dom';
import { render } from '@testing-library/react';

// Chain mock shaped like the real builder: urlFor(img).width(w).url() for the
// fallback and urlFor(img).width(w).format(f).url() for the forced format.
vi.mock('../../Api/sanity', () => ({
    urlFor: vi.fn(),
}));

// eslint-disable-next-line import/first
import { urlFor } from '../../Api/sanity';
// eslint-disable-next-line import/first
import Picture from './Picture';
// eslint-disable-next-line import/first
import buildSrcSet from './buildSrcSet';

const image = { asset: { _ref: 'image-abc-1200x800-jpg' } };

// The repo's Vitest config resets mocks between tests, so urlFor is re-armed
// here (the vi.mock factory only runs once).
beforeEach(() => {
    urlFor.mockImplementation((source) => (source ? {
        width: (w) => ({
            url: () => `https://cdn.test/img?w=${w}`,
            format: (f) => ({ url: () => `https://cdn.test/img?w=${w}&fm=${f}` }),
        }),
    } : null));
});

const renderPicture = (props = {}) => {
    const { container } = render(<Picture image={image} alt="A cat" {...props} />);
    return {
        picture: container.querySelector('picture'),
        source: container.querySelector('picture > source'),
        img: container.querySelector('picture > img'),
        container,
    };
};

describe('buildSrcSet', () => {
    test('joins one "<url> <width>w" candidate per width', () => {
        expect(buildSrcSet(image, [100, 200])).toBe(
            'https://cdn.test/img?w=100 100w, https://cdn.test/img?w=200 200w',
        );
    });

    test('forces the requested format on every candidate', () => {
        expect(buildSrcSet(image, [100, 200], 'webp')).toBe(
            'https://cdn.test/img?w=100&fm=webp 100w, https://cdn.test/img?w=200&fm=webp 200w',
        );
    });
});

describe('Picture', () => {
    test('renders the webp <source> before the <img> fallback', () => {
        const { picture, source, img } = renderPicture();

        expect(picture.firstElementChild).toBe(source);
        expect(picture.lastElementChild).toBe(img);
        expect(source).toHaveAttribute('type', 'image/webp');
    });

    test('builds the webp srcset from the default widths', () => {
        const { source } = renderPicture();

        expect(source).toHaveAttribute('srcset', [
            'https://cdn.test/img?w=400&fm=webp 400w',
            'https://cdn.test/img?w=800&fm=webp 800w',
            'https://cdn.test/img?w=1200&fm=webp 1200w',
        ].join(', '));
    });

    test('builds the fallback srcset from the same widths without forcing a format', () => {
        const { img } = renderPicture({ widths: [300, 600] });

        expect(img).toHaveAttribute('srcset', 'https://cdn.test/img?w=300 300w, https://cdn.test/img?w=600 600w');
        expect(img.getAttribute('srcset')).not.toContain('fm=webp');
    });

    test('uses the middle width for the plain src', () => {
        const { img } = renderPicture();

        expect(img).toHaveAttribute('src', 'https://cdn.test/img?w=800');
    });

    test('forwards sizes to both the <source> and the <img>', () => {
        const { source, img } = renderPicture({ sizes: '(min-width: 768px) 50vw, 100vw' });

        expect(source).toHaveAttribute('sizes', '(min-width: 768px) 50vw, 100vw');
        expect(img).toHaveAttribute('sizes', '(min-width: 768px) 50vw, 100vw');
    });

    test('renders the alt text on the <img>', () => {
        const { img } = renderPicture({ alt: 'Portrait of Bohdan' });

        expect(img).toHaveAttribute('alt', 'Portrait of Bohdan');
    });

    test('keeps an empty alt for decorative images', () => {
        const { img } = renderPicture({ alt: '' });

        expect(img).toHaveAttribute('alt', '');
    });

    test('applies className to the <img> and pictureClassName to the <picture>', () => {
        const { picture, img } = renderPicture({ className: 'h-full object-cover', pictureClassName: 'block' });

        expect(img).toHaveClass('h-full', 'object-cover');
        expect(picture).toHaveClass('block');
        expect(picture).not.toHaveClass('h-full');
    });

    test('defaults the <picture> to display:contents', () => {
        const { picture } = renderPicture();

        expect(picture).toHaveClass('contents');
    });

    test('forwards loading, width, height and aria-hidden to the <img>', () => {
        const { img } = renderPicture({ loading: 'lazy', width: 528, height: 658, 'aria-hidden': 'true' });

        expect(img).toHaveAttribute('loading', 'lazy');
        expect(img).toHaveAttribute('width', '528');
        expect(img).toHaveAttribute('height', '658');
        expect(img).toHaveAttribute('aria-hidden', 'true');
    });

    test('does not set loading unless the caller asks for it', () => {
        const { img } = renderPicture();

        expect(img).not.toHaveAttribute('loading');
    });

    test('writes fetchPriority as the lowercase fetchpriority attribute', () => {
        const { img } = renderPicture({ fetchPriority: 'high' });

        expect(img).toHaveAttribute('fetchpriority', 'high');
    });

    test('defaults decoding to async', () => {
        const { img } = renderPicture();

        expect(img).toHaveAttribute('decoding', 'async');
    });

    test('lets the caller override decoding', () => {
        const { img } = renderPicture({ decoding: 'sync' });

        expect(img).toHaveAttribute('decoding', 'sync');
    });

    test('renders nothing when image is falsy', () => {
        const { container } = render(<Picture image={null} alt="x" />);

        expect(container).toBeEmptyDOMElement();
    });
});
