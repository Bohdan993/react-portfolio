import React, { useRef } from 'react';
import '@testing-library/jest-dom';
import { render, screen, fireEvent } from '@testing-library/react';
import useTestimonialCarousel from './useTestimonialCarousel';

const items = [
    { id: 't1', name: 'Name One', quote: 'Feedback one' },
    { id: 't2', name: 'Name Two', quote: 'Feedback two' },
    { id: 't3', name: 'Name Three', quote: 'Feedback three' },
];

// Mirrors the real page: Testimonial.jsx wraps the prev/next buttons (heading
// row) and the carousel region below them in one keyboard-scope element whose
// ref it passes to the hook, while the contact form lives in another section.
function Harness() {
    const scopeRef = useRef(null);
    const { currentIndex, handlePrev, handleNext } = useTestimonialCarousel(items, scopeRef);

    return (
        <>
            <section>
                <button type="button">Outside the carousel scope</button>
                <div ref={scopeRef}>
                    <button type="button" onClick={handlePrev}>Previous testimonial</button>
                    <button type="button" onClick={handleNext}>Next testimonial</button>
                    <input aria-label="Search inside carousel section" />
                    <div>
                        <output data-testid="current-index">{currentIndex}</output>
                    </div>
                </div>
            </section>
            <section>
                <input aria-label="Your name" />
                <textarea aria-label="Your message" />
                <div contentEditable suppressContentEditableWarning data-testid="editable">Edit me</div>
            </section>
        </>
    );
}

const currentIndex = () => screen.getByTestId('current-index').textContent;

describe('useTestimonialCarousel arrow-key navigation', () => {
    test('arrow keys while typing in an input elsewhere on the page do not change the slide', () => {
        render(<Harness />);
        const nameInput = screen.getByRole('textbox', { name: 'Your name' });
        nameInput.focus();

        fireEvent.keyDown(nameInput, { key: 'ArrowRight' });
        fireEvent.keyDown(nameInput, { key: 'ArrowLeft' });
        fireEvent.keyDown(nameInput, { key: 'ArrowLeft' });

        expect(currentIndex()).toBe('0');
    });

    test('arrow keys in a textarea or contenteditable element do not change the slide', () => {
        render(<Harness />);

        fireEvent.keyDown(screen.getByRole('textbox', { name: 'Your message' }), { key: 'ArrowRight' });
        fireEvent.keyDown(screen.getByTestId('editable'), { key: 'ArrowRight' });

        expect(currentIndex()).toBe('0');
    });

    test('arrow keys in an input inside the carousel section still do not change the slide', () => {
        render(<Harness />);
        const input = screen.getByRole('textbox', { name: 'Search inside carousel section' });

        fireEvent.keyDown(input, { key: 'ArrowRight' });

        expect(currentIndex()).toBe('0');
    });

    test('arrow keys on a control in the same section but outside the scope element do not change the slide', () => {
        render(<Harness />);
        const outsideButton = screen.getByRole('button', { name: 'Outside the carousel scope' });
        outsideButton.focus();

        fireEvent.keyDown(outsideButton, { key: 'ArrowRight' });

        expect(currentIndex()).toBe('0');
    });

    test('arrow keys with nothing focused (event on body) do not change the slide', () => {
        render(<Harness />);

        fireEvent.keyDown(document.body, { key: 'ArrowRight' });

        expect(currentIndex()).toBe('0');
    });

    test('arrow keys with focus on the carousel controls change the slide', () => {
        render(<Harness />);
        const nextButton = screen.getByRole('button', { name: 'Next testimonial' });
        nextButton.focus();

        fireEvent.keyDown(nextButton, { key: 'ArrowRight' });
        expect(currentIndex()).toBe('1');

        fireEvent.keyDown(nextButton, { key: 'ArrowLeft' });
        fireEvent.keyDown(nextButton, { key: 'ArrowLeft' });
        expect(currentIndex()).toBe('2');
    });

    test('an arrow key event that was already defaultPrevented is ignored', () => {
        render(<Harness />);
        const nextButton = screen.getByRole('button', { name: 'Next testimonial' });
        const preventFirst = (event) => event.preventDefault();
        nextButton.addEventListener('keydown', preventFirst);

        fireEvent.keyDown(nextButton, { key: 'ArrowRight' });

        expect(currentIndex()).toBe('0');
        nextButton.removeEventListener('keydown', preventFirst);
    });
});

describe('useTestimonialCarousel visibleItems', () => {
    function VisibleItems({ list }) {
        const { visibleItems } = useTestimonialCarousel(list);
        return (
            <ul>
                {visibleItems.map((item) => (
                    <li key={item.id}>{`${item.position}:${item.index}`}</li>
                ))}
            </ul>
        );
    }

    test('each visible item carries its 0-based index in the full list', () => {
        render(<VisibleItems list={items} />);

        expect(screen.getAllByRole('listitem').map((li) => li.textContent)).toEqual([
            'left:2',
            'center:0',
            'right:1',
        ]);
    });

    test('the sparse (center-only) branch carries the index too', () => {
        render(<VisibleItems list={items.slice(0, 2)} />);

        expect(screen.getAllByRole('listitem').map((li) => li.textContent)).toEqual(['center:0']);
    });
});
