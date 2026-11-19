import React from 'react';
import '@testing-library/jest-dom';
import { render } from '@testing-library/react';

// Records every t() call as [key, defaultValue] and echoes the key, so a
// rendered key proves the text went through t() (plain array, not vi.fn,
// because the Vitest config's `mockReset: true` wipes vi.fn history).
const { tCalls } = vi.hoisted(() => ({ tCalls: [] }));

vi.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: (key, defaultValue) => {
            tCalls.push([key, defaultValue]);
            return key;
        },
        i18n: { language: 'en', resolvedLanguage: 'en', changeLanguage: vi.fn() },
    }),
}));

// Decorative background bubbles (rendered by withAppWrap) are unrelated to
// the hero's own reveal and drive several extra framer-motion hooks.
vi.mock('../../Components/Circles', () => ({
    Circles: () => null,
}));

// Records the props each motion.div receives, so the tests can check the
// reveal configuration handed to framer-motion without running real
// IntersectionObserver / animation timing in jsdom.
const { motionDivProps } = vi.hoisted(() => ({ motionDivProps: [] }));

vi.mock('framer-motion', () => {
    const ReactLib = require('react');
    return {
        motion: {
            div: ({ children, initial, whileInView, viewport, transition, ...rest }) => {
                motionDivProps.push({ initial, whileInView, viewport, className: rest.className });
                return ReactLib.createElement('div', rest, children);
            },
        },
        useReducedMotion: vi.fn(),
    };
});

// eslint-disable-next-line import/first
import { useReducedMotion } from 'framer-motion';
// eslint-disable-next-line import/first
import Header from './Header';

// Share of the element's own area that must be on screen before framer-motion
// fires `whileInView` (its `amount` option; "some" - the default - means any
// part, "all" means the whole element).
const requiredVisibleShare = ({ amount = 'some' }) => {
    if (typeof amount === 'number') return amount;
    return amount === 'all' ? 1 : 0;
};

beforeEach(() => {
    motionDivProps.length = 0;
    tCalls.length = 0;
    useReducedMotion.mockReturnValue(false);
});

describe('Header hero reveal', () => {
    test('reveals both hero columns as soon as any part of them is on screen (e.g. at 400% zoom)', () => {
        render(<Header />);

        expect(motionDivProps).toHaveLength(2);
        motionDivProps.forEach(({ viewport }) => {
            expect(requiredVisibleShare(viewport)).toBe(0);
            expect(viewport.once).toBe(true);
        });
    });

    test('keeps the same slide-in text and fade-in portrait animations', () => {
        render(<Header />);

        const [textColumn, portraitColumn] = motionDivProps;
        expect(textColumn.initial).toEqual({ x: -24, opacity: 0 });
        expect(textColumn.whileInView).toEqual({ x: 0, opacity: 1 });
        expect(portraitColumn.initial).toEqual({ opacity: 0 });
        expect(portraitColumn.whileInView).toEqual({ opacity: 1 });
    });
});

describe('Header hero portrait (LCP image)', () => {
    test('serves the WebP from a stable, preloadable URL', () => {
        const { getByAltText } = render(<Header />);

        expect(getByAltText('header.portrait_alt')).toHaveAttribute('src', '/images/profile.webp');
    });

    test('reserves its intrinsic size so it causes no layout shift', () => {
        const { getByAltText } = render(<Header />);

        const portrait = getByAltText('header.portrait_alt');
        expect(portrait).toHaveAttribute('width', '528');
        expect(portrait).toHaveAttribute('height', '658');
    });

    test('is fetched with high priority, decoded off the main thread and never lazy-loaded', () => {
        const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
        const { getByAltText } = render(<Header />);

        const portrait = getByAltText('header.portrait_alt');
        expect(portrait).toHaveAttribute('fetchpriority', 'high');
        expect(portrait).toHaveAttribute('decoding', 'async');
        expect(portrait).not.toHaveAttribute('loading');
        expect(consoleError).not.toHaveBeenCalled();
        consoleError.mockRestore();
    });
});

describe('Header hero copy translation', () => {
    test('routes the English role line connectors through t() with the current text as default', () => {
        const { container } = render(<Header />);

        const roleLine = container.querySelector('p.text-2xl');
        expect(roleLine).toHaveTextContent(
            'header.role_prefix hero_headline_line1 hero_headline_line2 header.role_from hero_location'
        );
        expect(tCalls).toContainEqual(['header.role_prefix', 'A']);
        expect(tCalls).toContainEqual(['header.role_from', 'from']);
    });

    test('routes the CTA label through t() with the current text as default', () => {
        const { getByRole } = render(<Header />);

        expect(getByRole('link', { name: 'header.cta' })).toHaveAttribute('href', '#footer');
        expect(tCalls).toContainEqual(['header.cta', "Let's talk"]);
    });

    test('gives the portrait a translated, descriptive alt text', () => {
        const { getByAltText } = render(<Header />);

        expect(getByAltText('header.portrait_alt')).toBeInTheDocument();
        expect(tCalls).toContainEqual(['header.portrait_alt', 'Portrait of Bohdan Trush']);
    });
});

describe('Header hero mobile layout', () => {
    const tokens = (className) => className.split(/\s+/);

    test('puts the portrait column first below xl so the photo is on the first screen', () => {
        render(<Header />);

        const [textColumn, portraitColumn] = motionDivProps;
        expect(tokens(portraitColumn.className)).toContain('max-xl:order-first');
        expect(tokens(textColumn.className).some((token) => token.includes('order-'))).toBe(false);
    });

    test('keeps the text column before the portrait in the DOM, so desktop order is unchanged', () => {
        const { container, getByAltText } = render(<Header />);

        const heading = container.querySelector('h1');
        const portrait = getByAltText('header.portrait_alt');
        expect(heading.compareDocumentPosition(portrait) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    test('caps the portrait height on phones and only below xl, leaving the desktop size alone', () => {
        const { getByAltText } = render(<Header />);

        const classes = tokens(getByAltText('header.portrait_alt').className);
        expect(classes).toContain('w-full');
        expect(classes).toContain('max-xl:w-auto');
        expect(classes.some((token) => token.startsWith('max-xl:max-h-'))).toBe(true);
        expect(classes.filter((token) => token.includes('max-h-') && !token.includes('max-xl:'))).toEqual([]);
    });

    test('goes side by side again on short landscape phones', () => {
        const { container } = render(<Header />);

        const root = container.querySelector('h1').closest('div.flex-row');
        expect(root.className).toContain('max-xl:flex-col');
        expect(root.className).toContain('max-xl:flex-row');
    });
});
