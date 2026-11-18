import React from 'react';
import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';

vi.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: (key, defaultValueOrOptions, options) => {
            if (key === 'bohdan') {
                return 'Bohdan Trush';
            }

            if (key === 'footer_copyright') {
                return `Copyright © ${defaultValueOrOptions.year} ${defaultValueOrOptions.name}. All rights reserved.`;
            }

            // Default-value form: return the English default with {{placeholders}} filled in.
            if (typeof defaultValueOrOptions === 'string') {
                return defaultValueOrOptions.replace(/{{\s*(\w+)\s*}}/g, (_, name) => options[name]);
            }

            return key;
        },
    }),
}));

// eslint-disable-next-line import/first
import SiteFooter from './SiteFooter';

describe('SiteFooter', () => {
    test('renders a real <footer> landmark', () => {
        render(<SiteFooter />);

        expect(screen.getByRole('contentinfo').tagName).toBe('FOOTER');
    });

    test('renders the copyright line with the current year and the site owner name', () => {
        render(<SiteFooter />);

        const currentYear = new Date().getFullYear();
        expect(
            screen.getByText(`Copyright © ${currentYear} Bohdan Trush. All rights reserved.`)
        ).toBeInTheDocument();
    });

    test('GitHub link points to the real profile and opens in a new tab', () => {
        render(<SiteFooter />);

        const githubLink = screen.getByRole('link', { name: 'GitHub (opens in a new tab)' });
        expect(githubLink).toHaveAttribute('href', 'https://github.com/bohdan993');
        expect(githubLink).toHaveAttribute('target', '_blank');
        expect(githubLink).toHaveAttribute('rel', 'noreferrer');
    });

    test('LinkedIn link points to the real profile and opens in a new tab', () => {
        render(<SiteFooter />);

        const linkedinLink = screen.getByRole('link', { name: 'LinkedIn (opens in a new tab)' });
        expect(linkedinLink).toHaveAttribute(
            'href',
            'https://www.linkedin.com/in/bohdan-trush-2a677620a/'
        );
        expect(linkedinLink).toHaveAttribute('target', '_blank');
        expect(linkedinLink).toHaveAttribute('rel', 'noreferrer');
    });

    test('both social links announce that they open in a new tab', () => {
        render(<SiteFooter />);

        screen.getAllByRole('link').forEach((link) => {
            expect(link).toHaveAttribute('target', '_blank');
            expect(link).toHaveAccessibleName(/\(opens in a new tab\)$/);
        });
    });

    test('all social links are real, focusable anchors with no disabled state', () => {
        render(<SiteFooter />);

        const links = screen.getAllByRole('link');
        expect(links).toHaveLength(2);
        links.forEach((link) => {
            expect(link.tagName).toBe('A');
            expect(link).not.toHaveAttribute('aria-disabled');
            expect(link).not.toHaveAttribute('disabled');
            link.focus();
            expect(link).toHaveFocus();
        });
    });
});
