import React from 'react';
import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import { RollText } from '.';

describe('RollText', () => {
    test('gives the button its label once, as its accessible name', () => {
        render(<button type="button"><RollText>Send Message</RollText></button>);

        expect(screen.getByRole('button', { name: 'Send Message' })).toBeInTheDocument();
    });

    test('renders a second, aria-hidden copy of the label for the hover roll', () => {
        const { container } = render(<RollText>Let&apos;s talk</RollText>);

        const lines = container.querySelectorAll('.roll-text__line');
        expect(lines).toHaveLength(2);
        expect(lines[0]).not.toHaveAttribute('aria-hidden');
        expect(lines[1]).toHaveAttribute('aria-hidden', 'true');
        expect(lines[1]).toHaveTextContent("Let's talk");
    });
});
