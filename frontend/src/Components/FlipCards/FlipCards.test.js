import React from 'react';
import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

let mockTranslations = {};

vi.mock('react-i18next', () => ({
    useTranslation: () => ({
        // A per-test translation when set, else the defaultValue (2nd arg),
        // with {{placeholders}} interpolated from the options (3rd arg).
        t: (key, defaultValue, options) => {
            const template = key in mockTranslations ? mockTranslations[key] : defaultValue;
            if (typeof template !== 'string') return key;
            return template.replace(/{{\s*(\w+)\s*}}/g, (_, name) => (options && options[name]) ?? '');
        },
    }),
}));

// Plain passthrough elements: these tests cover only the mobile toggle's
// accessible name, not framer-motion's reveal animation.
vi.mock('framer-motion', () => {
    const ReactLib = require('react');
    const passthrough = ({ initial, animate, exit, transition, ...rest }) => ReactLib.createElement('div', rest);
    return {
        motion: { div: passthrough },
        AnimatePresence: ({ children }) => ReactLib.createElement(ReactLib.Fragment, null, children),
        useReducedMotion: () => false,
    };
});

// eslint-disable-next-line import/first
import FlipCards from './FlipCards';

const ITEMS = [{ id: 'design', title: 'Web Design', description: 'Pixel-perfect layouts' }];

beforeEach(() => {
    mockTranslations = {};
});

// jsdom applies no CSS, so both the desktop flip card and the mobile tap-card
// (CSS-gated to opposite sides of the lg breakpoint) are present here: every
// card has two toggle buttons sharing one open state.
const getDesktopToggle = (name) =>
    screen.getAllByRole('button', { name }).find((button) => document.getElementById(button.getAttribute('aria-controls')));

describe('FlipCards mobile toggle label', () => {
    test('reads "Show details about {title}" closed and "Hide details about {title}" open', () => {
        render(<FlipCards items={ITEMS} />);

        userEvent.click(screen.getAllByRole('button', { name: 'Show details about Web Design' })[0]);

        const hideButtons = screen.getAllByRole('button', { name: 'Hide details about Web Design' });
        expect(hideButtons).toHaveLength(2);
        hideButtons.forEach((button) => expect(button).toHaveAttribute('aria-expanded', 'true'));
    });

    test('is translated via a11y.show_details / a11y.hide_details with the title interpolated', () => {
        mockTranslations = {
            'a11y.show_details': 'Показати деталі: {{title}}',
            'a11y.hide_details': 'Сховати деталі: {{title}}',
        };
        render(<FlipCards items={ITEMS} />);

        userEvent.click(screen.getAllByRole('button', { name: 'Показати деталі: Web Design' })[0]);

        expect(screen.getAllByRole('button', { name: 'Сховати деталі: Web Design' })).toHaveLength(2);
    });
});

describe('FlipCards headings', () => {
    test('renders card titles as level-3 headings (the section heading is an h2)', () => {
        render(<FlipCards items={ITEMS} />);

        expect(screen.getAllByRole('heading', { level: 3, name: 'Web Design' })).toHaveLength(2);
        expect(screen.queryByRole('heading', { level: 4 })).not.toBeInTheDocument();
    });
});

describe('FlipCards desktop flip card keyboard access', () => {
    test('has no tabIndex-ed or aria-labelled generic element - the only stops are native buttons', () => {
        const { container } = render(<FlipCards items={ITEMS} />);

        expect(container.querySelectorAll('[tabindex]')).toHaveLength(0);
        expect(container.querySelectorAll('div[aria-label]')).toHaveLength(0);
    });

    test('exposes a disclosure button whose back face is hidden from assistive tech until expanded', () => {
        render(<FlipCards items={ITEMS} />);
        const toggle = getDesktopToggle('Show details about Web Design');
        const backFace = document.getElementById(toggle.getAttribute('aria-controls'));

        expect(toggle).toHaveAttribute('aria-expanded', 'false');
        expect(backFace).toHaveTextContent('Pixel-perfect layouts');
        expect(backFace).toHaveAttribute('aria-hidden', 'true');

        userEvent.click(toggle);

        expect(toggle).toHaveAttribute('aria-expanded', 'true');
        expect(toggle).toHaveAccessibleName('Hide details about Web Design');
        expect(backFace).not.toHaveAttribute('aria-hidden');
        expect(screen.getAllByRole('region', { name: 'Hide details about Web Design' })[0]).toHaveTextContent('Pixel-perfect layouts');
    });

    test('flips with the keyboard: Tab reaches the desktop toggle first, Enter expands it', () => {
        render(<FlipCards items={ITEMS} />);
        const toggle = getDesktopToggle('Show details about Web Design');

        userEvent.tab();
        expect(toggle).toHaveFocus();
        userEvent.keyboard('{Enter}');

        expect(toggle).toHaveAttribute('aria-expanded', 'true');
    });

    test('keeps every id unique while both layouts are rendered and open', () => {
        const { container } = render(<FlipCards items={ITEMS} />);

        userEvent.click(getDesktopToggle('Show details about Web Design'));

        const ids = Array.from(container.querySelectorAll('[id]'), (element) => element.id);
        expect(new Set(ids).size).toBe(ids.length);
    });
});

describe('FlipCards surfaces', () => {
    // Owner decision: backdrop blur is reserved for the navbar.
    test('uses no backdrop blur on any face, panel or toggle', () => {
        const { container } = render(<FlipCards items={ITEMS} />);

        userEvent.click(getDesktopToggle('Show details about Web Design'));

        expect(container.querySelector('[class*="backdrop-blur"]')).toBeNull();
    });
});

describe('FlipCards layout', () => {
    // Side margins must match every other section: the grid fills the shared
    // section container, with no extra inset (p-4) or narrower cap (max-w-6xl).
    test('fills the section container without its own side inset or width cap', () => {
        render(<FlipCards items={ITEMS} />);

        const grid = screen.getByRole('list');
        expect(grid).toHaveClass('grid', 'w-full', 'gap-4');
        expect(grid).not.toHaveClass('max-w-6xl', 'p-4', 'mx-auto');
    });
});
