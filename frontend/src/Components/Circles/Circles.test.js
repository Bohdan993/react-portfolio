import React from 'react';
import '@testing-library/jest-dom';
import { act, render } from '@testing-library/react';

// Records the props each motion.div receives, so the tests can check what is
// handed to framer-motion without running real IntersectionObserver /
// animation timing in jsdom.
const { motionDivProps, springSource } = vi.hoisted(() => ({
    motionDivProps: [],
    springSource: { current: null },
}));

vi.mock('framer-motion', () => {
    const ReactLib = require('react');
    return {
        motion: {
            div: ReactLib.forwardRef((props, ref) => {
                const {
                    children, initial, whileInView, viewport, transition, onAnimationComplete, style = {}, ...rest
                } = props;
                motionDivProps.push(props);
                // `y` carries a motion value, not a CSS value - keep it off the DOM node.
                const { y, ...domStyle } = style;
                return ReactLib.createElement('div', { ...rest, ref, style: domStyle }, children);
            }),
        },
        useReducedMotion: vi.fn(),
        useMotionValue: (initial) => ({ kind: 'motionValue', current: initial, set: vi.fn() }),
        useSpring: (source) => {
            springSource.current = source;
            return { kind: 'spring', source };
        },
    };
});

// eslint-disable-next-line import/first
import { useReducedMotion } from 'framer-motion';
// eslint-disable-next-line import/first
import Circles from './Circles';
// eslint-disable-next-line import/first
import { readFileSync } from 'fs';

// Read from disk: Vitest replaces imported .css (even `?raw`) with an empty string.
const circlesCss = readFileSync(`${__dirname}/Circles.css`, 'utf8');

const ONE_CIRCLE = [['circle-1', 'circle-position-1', 'circle-type-1']];
const REST_OPACITY_TYPE_1 = 0.27;
// WCAG 2.2.2: decorative motion must stop on its own; the owner chose about
// three cycles, never more than ~30 s.
const MAX_FLOAT_SECONDS = 30;
const MAX_FLOAT_CYCLES = 3;

// The body of the first CSS rule whose selector is exactly `selector`.
const cssRuleBody = (selector) => {
    const start = circlesCss.indexOf(`${selector} {`);
    return start === -1 ? null : circlesCss.slice(start, circlesCss.indexOf('}', start));
};

const outerProps = () => motionDivProps.filter((p) => !String(p.className).includes('rounded-full'));
const innerProps = () => motionDivProps.filter((p) => String(p.className).includes('rounded-full'));
const lastInnerProps = () => innerProps()[innerProps().length - 1];
const floatClassApplied = () => lastInnerProps().className.split(' ').includes('circle-float');

const renderAndFinishEntrance = () => {
    const utils = render(<Circles classNames={ONE_CIRCLE} />);
    act(() => {
        lastInnerProps().onAnimationComplete();
    });
    return utils;
};

// jsdom has no IntersectionObserver; this fake lets a test move the circle
// on and off screen by hand.
const observers = [];
class FakeIntersectionObserver {
    constructor(callback) {
        this.callback = callback;
        this.observe = vi.fn();
        this.disconnect = vi.fn();
        observers.push(this);
    }
}
const setOnScreen = (isIntersecting) => act(() => {
    observers.forEach((observer) => observer.callback([{ isIntersecting }]));
});
const playState = () => lastInnerProps().style.animationPlayState;

beforeEach(() => {
    motionDivProps.length = 0;
    springSource.current = null;
    observers.length = 0;
    vi.stubGlobal('IntersectionObserver', FakeIntersectionObserver);
});

afterEach(() => {
    vi.unstubAllGlobals();
});

describe('Circles', () => {
    test('plays a one-off entrance when the circle first scrolls into view', () => {
        useReducedMotion.mockReturnValue(false);

        render(<Circles classNames={ONE_CIRCLE} />);

        const { initial, whileInView, viewport, transition } = lastInnerProps();
        expect(initial).toEqual({ opacity: 0, scale: 0.8 });
        expect(whileInView).toEqual({ opacity: REST_OPACITY_TYPE_1, scale: 1, x: 0, y: 0 });
        expect(viewport).toEqual({ once: true, amount: 0 });
        expect(transition.duration).toBe(0.8);
        expect(transition.repeat).toBeUndefined();
    });

    test('does not start the float until the entrance has finished', () => {
        useReducedMotion.mockReturnValue(false);

        render(<Circles classNames={ONE_CIRCLE} />);

        expect(floatClassApplied()).toBe(false);
    });

    test('hands the perpetual float to CSS instead of a framer-motion repeat loop', () => {
        useReducedMotion.mockReturnValue(false);

        renderAndFinishEntrance();

        motionDivProps.forEach(({ transition, animate, whileInView }) => {
            expect(transition?.repeat).toBeUndefined();
            [animate, whileInView].forEach((target) => {
                Object.values(target || {}).forEach((value) => expect(Array.isArray(value)).toBe(false));
            });
        });
        expect(floatClassApplied()).toBe(true);
        const { style } = lastInnerProps();
        const durationSeconds = parseFloat(style['--circle-float-duration']);
        expect(durationSeconds).toBeGreaterThanOrEqual(6);
        expect(durationSeconds).toBeLessThanOrEqual(12);
        ['--circle-float-x', '--circle-float-y'].forEach((name) => {
            expect(Math.abs(parseFloat(style[name]))).toBeLessThanOrEqual(8);
        });
        expect(style['--circle-rest-opacity']).toBe(REST_OPACITY_TYPE_1);
        expect(style['--circle-float-opacity']).toBeCloseTo(REST_OPACITY_TYPE_1 * 0.7);
    });

    test('stops the float after a few cycles, within 30 seconds, for every possible duration', () => {
        useReducedMotion.mockReturnValue(false);
        // Math.random drives the 6-12 s duration; cover both ends and the middle.
        [0, 0.5, 0.6667, 0.9999].forEach((randomValue) => {
            const randomSpy = vi.spyOn(Math, 'random').mockReturnValue(randomValue);
            const { unmount } = renderAndFinishEntrance();
            randomSpy.mockRestore();

            const { style } = lastInnerProps();
            const durationSeconds = parseFloat(style['--circle-float-duration']);
            const iterations = Number(style['--circle-float-iterations']);
            expect(Number.isInteger(iterations)).toBe(true);
            expect(iterations).toBeGreaterThanOrEqual(1);
            expect(iterations).toBeLessThanOrEqual(MAX_FLOAT_CYCLES);
            expect(iterations * durationSeconds).toBeLessThanOrEqual(MAX_FLOAT_SECONDS);
            unmount();
        });
    });

    test('runs the CSS float a finite number of times and holds the rest pose at the end', () => {
        const floatRule = cssRuleBody('.circle-float');

        expect(floatRule).not.toBeNull();
        expect(floatRule).not.toMatch(/infinite/);
        expect(floatRule).toMatch(/var\(--circle-float-iterations\)/);
        expect(floatRule).toMatch(/\bforwards\b/);
        // The last keyframe is the rest pose, so stopping causes no jump.
        expect(circlesCss).toMatch(/0%,\s*100% \{\s*opacity: var\(--circle-rest-opacity\);\s*transform: translate\(0, 0\) scale\(1\);/);
    });

    test('keeps disabling the CSS float under prefers-reduced-motion', () => {
        const reducedMotionBlock = circlesCss.slice(circlesCss.indexOf('@media (prefers-reduced-motion: reduce)'));

        expect(reducedMotionBlock).toMatch(/\.circle-float \{\s*animation: none;/);
    });

    test('pauses the float while the circle is off screen and resumes it when it is back', () => {
        useReducedMotion.mockReturnValue(false);

        renderAndFinishEntrance();
        setOnScreen(false);
        const offScreenState = playState();
        setOnScreen(true);

        expect(offScreenState).toBe('paused');
        expect(playState()).toBe('running');
    });

    test('keeps the float class while pausing, so leaving the screen does not restart the cycles', () => {
        useReducedMotion.mockReturnValue(false);

        renderAndFinishEntrance();
        const floatClassStates = [];
        [false, true, false, true].forEach((isOnScreen) => {
            setOnScreen(isOnScreen);
            floatClassStates.push(floatClassApplied());
        });

        expect(floatClassStates).toEqual([true, true, true, true]);
    });

    test('stops watching visibility when the circle unmounts', () => {
        useReducedMotion.mockReturnValue(false);

        const { unmount } = renderAndFinishEntrance();
        unmount();

        expect(observers).toHaveLength(1);
        expect(observers[0].disconnect).toHaveBeenCalled();
    });

    test('never floats when the user prefers reduced motion', () => {
        useReducedMotion.mockReturnValue(true);

        renderAndFinishEntrance();

        expect(floatClassApplied()).toBe(false);
        motionDivProps.forEach(({ transition }) => expect(transition?.repeat).toBeUndefined());
        const { initial, transition } = lastInnerProps();
        expect(initial).toEqual({ opacity: REST_OPACITY_TYPE_1, scale: 1 });
        expect(transition.duration).toBe(0);
    });

    test('keeps the scroll parallax spring on the outer wrapper', () => {
        useReducedMotion.mockReturnValue(false);

        renderAndFinishEntrance();

        const { style } = outerProps()[outerProps().length - 1];
        expect(style.y).toEqual({ kind: 'spring', source: springSource.current });
        expect(springSource.current.kind).toBe('motionValue');
    });

    test('pins the parallax to zero when the user prefers reduced motion', () => {
        useReducedMotion.mockReturnValue(true);

        renderAndFinishEntrance();

        const { style } = outerProps()[outerProps().length - 1];
        expect(style.y).toBe(0);
    });

    test('hero tokens hide a circle below xl and shrink the kept ones to a small mobile size', () => {
        useReducedMotion.mockReturnValue(false);

        render(<Circles classNames={[
            ['circle-1', 'circle-position-3', 'circle-type-1', 'circle-mobile-hidden'],
            ['circle-3-hero', 'circle-position-1-hero', 'circle-type-2'],
        ]} />);

        const [hidden, kept] = outerProps().map((p) => p.className.split(' '));
        expect(hidden).toContain('max-xl:hidden');
        expect(kept).not.toContain('max-xl:hidden');
        // Desktop size is unchanged; only below xl does it shrink.
        expect(kept).toContain('w-[80px]');
        expect(kept).toContain('max-xl:w-[56px]');
    });
});
