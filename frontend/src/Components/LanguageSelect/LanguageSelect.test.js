import React from 'react';
import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';

// mockI18n is mutated per-test before render(); the useTranslation() mock
// reads it at call time (during render), so reassigning it in each test
// before rendering is enough - no need to re-mock the whole module.
// eslint-disable-next-line jest/no-mocks-import
let mockI18n = { language: 'en', resolvedLanguage: 'en', changeLanguage: jest.fn() };

jest.mock('react-i18next', () => ({
    useTranslation: () => ({ t: (key) => key, i18n: mockI18n }),
}));

// eslint-disable-next-line import/first
import LanguageSelect from './LanguageSelect';

// The pre-fix component reads `localStorage.getItem("i18nextLng")` directly
// instead of the i18n instance - that's the real trigger for Bug B in
// production (i18next-browser-languagedetector persists the detected browser
// locale under this key). Setting it here alongside mockI18n reproduces the
// actual crash against the old code, not just a mocked-away scenario.
function setMockI18n(overrides) {
    mockI18n = { language: 'en', resolvedLanguage: 'en', changeLanguage: jest.fn(), ...overrides };
    const persisted = overrides.resolvedLanguage ?? overrides.language;
    if (persisted) {
        localStorage.setItem('i18nextLng', persisted);
    } else {
        localStorage.removeItem('i18nextLng');
    }
}

describe('LanguageSelect resolved-language handling', () => {
    afterEach(() => {
        setMockI18n({});
    });

    test('renders the EN label when the resolved language is "en"', () => {
        setMockI18n({ language: 'en', resolvedLanguage: 'en' });

        render(<LanguageSelect />);

        expect(screen.getByRole('button', { name: /EN/ })).toBeInTheDocument();
    });

    test('renders the УКР label when the resolved language is "uk"', () => {
        setMockI18n({ language: 'uk', resolvedLanguage: 'uk' });

        render(<LanguageSelect />);

        expect(screen.getByRole('button', { name: /УКР/ })).toBeInTheDocument();
    });

    test('strips the region subtag and renders УКР for "uk-UA" (the originally reported crash)', () => {
        setMockI18n({ language: 'uk-UA', resolvedLanguage: 'uk-UA' });

        expect(() => render(<LanguageSelect />)).not.toThrow();
        expect(screen.getByRole('button', { name: /УКР/ })).toBeInTheDocument();
    });

    test('strips the region subtag and renders EN for "en-US" (the broader crash case)', () => {
        setMockI18n({ language: 'en-US', resolvedLanguage: 'en-US' });

        expect(() => render(<LanguageSelect />)).not.toThrow();
        expect(screen.getByRole('button', { name: /EN/ })).toBeInTheDocument();
    });

    test('falls back to EN without crashing for a completely unrecognized language ("de")', () => {
        setMockI18n({ language: 'de', resolvedLanguage: 'de' });

        expect(() => render(<LanguageSelect />)).not.toThrow();
        expect(screen.getByRole('button', { name: /EN/ })).toBeInTheDocument();
    });

    test('falls back to EN without crashing when resolvedLanguage is undefined (offline/still-loading)', () => {
        setMockI18n({ language: undefined, resolvedLanguage: undefined });

        expect(() => render(<LanguageSelect />)).not.toThrow();
        expect(screen.getByRole('button', { name: /EN/ })).toBeInTheDocument();
    });

    test('falls back to EN without crashing when resolvedLanguage is explicitly null (not just undefined)', () => {
        // `i18n.resolvedLanguage || i18n.language || "en"` treats `null` and
        // `undefined` identically (both falsy), but that's not guaranteed by
        // construction if this ever gets refactored to `??` - lock the
        // current, correct behavior in with an explicit test.
        setMockI18n({ language: 'uk-UA', resolvedLanguage: null });

        expect(() => render(<LanguageSelect />)).not.toThrow();
        expect(screen.getByRole('button', { name: /УКР/ })).toBeInTheDocument();
    });

    test('strips all region/script subtags and renders EN for a triple-subtag locale ("zh-Hans-CN")', () => {
        setMockI18n({ language: 'zh-Hans-CN', resolvedLanguage: 'zh-Hans-CN' });

        expect(() => render(<LanguageSelect />)).not.toThrow();
        expect(screen.getByRole('button', { name: /EN/ })).toBeInTheDocument();
    });

    test('falls back to EN without crashing when language is an empty string', () => {
        setMockI18n({ language: '', resolvedLanguage: '' });

        expect(() => render(<LanguageSelect />)).not.toThrow();
        expect(screen.getByRole('button', { name: /EN/ })).toBeInTheDocument();
    });

    test('sets document.documentElement.lang to the base language code', () => {
        setMockI18n({ language: 'uk-UA', resolvedLanguage: 'uk-UA' });

        render(<LanguageSelect />);

        expect(document.documentElement.lang).toBe('uk');
    });
});
