import React from 'react';
import '@testing-library/jest-dom';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('react-i18next', () => ({
    useTranslation: () => ({
        // Echo the key, or the i18next defaultValue (2nd arg) when one is given.
        t: (key, defaultValue) => (typeof defaultValue === 'string' ? defaultValue : key),
        i18n: { language: 'en', resolvedLanguage: 'en', changeLanguage: vi.fn() },
    }),
}));

// framer-motion's real timers/exit-animation lifecycle are unrelated to the
// a11y change under test (span -> button) and are a known source of
// act()-warning flakiness in jsdom; replace with plain passthrough elements
// so these tests exercise only the open/close state logic.
vi.mock('framer-motion', () => {
    const ReactLib = require('react');

    const FRAMER_ONLY_PROPS = [
        'initial', 'animate', 'exit', 'transition', 'variants',
        'custom', 'whileHover', 'whileInView', 'whileTap', 'layout', 'layoutId',
    ];

    const stripFramerProps = (props) => {
        const rest = {};
        Object.keys(props).forEach((key) => {
            if (!FRAMER_ONLY_PROPS.includes(key)) {
                rest[key] = props[key];
            }
        });
        return rest;
    };

    const passthrough = ReactLib.forwardRef(({ children, ...props }, ref) => (
        <div ref={ref} {...stripFramerProps(props)}>{children}</div>
    ));

    return {
        motion: new Proxy({}, { get: () => passthrough }),
        AnimatePresence: ({ children }) => <>{children}</>,
    };
});

// LanguageSelect is unrelated to the menu behavior under test (and has its
// own test file); stub it so these tests don't depend on its implementation.
vi.mock('../LanguageSelect', () => ({
    LanguageSelect: () => null,
}));

// eslint-disable-next-line import/first
import Navbar from './Navbar';

describe('Navbar mobile menu controls', () => {
    test('the open-menu control renders as a real <button> with an accessible label', () => {
        render(<Navbar />);

        const openButton = screen.getByRole('button', { name: 'Open menu' });
        expect(openButton.tagName).toBe('BUTTON');
        expect(openButton).toHaveAttribute('type', 'button');
    });

    test('the close-menu control is absent until the menu is opened', () => {
        render(<Navbar />);

        expect(screen.queryByRole('button', { name: 'Close menu' })).not.toBeInTheDocument();
    });

    test('activating the open-menu button reveals a real <button> "Close menu" control', async () => {
        render(<Navbar />);

        userEvent.click(screen.getByRole('button', { name: 'Open menu' }));

        const closeButton = await screen.findByRole('button', { name: 'Close menu' });
        expect(closeButton.tagName).toBe('BUTTON');
        expect(closeButton).toHaveAttribute('type', 'button');
    });

    test('activating the close-menu button toggles the menu back closed', async () => {
        render(<Navbar />);

        userEvent.click(screen.getByRole('button', { name: 'Open menu' }));
        const closeButton = await screen.findByRole('button', { name: 'Close menu' });

        userEvent.click(closeButton);

        await waitFor(() => {
            expect(screen.queryByRole('button', { name: 'Close menu' })).not.toBeInTheDocument();
        });
    });
});

describe('Navbar mobile menu focus management', () => {
    const openMenu = async () => {
        const openButton = screen.getByRole('button', { name: 'Open menu' });
        userEvent.click(openButton);
        const dialog = await screen.findByRole('dialog', { name: 'Menu' });
        return { openButton, dialog };
    };

    test('the open-menu button reports aria-expanded false -> true and controls the drawer', async () => {
        render(<Navbar />);
        const openButton = screen.getByRole('button', { name: 'Open menu' });
        expect(openButton).toHaveAttribute('aria-expanded', 'false');

        const { dialog } = await openMenu();

        expect(openButton).toHaveAttribute('aria-expanded', 'true');
        expect(openButton.getAttribute('aria-controls')).toBe(dialog.id);
        expect(dialog.id).not.toBe('');
    });

    test('the open drawer is a modal dialog', async () => {
        render(<Navbar />);
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

        const { dialog } = await openMenu();

        expect(dialog).toHaveAttribute('aria-modal', 'true');
    });

    test('focus moves to the close button when the menu opens', async () => {
        render(<Navbar />);

        await openMenu();

        await waitFor(() => {
            expect(screen.getByRole('button', { name: 'Close menu' })).toHaveFocus();
        });
    });

    test('Tab from the last item wraps to the first, Shift+Tab from the first wraps to the last', async () => {
        render(<Navbar />);
        const { dialog } = await openMenu();
        const closeButton = screen.getByRole('button', { name: 'Close menu' });
        const drawerLinks = dialog.querySelectorAll('a');
        const lastLink = drawerLinks[drawerLinks.length - 1];

        lastLink.focus();
        userEvent.tab();
        expect(closeButton).toHaveFocus();

        userEvent.tab({ shift: true });
        expect(lastLink).toHaveFocus();
    });

    test('Escape closes the menu and returns focus to the open-menu button', async () => {
        render(<Navbar />);
        const { openButton } = await openMenu();

        userEvent.keyboard('{Escape}');

        await waitFor(() => {
            expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        });
        expect(openButton).toHaveAttribute('aria-expanded', 'false');
        expect(openButton).toHaveFocus();
    });

    test('the close button returns focus to the open-menu button', async () => {
        render(<Navbar />);
        const { openButton } = await openMenu();

        userEvent.click(screen.getByRole('button', { name: 'Close menu' }));

        await waitFor(() => {
            expect(openButton).toHaveFocus();
        });
    });

    test('#root is inert and aria-hidden while the menu is open, and restored after close', async () => {
        const appRoot = document.createElement('div');
        appRoot.id = 'root';
        document.body.appendChild(appRoot);
        render(<Navbar />, { container: appRoot });

        await openMenu();
        expect(appRoot).toHaveAttribute('inert');
        expect(appRoot).toHaveAttribute('aria-hidden', 'true');

        userEvent.click(screen.getByRole('button', { name: 'Close menu' }));

        await waitFor(() => {
            expect(appRoot).not.toHaveAttribute('inert');
        });
        expect(appRoot).not.toHaveAttribute('aria-hidden');
    });
});

describe('Navbar active-section nav pill', () => {
    // Primary desktop nav links live directly under `.app__navbar-links > li`;
    // the mobile-menu duplicate list (rendered only while toggled open) does
    // not carry `aria-current`/`active`, so scoping to the first list avoids
    // false positives/negatives from that duplicate markup.
    const getPrimaryLinks = (container) =>
        Array.from(container.querySelectorAll('.app__navbar-links a'));

    test.each([
        ['home', 0],
        ['about', 1],
        ['work', 2],
        ['skills', 3],
        ['footer', 4],
    ])('marks exactly the %s link as aria-current="page" when active="%s"', (activeId, expectedIndex) => {
        const { container } = render(<Navbar active={activeId} />);

        const links = getPrimaryLinks(container);
        const currentLinks = links.filter((link) => link.getAttribute('aria-current') === 'page');

        expect(currentLinks).toHaveLength(1);
        expect(currentLinks[0]).toBe(links[expectedIndex]);
    });

    test('applies the "active" class to the matching <li> parent only', () => {
        const { container } = render(<Navbar active="skills" />);

        const items = Array.from(container.querySelectorAll('.app__navbar-links > li'));
        const activeItems = items.filter((li) => li.classList.contains('active'));

        expect(activeItems).toHaveLength(1);

        const activeLink = activeItems[0].querySelector('a');
        expect(activeLink).toHaveAttribute('aria-current', 'page');
        expect(activeLink).toHaveTextContent('skills');
    });

    test('renders no aria-current and no active class when the "active" prop is omitted', () => {
        const { container } = render(<Navbar />);

        const links = getPrimaryLinks(container);
        expect(links.some((link) => link.hasAttribute('aria-current'))).toBe(false);

        const items = Array.from(container.querySelectorAll('.app__navbar-links > li'));
        expect(items.some((li) => li.classList.contains('active'))).toBe(false);
    });

    test('renders no aria-current and no active class when "active" does not match any item id', () => {
        const { container } = render(<Navbar active="does-not-exist" />);

        const links = getPrimaryLinks(container);
        expect(links.some((link) => link.hasAttribute('aria-current'))).toBe(false);

        const items = Array.from(container.querySelectorAll('.app__navbar-links > li'));
        expect(items.some((li) => li.classList.contains('active'))).toBe(false);
    });
});
