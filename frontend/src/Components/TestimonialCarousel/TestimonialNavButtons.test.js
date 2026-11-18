import React from 'react';
import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import TestimonialNavButtons from './TestimonialNavButtons';

const renderButtons = () => render(
    <TestimonialNavButtons handlePrev={() => {}} handleNext={() => {}} />,
);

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
