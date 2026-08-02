import React from 'react';
import '@testing-library/jest-dom';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

jest.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: (key) => key,
        i18n: { language: 'en', resolvedLanguage: 'en', changeLanguage: jest.fn() },
    }),
}));

// framer-motion's real timers/exit-animation lifecycle are unrelated to the
// a11y change under test (span -> button) and are a known source of
// act()-warning flakiness in jsdom; replace with plain passthrough elements
// so these tests exercise only the open/close state logic.
jest.mock('framer-motion', () => {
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
