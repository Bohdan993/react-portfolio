import React from 'react';
import '@testing-library/jest-dom';
import { render, screen, waitFor, within, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

let mockTranslations = {};

vi.mock('react-i18next', () => ({
    useTranslation: () => ({
        // A per-test translation when set, else echo the key, or the i18next
        // defaultValue (2nd arg) when one is given.
        t: (key, defaultValue) => {
            if (key in mockTranslations) return mockTranslations[key];
            return typeof defaultValue === 'string' ? defaultValue : key;
        },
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

// LanguageSelect is NOT stubbed: the mobile drawer now contains a second
// instance, and its focus trap / Escape handling must cooperate with the
// real menu button (its own behavior is covered in LanguageSelect.test.js).

// eslint-disable-next-line import/first
import Navbar from './Navbar';
// eslint-disable-next-line import/first
import Navigation from '../Navigation/Navigation';
// eslint-disable-next-line import/first
import enTranslation from '../../locales/en/translation.json';
// eslint-disable-next-line import/first
import ukTranslation from '../../locales/uk/translation.json';

beforeEach(() => {
    mockTranslations = {};
});

describe('Navbar logo', () => {
    test('the logo alt names the site owner, not the word "logo"', () => {
        render(<Navbar />);

        expect(screen.getByRole('img', { name: 'Bohdan Trush' })).toBeInTheDocument();
        expect(screen.queryByRole('img', { name: 'logo' })).not.toBeInTheDocument();
    });

    test('the logo alt is translated via a11y.logo_alt', () => {
        mockTranslations = { 'a11y.logo_alt': 'Богдан Труш' };
        render(<Navbar />);

        expect(screen.getByRole('img', { name: 'Богдан Труш' })).toBeInTheDocument();
    });

    // The logo is sized by height so it always clears the bar: bar h-20 (80px)
    // from lg up, h-16 (64px) below; 72px / 56px leave 4px above and below
    // (a fixed width used to overflow the bar - measured in a real browser).
    test('the logo is height-constrained so it fits inside the navbar with clear space', () => {
        render(<Navbar />);

        const logo = screen.getByRole('img', { name: 'Bohdan Trush' });
        expect(logo).toHaveClass('h-18', 'max-lg:h-14', 'max-sm:h-12', 'w-auto');
        expect(logo.className).not.toMatch(/(^|\s)(xxxl:)?w-\[/);
    });
});

describe('Navbar landmark and contrast', () => {
    test('the <nav> landmark has an accessible name', () => {
        render(<Navbar />);

        expect(screen.getByRole('navigation', { name: 'Main navigation' })).toBeInTheDocument();
    });

    test('the open-menu icon is secondary-dark on a white disc (~5:1), the shared round-button look', () => {
        render(<Navbar />);

        const button = screen.getByRole('button', { name: 'Open menu' });
        expect(button).toHaveClass('bg-white', 'text-secondary-dark');
        expect(button).not.toHaveClass('text-white');
    });

    test('the close icon and drawer-link hover use passing color pairs', async () => {
        render(<Navbar />);
        userEvent.click(screen.getByRole('button', { name: 'Open menu' }));
        const dialog = await screen.findByRole('dialog', { name: 'Menu' });

        const closeButton = screen.getByRole('button', { name: 'Close menu' });
        expect(closeButton).toHaveClass('text-secondary-dark');
        expect(closeButton).not.toHaveClass('text-secondary');

        dialog.querySelectorAll('a').forEach((link) => {
            expect(link).toHaveClass('hover:bg-secondary-dark', 'hover:text-white');
            expect(link).not.toHaveClass('hover:bg-secondary-hover');
            expect(link).not.toHaveClass('hover:text-secondary-dark');
        });
    });
});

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
        const languageTrigger = within(dialog).getByRole('button', { name: /Change language/ });

        lastLink.focus();
        userEvent.tab();
        expect(languageTrigger).toHaveFocus();

        userEvent.tab();
        expect(closeButton).toHaveFocus();

        userEvent.tab({ shift: true });
        expect(languageTrigger).toHaveFocus();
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

describe('Navbar language switcher in the mobile drawer', () => {
    const openDrawer = async () => {
        const openButton = screen.getByRole('button', { name: 'Open menu' });
        userEvent.click(openButton);
        const dialog = await screen.findByRole('dialog', { name: 'Menu' });
        const languageTrigger = within(dialog).getByRole('button', { name: /Change language/ });
        return { openButton, dialog, languageTrigger };
    };

    test('the open drawer contains a language switcher (WCAG 1.4.10: not desktop-only)', async () => {
        render(<Navbar />);

        const { languageTrigger } = await openDrawer();

        expect(languageTrigger).toHaveAttribute('aria-haspopup', 'true');
    });

    test('the desktop and drawer instances use distinct ids, each trigger controlling its own menu', async () => {
        render(<Navbar />);
        await openDrawer();

        const triggers = screen.getAllByRole('button', { name: /Change language/ });
        expect(triggers).toHaveLength(2);

        const menuIds = triggers.map((trigger) => trigger.getAttribute('aria-controls'));
        expect(new Set(menuIds).size).toBe(2);
        triggers.forEach((trigger, index) => {
            const menu = document.getElementById(menuIds[index]);
            expect(menu).toHaveAttribute('role', 'menu');
            expect(trigger.parentElement).toContainElement(menu);
        });

        const allIds = Array.from(document.querySelectorAll('[id]')).map((element) => element.id);
        expect(new Set(allIds).size).toBe(allIds.length);
    });

    test('the drawer instance opens its menu upward and left-aligned so it fits inside the drawer', async () => {
        render(<Navbar />);
        const { languageTrigger } = await openDrawer();

        const popup = document.getElementById(languageTrigger.getAttribute('aria-controls')).parentElement;

        expect(popup).toHaveClass('bottom-full', 'left-0');
        expect(popup).not.toHaveClass('top-full');
    });

    test('Escape closes only the open language menu first, a second Escape closes the drawer', async () => {
        render(<Navbar />);
        const { openButton, dialog, languageTrigger } = await openDrawer();
        userEvent.click(languageTrigger);
        expect(within(dialog).getByRole('menuitemradio', { name: /EN/ })).toHaveFocus();

        userEvent.keyboard('{Escape}');

        expect(languageTrigger).toHaveAttribute('aria-expanded', 'false');
        expect(screen.getByRole('dialog', { name: 'Menu' })).toBeInTheDocument();
        expect(languageTrigger).toHaveFocus();

        userEvent.keyboard('{Escape}');

        await waitFor(() => {
            expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        });
        expect(openButton).toHaveFocus();
    });

    test('Tab from an open language menu item closes it and wraps to the close button', async () => {
        render(<Navbar />);
        const { languageTrigger } = await openDrawer();
        userEvent.click(languageTrigger);

        userEvent.tab();

        expect(languageTrigger).toHaveAttribute('aria-expanded', 'false');
        expect(screen.getByRole('button', { name: 'Close menu' })).toHaveFocus();
    });

    test('choosing a language keeps the drawer open with focus back on its trigger', async () => {
        render(<Navbar />);
        const { dialog, languageTrigger } = await openDrawer();
        userEvent.click(languageTrigger);

        userEvent.click(within(dialog).getByRole('menuitemradio', { name: /УКР/ }));

        expect(screen.getByRole('dialog', { name: 'Menu' })).toBeInTheDocument();
        expect(languageTrigger).toHaveFocus();
    });
});

describe('Navbar desktop links scroller', () => {
    const getDesktopList = (container) => container.querySelector('ul.app__navbar-links');

    test('the list is a shrinkable, width-limited, centered region that never pushes the logo or language select out', () => {
        const { container } = render(<Navbar />);

        const list = getDesktopList(container);
        expect(list).toHaveClass('min-w-0', 'flex-1', 'mx-auto');
        expect(list.className).toMatch(/(^|\s)max-w-\[[^\]]+\]/);
    });

    test('the list scrolls horizontally with the scrollbar hidden in every engine', () => {
        const { container } = render(<Navbar />);

        const list = getDesktopList(container);
        expect(list).toHaveClass(
            'overflow-x-auto',
            'overflow-y-hidden',
            '[scrollbar-width:none]',
            '[&::-webkit-scrollbar]:hidden',
        );
    });

    test('overflowing content keeps its first and last link reachable (auto margins, not justify-center)', () => {
        const { container } = render(<Navbar />);

        const list = getDesktopList(container);
        expect(list).not.toHaveClass('justify-center');
        expect(list).toHaveClass('[&>:first-child]:ml-auto', '[&>:last-child]:mr-auto');
    });

    test('items never wrap or shrink', () => {
        const { container } = render(<Navbar />);

        const items = Array.from(getDesktopList(container).children);
        expect(items).toHaveLength(7);
        items.forEach((item) => {
            expect(item).toHaveClass('shrink-0');
            expect(item.querySelector('a')).toHaveClass('whitespace-nowrap');
        });
    });

    // Chrome does not scroll a nested scroller to a partly clipped focused
    // child (verified in a real browser), so the list reveals it itself.
    const mockRects = (list, link, listRect, linkRect) => {
        list.getBoundingClientRect = () => listRect;
        link.getBoundingClientRect = () => linkRect;
        list.scrollBy = vi.fn();
    };

    test('focusing a link clipped on the right scrolls the list just enough to reveal it', () => {
        const { container } = render(<Navbar />);
        const list = getDesktopList(container);
        const link = list.querySelector('a[href="#footer"]');
        mockRects(list, link, { left: 100, right: 500 }, { left: 450, right: 540 });

        fireEvent.focus(link);

        expect(list.scrollBy).toHaveBeenCalledWith(expect.objectContaining({ left: 44 }));
    });

    test('focusing a link clipped on the left scrolls the list back by the hidden amount', () => {
        const { container } = render(<Navbar />);
        const list = getDesktopList(container);
        const link = list.querySelector('a[href="#home"]');
        mockRects(list, link, { left: 100, right: 500 }, { left: 60, right: 150 });

        fireEvent.focus(link);

        expect(list.scrollBy).toHaveBeenCalledWith(expect.objectContaining({ left: -44 }));
    });

    test('focusing a fully visible link does not scroll the list', () => {
        const { container } = render(<Navbar />);
        const list = getDesktopList(container);
        const link = list.querySelector('a[href="#about"]');
        mockRects(list, link, { left: 100, right: 500 }, { left: 200, right: 300 });

        fireEvent.focus(link);

        expect(list.scrollBy).not.toHaveBeenCalled();
    });

    test('when the active section changes, its clipped link is scrolled into view', () => {
        const { container, rerender } = render(<Navbar active="home" />);
        const list = getDesktopList(container);
        const link = list.querySelector('a[href="#footer"]');
        mockRects(list, link, { left: 100, right: 500 }, { left: 450, right: 540 });

        rerender(<Navbar active="footer" />);

        expect(list.scrollBy).toHaveBeenCalledWith(expect.objectContaining({ left: 44 }));
    });

    test('the list stays desktop-only and keeps the seven links in order', () => {
        const { container } = render(<Navbar />);

        const list = getDesktopList(container);
        expect(list).toHaveClass('max-lg:hidden');
        expect(Array.from(list.querySelectorAll('a')).map((link) => link.getAttribute('href'))).toEqual([
            '#home', '#work', '#numbers', '#about', '#skills', '#testimonial', '#footer',
        ]);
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
        ['work', 1],
        ['numbers', 2],
        ['about', 3],
        ['skills', 4],
        ['testimonial', 5],
        ['footer', 6],
    ])('marks exactly the %s link as aria-current="location" when active="%s"', (activeId, expectedIndex) => {
        const { container } = render(<Navbar active={activeId} />);

        const links = getPrimaryLinks(container);
        const currentLinks = links.filter((link) => link.getAttribute('aria-current') === 'location');

        expect(currentLinks).toHaveLength(1);
        expect(currentLinks[0]).toBe(links[expectedIndex]);
    });

    test('lists the links in page order (same as the section dots), including Testimonials', () => {
        const { container } = render(<><Navbar /><Navigation /></>);

        const navbarHrefs = getPrimaryLinks(container).map((link) => link.getAttribute('href'));
        const dotHrefs = Array.from(container.querySelectorAll('.app__navigation a'))
            .map((link) => link.getAttribute('href'));

        expect(navbarHrefs).toEqual(['#home', '#work', '#numbers', '#about', '#skills', '#testimonial', '#footer']);
        expect(navbarHrefs).toEqual(dotHrefs);
    });

    test('the Testimonials link is labelled and points at #testimonial', () => {
        render(<Navbar />);

        expect(screen.getByRole('link', { name: 'Testimonials' })).toHaveAttribute('href', '#testimonial');
    });

    test('the mobile drawer lists the same links in the same order', async () => {
        render(<Navbar />);
        userEvent.click(screen.getByRole('button', { name: 'Open menu' }));
        const dialog = await screen.findByRole('dialog', { name: 'Menu' });

        const hrefs = Array.from(dialog.querySelectorAll('a')).map((link) => link.getAttribute('href'));

        expect(hrefs).toEqual(['#home', '#work', '#numbers', '#about', '#skills', '#testimonial', '#footer']);
    });

    test('both locale files define the Testimonials nav label', () => {
        expect(enTranslation.testimonials).toBe('Testimonials');
        expect(typeof ukTranslation.testimonials).toBe('string');
        expect(ukTranslation.testimonials).not.toBe('');
    });

    test('applies the "active" class to the matching <li> parent only', () => {
        const { container } = render(<Navbar active="skills" />);

        const items = Array.from(container.querySelectorAll('.app__navbar-links > li'));
        const activeItems = items.filter((li) => li.classList.contains('active'));

        expect(activeItems).toHaveLength(1);

        const activeLink = activeItems[0].querySelector('a');
        expect(activeLink).toHaveAttribute('aria-current', 'location');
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
