import React from 'react';
import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';

vi.mock('../../Api/sanity', () => ({
    client: { fetch: vi.fn() },
    urlFor: vi.fn(),
}));

// Decorative background bubbles (rendered by withAppWrap) are unrelated to
// the section's reveal and drive several extra framer-motion hooks.
vi.mock('../../Components/Circles', () => ({
    Circles: () => null,
}));

// FlipCards' own flip mechanics are out of scope here; render just the titles
// (plus each card's background image URL, for the image-sizing test).
vi.mock('../../Components/FlipCards', () => ({
    FlipCards: ({ items }) => items.map((item) => <p key={item.id} data-image-url={item.imageUrl}>{item.title}</p>),
}));

// Records the props each motion.div receives, so the tests can check the
// reveal configuration handed to framer-motion without running real
// IntersectionObserver / animation timing in jsdom.
const { motionDivProps } = vi.hoisted(() => ({ motionDivProps: [] }));

vi.mock('framer-motion', () => {
    const ReactLib = require('react');
    return {
        motion: {
            div: ({ children, initial, whileInView, viewport, transition, variants, ...rest }) => {
                motionDivProps.push({ initial, whileInView, viewport, variants, className: rest.className });
                return ReactLib.createElement('div', rest, children);
            },
        },
        useReducedMotion: vi.fn(),
    };
});

// eslint-disable-next-line import/first
import { useReducedMotion } from 'framer-motion';
// eslint-disable-next-line import/first
import { client, urlFor } from '../../Api/sanity';
// eslint-disable-next-line import/first
import About from './About';

// Share of the element's own area that must be on screen before framer-motion
// fires `whileInView` (its `amount` option; "some" - the default - means any
// part, "all" means the whole element).
const requiredVisibleShare = ({ amount = 'some' }) => {
    if (typeof amount === 'number') return amount;
    return amount === 'all' ? 1 : 0;
};

const renderAboutCardGrid = async () => {
    render(<About />);
    await screen.findByText('Frontend');
    // The last motion.div rendered with the loaded data is the card grid wrapper.
    return motionDivProps.filter(({ className }) => className.includes('mt-8')).pop();
};

beforeEach(() => {
    motionDivProps.length = 0;
    useReducedMotion.mockReturnValue(false);
    client.fetch.mockResolvedValue([{ _id: 'a1', title: 'Frontend', description: 'Builds UIs' }]);
});

describe('About card grid reveal', () => {
    test('reveals the card grid as soon as any part of it is on screen, however tall it gets', async () => {
        const grid = await renderAboutCardGrid();

        expect(requiredVisibleShare(grid.viewport)).toBe(0);
        expect(grid.viewport.once).toBe(true);
    });

    test('keeps the same fade-and-rise animation', async () => {
        const grid = await renderAboutCardGrid();

        expect(grid.initial).toBe('hidden');
        expect(grid.whileInView).toBe('visible');
        expect(grid.variants.hidden).toEqual({ opacity: 0, y: 24 });
        expect(grid.variants.visible).toMatchObject({ opacity: 1, y: 0 });
    });

    test('starts fully visible when the user prefers reduced motion', async () => {
        useReducedMotion.mockReturnValue(true);

        const grid = await renderAboutCardGrid();

        expect(grid.variants.hidden).toEqual({ opacity: 1, y: 0 });
    });
});

describe('About card background images', () => {
    test('requests each card background at a bounded width, not the full-size original', async () => {
        client.fetch.mockResolvedValue([{ _id: 'a1', title: 'Frontend', description: 'Builds UIs', image: 'img1' }]);
        const width = vi.fn(() => ({ url: () => 'mock-url?w=1120' }));
        urlFor.mockReturnValue({ width, url: () => 'mock-url' });

        render(<About />);
        const card = await screen.findByText('Frontend');

        expect(width).toHaveBeenCalledWith(1120);
        expect(card).toHaveAttribute('data-image-url', 'mock-url?w=1120');
    });
});
