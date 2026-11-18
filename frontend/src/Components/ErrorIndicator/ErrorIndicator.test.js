import React from 'react';
import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';

// Records every t() call as [key, defaultValue] and echoes the key, so a
// rendered key proves the text went through t() (plain array, not vi.fn,
// because the Vitest config's `mockReset: true` wipes vi.fn history).
const { tCalls } = vi.hoisted(() => ({ tCalls: [] }));

vi.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: (key, defaultValue) => {
            tCalls.push([key, defaultValue]);
            return key;
        },
        i18n: { language: 'en', resolvedLanguage: 'en', changeLanguage: vi.fn() },
    }),
}));

// eslint-disable-next-line import/first
import ErrorIndicator from './ErrorIndicator';

beforeEach(() => {
    tCalls.length = 0;
});

describe('ErrorIndicator', () => {
    test('routes every message through t() with the current English text as default', () => {
        render(<ErrorIndicator />);

        expect(screen.getByText('errors.boom')).toHaveClass('boom');
        expect(screen.getByText('errors.something_wrong')).toBeInTheDocument();
        expect(screen.getByText('errors.specialists_on_it')).toBeInTheDocument();
        expect(tCalls).toEqual(expect.arrayContaining([
            ['errors.boom', 'BOOM!'],
            ['errors.something_wrong', 'something has gone terribly wrong'],
            ['errors.specialists_on_it', '(but we have already set specialists to fix it)'],
        ]));
    });
});
