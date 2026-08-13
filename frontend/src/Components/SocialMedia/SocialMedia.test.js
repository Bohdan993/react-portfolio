import React from 'react';
import '@testing-library/jest-dom';
import { render, screen, fireEvent } from '@testing-library/react';

import SocialMedia from './SocialMedia';

describe('SocialMedia links', () => {
    test('renders without crashing', () => {
        render(<SocialMedia />);

        expect(screen.getAllByRole('link')).toHaveLength(2);
    });

    test('GitHub link points to the real profile and opens in a new tab', () => {
        render(<SocialMedia />);

        const githubLink = screen.getByRole('link', { name: 'GitHub' });
        expect(githubLink).toHaveAttribute('href', 'https://github.com/bohdan993');
        expect(githubLink).toHaveAttribute('target', '_blank');
        expect(githubLink).toHaveAttribute('rel', 'noreferrer');
    });

    test('LinkedIn link points to the real profile and opens in a new tab', () => {
        render(<SocialMedia />);

        const linkedinLink = screen.getByRole('link', { name: 'LinkedIn' });
        expect(linkedinLink).toHaveAttribute(
            'href',
            'https://www.linkedin.com/in/bohdan-trush-2a677620a/'
        );
        expect(linkedinLink).toHaveAttribute('target', '_blank');
        expect(linkedinLink).toHaveAttribute('rel', 'noreferrer');
    });

    test('all links are real, focusable anchors with no disabled state', () => {
        render(<SocialMedia />);

        const links = screen.getAllByRole('link');
        links.forEach((link) => {
            expect(link.tagName).toBe('A');
            expect(link).not.toHaveAttribute('aria-disabled');
            expect(link).not.toHaveAttribute('disabled');
            link.focus();
            expect(link).toHaveFocus();
        });
    });

    test('clicking a social link does not throw', () => {
        render(<SocialMedia />);

        const githubLink = screen.getByRole('link', { name: 'GitHub' });
        expect(() => fireEvent.click(githubLink)).not.toThrow();
    });
});
