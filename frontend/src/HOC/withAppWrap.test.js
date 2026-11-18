import React from 'react';
import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';

// Decorative background bubbles are unrelated to the wrapper's own markup.
vi.mock('../Components/Circles', () => ({
    Circles: () => null,
}));

// eslint-disable-next-line import/first
import withAppWrap from './withAppWrap';

const Content = () => <h2>Section heading</h2>;

describe('withAppWrap', () => {
    test('renders the outer wrapper as a <section> carrying the section id', () => {
        const Wrapped = withAppWrap(Content, 'work', 'work-container');
        const { container } = render(<Wrapped />);

        const outer = container.querySelector('#work');
        expect(outer).not.toBeNull();
        expect(outer.tagName).toBe('SECTION');
    });

    test('keeps the outer and inner classNames unchanged', () => {
        const Wrapped = withAppWrap(Content, 'about', 'about-container');
        const { container } = render(<Wrapped />);

        const outer = container.querySelector('#about');
        expect(outer).toHaveAttribute('class', 'app__section w-full about-container');
        expect(outer.firstChild).toHaveClass('app__container');
        expect(outer.querySelector('.app__wrapper.app__flex')).not.toBeNull();
    });

    test('renders the wrapped component inside the section', () => {
        const Wrapped = withAppWrap(Content, 'skills');
        const { container } = render(<Wrapped />);

        expect(container.querySelector('#skills')).toContainElement(
            screen.getByRole('heading', { name: 'Section heading' })
        );
    });

    test('names the section by its heading when given a heading id', () => {
        const LabelledContent = () => <h2 id="work-heading">My works</h2>;
        const Wrapped = withAppWrap(LabelledContent, 'work', 'work-container', undefined, 'work-heading');
        render(<Wrapped />);

        const section = screen.getByRole('region', { name: 'My works' });
        expect(section).toHaveAttribute('id', 'work');
        expect(section).toHaveAttribute('aria-labelledby', 'work-heading');
    });

    test('leaves the section unnamed (no aria-labelledby) without a heading id', () => {
        const Wrapped = withAppWrap(Content, 'home', 'home-container');
        const { container } = render(<Wrapped />);

        expect(container.querySelector('#home')).not.toHaveAttribute('aria-labelledby');
        expect(screen.queryByRole('region')).not.toBeInTheDocument();
    });
});
