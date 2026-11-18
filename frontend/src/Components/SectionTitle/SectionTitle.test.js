import React from 'react';
import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';

import SectionTitle from './SectionTitle';

describe('SectionTitle', () => {
    test('renders an <h2> carrying the given id and the shared head-text class', () => {
        render(<SectionTitle id="work-heading" lead="My" accent="works" />);

        const heading = screen.getByRole('heading', { level: 2, name: 'My works' });
        expect(heading).toHaveAttribute('id', 'work-heading');
        expect(heading).toHaveAttribute('class', 'head-text');
    });

    test('renders the lead text, a space, then the accent inside a <span>', () => {
        render(<SectionTitle id="skills-heading" lead="Skills &" accent="Experience" />);

        const heading = screen.getByRole('heading', { level: 2 });
        expect(heading.innerHTML).toBe('Skills &amp; <span>Experience</span>');
    });

    test('renders only the lead (no span) when there is no accent', () => {
        render(<SectionTitle id="testimonial-heading" lead="Testimonial" />);

        const heading = screen.getByRole('heading', { level: 2 });
        expect(heading.innerHTML).toBe('Testimonial');
    });

    test('renders custom children in place of lead/accent, unchanged', () => {
        render(
            <SectionTitle id="about-heading">
                I know that<span> Good Design</span><br/>means
            </SectionTitle>
        );

        const heading = screen.getByRole('heading', { level: 2 });
        expect(heading.innerHTML).toBe('I know that<span> Good Design</span><br>means');
    });

    test('renders no eyebrow by default', () => {
        const { container } = render(<SectionTitle id="work-heading" lead="My" accent="works" />);

        expect(container.childNodes).toHaveLength(1);
        expect(container.firstChild.tagName).toBe('H2');
    });

    test('renders the eyebrow as the paragraph right before the heading', () => {
        const { container } = render(
            <SectionTitle id="contact-heading" eyebrow="Contact Me" lead="I Want To Hear" accent="From You" />
        );

        const [eyebrow, heading] = container.children;
        expect(eyebrow.tagName).toBe('P');
        expect(eyebrow).toHaveTextContent(/^Contact Me$/);
        expect(eyebrow).toHaveAttribute('class', 'text-sm font-bold uppercase tracking-title text-black mb-3');
        expect(heading).toBe(screen.getByRole('heading', { level: 2, name: 'I Want To Hear From You' }));
    });

    test('align="left" adds the !text-left override to head-text', () => {
        render(<SectionTitle id="contact-heading" lead="I Want To Hear" align="left" />);

        expect(screen.getByRole('heading', { level: 2 })).toHaveAttribute('class', 'head-text !text-left');
    });

    test('align="center" keeps head-text\'s own centered alignment (no override class)', () => {
        render(<SectionTitle id="work-heading" lead="My" align="center" />);

        expect(screen.getByRole('heading', { level: 2 })).toHaveAttribute('class', 'head-text');
    });
});
