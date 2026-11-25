import React from 'react';
import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';

// Interpolates the REAL locale strings, so the assertions below cover the shipped copy.
const interpolate = (template, values) =>
    template.replace(/{{\s*(\w+)\s*}}/g, (_, name) => values[name]);

vi.mock('react-i18next', async () => {
    const { default: enTranslation } = await import('../../locales/en/translation.json');

    return {
        useTranslation: () => ({
            t: (key, defaultValueOrOptions, options) => {
                if (key === 'bohdan') {
                    return enTranslation.bohdan;
                }

                if (key === 'footer_copyright') {
                    return interpolate(enTranslation.footer_copyright, defaultValueOrOptions);
                }

                // Default-value form: return the English default with {{placeholders}} filled in.
                if (typeof defaultValueOrOptions === 'string') {
                    return defaultValueOrOptions.replace(/{{\s*(\w+)\s*}}/g, (_, name) => options[name]);
                }

                return key;
            },
        }),
    };
});

// eslint-disable-next-line import/first
import SiteFooter from './SiteFooter';
// eslint-disable-next-line import/first
import ukTranslation from '../../locales/uk/translation.json';

const FIXED_YEAR = 2026;

describe('SiteFooter', () => {
    beforeEach(() => {
        vi.useFakeTimers({ toFake: ['Date'] });
        vi.setSystemTime(new Date(`${FIXED_YEAR}-06-15T12:00:00Z`));
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    test('renders a real <footer> landmark', () => {
        render(<SiteFooter />);

        expect(screen.getByRole('contentinfo').tagName).toBe('FOOTER');
    });

    test('renders the copyright line with the current year and the site owner name', () => {
        render(<SiteFooter />);

        expect(
            screen.getByText('© 2026 Bohdan Trush · WordPress, React, Node.js and API development')
        ).toBeInTheDocument();
    });

    test('Ukrainian copyright copy mirrors the same pattern with the Ukrainian name', () => {
        const line = interpolate(ukTranslation.footer_copyright, {
            year: FIXED_YEAR,
            name: ukTranslation.bohdan,
        });

        expect(line).toBe('© 2026 Богдан Труш · розробка на WordPress, React, Node.js та API');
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
