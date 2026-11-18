import React from 'react';
import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';

// Records the props each motion.div receives, so the tests can check the
// reveal configuration handed to framer-motion without running real
// IntersectionObserver / animation timing in jsdom.
const { motionDivProps } = vi.hoisted(() => ({ motionDivProps: [] }));

vi.mock('framer-motion', () => {
    const ReactLib = require('react');
    return {
        motion: {
            div: ({ children, initial, whileInView, viewport, transition, ...rest }) => {
                motionDivProps.push({ initial, whileInView, viewport, transition });
                return ReactLib.createElement('div', rest, children);
            },
        },
        useReducedMotion: vi.fn(),
    };
});

// eslint-disable-next-line import/first
import { useReducedMotion } from 'framer-motion';
// eslint-disable-next-line import/first
import withMotionWrap from './withMotionWrap';

// Share of the element's own area that must be on screen before framer-motion
// fires `whileInView` (its `amount` option; "some" - the default - means any
// part, "all" means the whole element).
const requiredVisibleShare = ({ amount = 'some' }) => {
    if (typeof amount === 'number') return amount;
    return amount === 'all' ? 1 : 0;
};

const Section = () => <a href="#work">Section link</a>;
const WrappedSection = withMotionWrap(Section, 'section-classes');

beforeEach(() => {
    motionDivProps.length = 0;
});

describe('withMotionWrap scroll reveal', () => {
    test('reveals a section as soon as any part of it is on screen, however tall the section is', () => {
        useReducedMotion.mockReturnValue(false);

        render(<WrappedSection />);

        const { viewport } = motionDivProps[0];
        expect(requiredVisibleShare(viewport)).toBe(0);
        expect(viewport.once).toBe(true);
    });

    test('keeps the same fade-and-rise animation', () => {
        useReducedMotion.mockReturnValue(false);

        render(<WrappedSection />);

        const { initial, whileInView, transition } = motionDivProps[0];
        expect(initial).toEqual({ y: 24, opacity: 0 });
        expect(whileInView).toEqual({ y: 0, opacity: 1 });
        expect(transition.duration).toBe(0.4);
        expect(screen.getByRole('link', { name: 'Section link' })).toBeInTheDocument();
    });

    test('starts fully visible with no animation when the user prefers reduced motion', () => {
        useReducedMotion.mockReturnValue(true);

        render(<WrappedSection />);

        const { initial, transition } = motionDivProps[0];
        expect(initial).toEqual({ y: 0, opacity: 1 });
        expect(transition.duration).toBe(0);
    });
});
