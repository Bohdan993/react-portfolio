import React from 'react';
import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';

// Minimal i18next stand-in: returns the defaultValue (2nd arg) with
// {{placeholders}} interpolated, or the key when no default is given - the
// same fallback real i18next uses for a key missing from the locale files.
vi.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: (key, defaultValue, options) => {
            if (typeof defaultValue !== 'string') return key;
            return defaultValue.replace(/{{\s*(\w+)\s*}}/g, (_, name) => (options && options[name]) ?? '');
        },
        i18n: { language: 'en', resolvedLanguage: 'en', changeLanguage: vi.fn() },
    }),
}));

// eslint-disable-next-line import/first
import Navigation from './Navigation';

describe('Navigation section dots - order', () => {
    test('the numbers dot sits between the portfolio and about dots', () => {
        render(<Navigation active="home" />);

        const hrefs = screen.getAllByRole('link').map((link) => link.getAttribute('href'));
        expect(hrefs).toEqual(['#home', '#work', '#numbers', '#about', '#skills', '#testimonial', '#footer']);
    });

    test('highlights the numbers dot when it is the active section', () => {
        render(<Navigation active="numbers" />);

        expect(screen.getByRole('link', { name: /in numbers/i })).toHaveAttribute('aria-current', 'location');
    });
});

describe('Navigation section dots - accessibility', () => {
    test('the dot rail is a navigation landmark with an accessible name', () => {
        render(<Navigation active="home" />);

        const nav = screen.getByRole('navigation');
        expect(nav).toHaveAccessibleName();
        expect(nav.getAttribute('aria-label')).toBeTruthy();
    });

    test('every section dot link has a non-empty accessible name', () => {
        render(<Navigation active="home" />);

        const links = screen.getAllByRole('link');
        expect(links).toHaveLength(7);
        links.forEach((link) => {
            expect(link).toHaveAccessibleName();
        });
        // Names are unique, so screen-reader users can tell the dots apart.
        const names = links.map((link) => link.getAttribute('aria-label'));
        expect(new Set(names).size).toBe(links.length);
    });

    test('a dot link is findable by the name of the section it targets', () => {
        render(<Navigation active="home" />);

        expect(screen.getByRole('link', { name: /portfolio/i })).toHaveAttribute('href', '#work');
        expect(screen.getByRole('link', { name: /in numbers/i })).toHaveAttribute('href', '#numbers');
        expect(screen.getByRole('link', { name: /contacts/i })).toHaveAttribute('href', '#footer');
    });

    test('the active dot uses an in-page aria-current value, not "page"', () => {
        render(<Navigation active="work" />);

        const activeLink = screen.getByRole('link', { name: /portfolio/i });
        expect(activeLink).toHaveAttribute('aria-current');
        expect(activeLink.getAttribute('aria-current')).not.toBe('page');

        screen.getAllByRole('link')
            .filter((link) => link !== activeLink)
            .forEach((link) => expect(link).not.toHaveAttribute('aria-current'));
    });
});
