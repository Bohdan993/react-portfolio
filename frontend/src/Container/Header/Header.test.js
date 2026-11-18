import React from 'react';
import '@testing-library/jest-dom';
import { render } from '@testing-library/react';

vi.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: (key) => key,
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

        expect(getByAltText('Profile')).toHaveAttribute('src', '/images/profile.webp');
    });

    test('reserves its intrinsic size so it causes no layout shift', () => {
        const { getByAltText } = render(<Header />);

        const portrait = getByAltText('Profile');
        expect(portrait).toHaveAttribute('width', '528');
        expect(portrait).toHaveAttribute('height', '658');
    });

    test('is fetched with high priority, decoded off the main thread and never lazy-loaded', () => {
        const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
        const { getByAltText } = render(<Header />);

        const portrait = getByAltText('Profile');
        expect(portrait).toHaveAttribute('fetchpriority', 'high');
        expect(portrait).toHaveAttribute('decoding', 'async');
        expect(portrait).not.toHaveAttribute('loading');
        expect(consoleError).not.toHaveBeenCalled();
        consoleError.mockRestore();
    });
});
