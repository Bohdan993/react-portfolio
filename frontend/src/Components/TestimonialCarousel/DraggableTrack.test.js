import React from 'react';
import '@testing-library/jest-dom';
import { render, screen, fireEvent } from '@testing-library/react';

let mockReducedMotion = false;
let mockMotionProps;

vi.mock('framer-motion', () => ({
    useReducedMotion: () => mockReducedMotion,
    motion: {
        div: ({ children, onDragEnd, dragConstraints, dragElastic, dragMomentum, drag, ...rest }) => {
            mockMotionProps = { onDragEnd, dragConstraints, dragElastic, dragMomentum, drag };
            return <div {...rest}>{children}</div>;
        },
    },
}));

// eslint-disable-next-line import/first
import DraggableTrack, { getDragDirection } from './DraggableTrack';

const still = { x: 0, y: 0 };

describe('getDragDirection', () => {
    test('a long drag left goes to the next slide', () => {
        expect(getDragDirection({ x: -120, y: 0 }, still)).toBe(1);
    });

    test('a long drag right goes to the previous slide', () => {
        expect(getDragDirection({ x: 120, y: 0 }, still)).toBe(-1);
    });

    test('a short, slow drag stays on the current slide', () => {
        expect(getDragDirection({ x: -40, y: 0 }, { x: -100, y: 0 })).toBe(0);
        expect(getDragDirection({ x: 80, y: 0 }, still)).toBe(0);
    });

    test('a quick flick counts even over a short distance', () => {
        expect(getDragDirection({ x: -20, y: 0 }, { x: -800, y: 0 })).toBe(1);
        expect(getDragDirection({ x: 20, y: 0 }, { x: 800, y: 0 })).toBe(-1);
    });

    test('distance wins over a contradicting flick', () => {
        expect(getDragDirection({ x: -120, y: 0 }, { x: 800, y: 0 })).toBe(1);
    });
});

describe('DraggableTrack', () => {
    let onNext;
    let onPrev;

    beforeEach(() => {
        mockReducedMotion = false;
        onNext = vi.fn();
        onPrev = vi.fn();
    });

    const renderTrack = (props) =>
        render(
            <DraggableTrack enabled onNext={onNext} onPrev={onPrev} {...props}>
                <button type="button">inside</button>
            </DraggableTrack>,
        );

    test('is a horizontal drag pinned to its origin that still allows vertical touch scrolling', () => {
        renderTrack();

        expect(mockMotionProps.drag).toBe('x');
        expect(mockMotionProps.dragConstraints).toEqual({ left: 0, right: 0 });
        expect(mockMotionProps.dragElastic).toBeGreaterThan(0);
        expect(screen.getByTestId('testimonial-drag-track')).toHaveClass('touch-pan-y');
    });

    test('dragging left calls onNext, right calls onPrev, a small drag calls neither', () => {
        renderTrack();

        mockMotionProps.onDragEnd({}, { offset: { x: -120, y: 0 }, velocity: still });
        expect(onNext).toHaveBeenCalledTimes(1);
        expect(onPrev).not.toHaveBeenCalled();

        mockMotionProps.onDragEnd({}, { offset: { x: 120, y: 0 }, velocity: still });
        expect(onPrev).toHaveBeenCalledTimes(1);

        mockMotionProps.onDragEnd({}, { offset: { x: 10, y: 0 }, velocity: { x: 50, y: 0 } });
        expect(onNext).toHaveBeenCalledTimes(1);
        expect(onPrev).toHaveBeenCalledTimes(1);
    });

    test('a drag ended by pointercancel (the browser took over to scroll the page) changes nothing', () => {
        renderTrack();

        mockMotionProps.onDragEnd({ type: 'pointercancel' }, { offset: { x: -188, y: 0 }, velocity: still });

        expect(onNext).not.toHaveBeenCalled();
        expect(onPrev).not.toHaveBeenCalled();
    });

    test('with reduced motion there is no elastic pull, and a drag still changes the slide', () => {
        mockReducedMotion = true;
        renderTrack();

        expect(mockMotionProps.dragElastic).toBe(0);
        mockMotionProps.onDragEnd({}, { offset: { x: -120, y: 0 }, velocity: still });
        expect(onNext).toHaveBeenCalledTimes(1);
    });

    test('when disabled (a single testimonial) it renders no drag at all', () => {
        mockMotionProps = undefined;
        renderTrack({ enabled: false });

        expect(mockMotionProps).toBeUndefined();
        expect(screen.queryByTestId('testimonial-drag-track')).not.toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'inside' })).toBeInTheDocument();
    });

    test('the click that ends a drag does not reach buttons inside, but later clicks do', () => {
        const onInsideClick = vi.fn();
        render(
            <DraggableTrack enabled onNext={onNext} onPrev={onPrev}>
                <button type="button" onClick={onInsideClick}>inside</button>
            </DraggableTrack>,
        );
        const button = screen.getByRole('button', { name: 'inside' });

        vi.useFakeTimers();
        mockMotionProps.onDragEnd({}, { offset: { x: -120, y: 0 }, velocity: still });
        fireEvent.click(button);
        expect(onInsideClick).not.toHaveBeenCalled();

        vi.runAllTimers();
        fireEvent.click(button);
        expect(onInsideClick).toHaveBeenCalledTimes(1);
        vi.useRealTimers();
    });
});
