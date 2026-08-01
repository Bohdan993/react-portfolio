import React from 'react';
import '@testing-library/jest-dom';
import { render, screen, within } from '@testing-library/react';

import SocialMedia from './SocialMedia';

describe('SocialMedia disabled placeholder buttons', () => {
    test('renders without crashing', () => {
        render(<SocialMedia />);

        expect(screen.getAllByRole('button')).toHaveLength(3);
    });

    test('all 3 buttons render with aria-disabled="true"', () => {
        render(<SocialMedia />);

        const buttons = screen.getAllByRole('button');
        expect(buttons).toHaveLength(3);
        buttons.forEach((button) => {
            expect(button).toHaveAttribute('aria-disabled', 'true');
        });
    });

    test('each disabled-guard wrapper div wraps exactly one aria-disabled button', () => {
        const { container } = render(<SocialMedia />);

        // The wrapper div is a purely visual/CSS class hook (App.scss guards
        // the hover state off it) with no accessible role of its own, so
        // there is no Testing-Library query that reaches it directly.
        // eslint-disable-next-line testing-library/no-container, testing-library/no-node-access
        const wrappers = container.getElementsByClassName('app__social-icon--disabled');
        expect(wrappers).toHaveLength(3);

        Array.from(wrappers).forEach((wrapper) => {
            const button = within(wrapper).getByRole('button');
            expect(button).toHaveAttribute('aria-disabled', 'true');
        });
    });
});
