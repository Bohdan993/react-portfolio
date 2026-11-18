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

describe('FlipCards mobile toggle label', () => {
    test('reads "Show details about {title}" closed and "Hide details about {title}" open', () => {
        render(<FlipCards items={ITEMS} />);

        userEvent.click(screen.getByRole('button', { name: 'Show details about Web Design' }));

        expect(screen.getByRole('button', { name: 'Hide details about Web Design' })).toHaveAttribute('aria-expanded', 'true');
    });

    test('is translated via a11y.show_details / a11y.hide_details with the title interpolated', () => {
        mockTranslations = {
            'a11y.show_details': 'Показати деталі: {{title}}',
            'a11y.hide_details': 'Сховати деталі: {{title}}',
        };
        render(<FlipCards items={ITEMS} />);

        userEvent.click(screen.getByRole('button', { name: 'Показати деталі: Web Design' }));

        expect(screen.getByRole('button', { name: 'Сховати деталі: Web Design' })).toBeInTheDocument();
    });
});
