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

const ONE_CIRCLE = [['circle-1', 'circle-position-1', 'circle-type-1']];
const REST_OPACITY_TYPE_1 = 0.27;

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

    test('pauses the float while the circle is off screen and resumes it when it is back', () => {
        useReducedMotion.mockReturnValue(false);

        renderAndFinishEntrance();
        setOnScreen(false);
        const offScreenState = playState();
        setOnScreen(true);

        expect(offScreenState).toBe('paused');
        expect(playState()).toBe('running');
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
});
