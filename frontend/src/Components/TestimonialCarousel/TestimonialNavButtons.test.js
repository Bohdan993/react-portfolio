import React from 'react';
import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';

let mockTranslations = {};

vi.mock('react-i18next', () => ({
    useTranslation: () => ({
        // A per-test translation when set, else the defaultValue (2nd arg),
        // else the key - the same fallback real i18next uses for a missing key.
        t: (key, defaultValue) => {
            if (key in mockTranslations) return mockTranslations[key];
            return typeof defaultValue === 'string' ? defaultValue : key;
        },
    }),
}));

// eslint-disable-next-line import/first
import TestimonialNavButtons from './TestimonialNavButtons';

const renderButtons = () => render(
    <TestimonialNavButtons handlePrev={() => {}} handleNext={() => {}} />,
);

beforeEach(() => {
    mockTranslations = {};
});

describe('TestimonialNavButtons icon colors', () => {
    test.each(['Previous testimonial', 'Next testimonial'])(
        '%s icon uses secondary-dark (meets 3:1 on white), not the lighter secondary',
        (name) => {
            renderButtons();

            const button = screen.getByRole('button', { name });
            expect(button).toHaveClass('[&>svg]:text-secondary-dark');
            expect(button).not.toHaveClass('[&>svg]:text-secondary');
        },
    );
});

describe('TestimonialNavButtons aria-controls', () => {
    test('both buttons point at the element id passed as `controls`', () => {
        render(<TestimonialNavButtons handlePrev={() => {}} handleNext={() => {}} controls="testimonial-carousel" />);

        expect(screen.getByRole('button', { name: 'Previous testimonial' })).toHaveAttribute('aria-controls', 'testimonial-carousel');
        expect(screen.getByRole('button', { name: 'Next testimonial' })).toHaveAttribute('aria-controls', 'testimonial-carousel');
    });
});

describe('TestimonialNavButtons labels', () => {
    test('the prev/next labels are translated via a11y.previous_testimonial / a11y.next_testimonial', () => {
        mockTranslations = {
            'a11y.previous_testimonial': 'Попередній відгук',
            'a11y.next_testimonial': 'Наступний відгук',
        };
        renderButtons();

        expect(screen.getByRole('button', { name: 'Попередній відгук' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Наступний відгук' })).toBeInTheDocument();
    });
});
