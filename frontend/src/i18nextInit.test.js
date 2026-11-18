import React, { Suspense } from 'react';
import '@testing-library/jest-dom';
import { act, render, screen } from '@testing-library/react';
import { useTranslation } from 'react-i18next';

// Records every network request made while the real i18n module initialises
// and renders. Plain arrays (not vi.fn) because the Vitest config uses
// `mockReset: true`, which would wipe vi.fn call history between hooks and tests.
const fetchCalls = [];
const xhrOpenCalls = [];

let i18n;

const TranslatedHome = () => {
    const { t } = useTranslation();

    return <p>{t('home')}</p>;
};

beforeAll(async () => {
    localStorage.clear();

    globalThis.fetch = (...args) => {
        fetchCalls.push(args);

        return Promise.reject(new Error('Network access is not allowed in this test'));
    };

    const originalOpen = XMLHttpRequest.prototype.open;
    XMLHttpRequest.prototype.open = function open(...args) {
        xhrOpenCalls.push(args);

        return originalOpen.apply(this, args);
    };

    // Import after the network stubs are in place so any request fired during init is caught.
    ({ default: i18n } = await import('./i18nextInit'));
});

describe('i18nextInit', () => {
    test('is initialised synchronously on import with en and uk resources bundled', () => {
        expect(i18n.isInitialized).toBe(true);
        expect(i18n.hasResourceBundle('en', 'translation')).toBe(true);
        expect(i18n.hasResourceBundle('uk', 'translation')).toBe(true);
        expect(i18n.getFixedT('en')('home')).toBe('Home');
        expect(i18n.getFixedT('uk')('home')).toBe('Головна');
    });

    test('renders translated text on the first render without suspending or fetching', () => {
        render(
            <Suspense fallback={<span>loading translations</span>}>
                <TranslatedHome />
            </Suspense>
        );

        expect(screen.getByText('Home')).toBeInTheDocument();
        expect(screen.queryByText('loading translations')).not.toBeInTheDocument();
        expect(fetchCalls).toHaveLength(0);
        expect(xhrOpenCalls).toHaveLength(0);
    });

    test('switches strings when the language changes to uk', async () => {
        render(<TranslatedHome />);
        expect(screen.getByText('Home')).toBeInTheDocument();

        await act(async () => {
            await i18n.changeLanguage('uk');
        });

        expect(screen.getByText('Головна')).toBeInTheDocument();
        expect(fetchCalls).toHaveLength(0);
        expect(xhrOpenCalls).toHaveLength(0);

        await act(async () => {
            await i18n.changeLanguage('en');
        });
    });

    // i18next 21 uses JSON v4 plural suffixes (_one/_few/_many/_other), not v3's _plural/_0/_1/_2.
    test('a11y.works_shown pluralizes correctly in English', () => {
        const t = i18n.getFixedT('en');

        expect(t('a11y.works_shown', { count: 1 })).toBe('Showing 1 project');
        expect(t('a11y.works_shown', { count: 0 })).toBe('Showing 0 projects');
        expect(t('a11y.works_shown', { count: 2 })).toBe('Showing 2 projects');
    });

    test.each([
        [1, 'Показано 1 проєкт'],
        [2, 'Показано 2 проєкти'],
        [5, 'Показано 5 проєктів'],
        [11, 'Показано 11 проєктів'],
        [21, 'Показано 21 проєкт'],
        [22, 'Показано 22 проєкти'],
    ])('a11y.works_shown pluralizes correctly in Ukrainian for %i', (count, expected) => {
        expect(i18n.getFixedT('uk')('a11y.works_shown', { count })).toBe(expected);
    });

    test('a11y.opens_new_tab interpolates the link label in both languages', () => {
        expect(i18n.getFixedT('en')('a11y.opens_new_tab', { label: 'GitHub' })).toBe('GitHub (opens in a new tab)');
        expect(i18n.getFixedT('uk')('a11y.opens_new_tab', { label: 'GitHub' })).toBe('GitHub (відкривається в новій вкладці)');
    });
});
