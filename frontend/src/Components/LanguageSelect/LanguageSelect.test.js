import React from 'react';
import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

// mockI18n is mutated per-test before render(); the useTranslation() mock
// reads it at call time (during render), so reassigning it in each test
// before rendering is enough - no need to re-mock the whole module.
// eslint-disable-next-line jest/no-mocks-import
let mockI18n = { language: 'en', resolvedLanguage: 'en', changeLanguage: vi.fn() };

vi.mock('react-i18next', () => ({
    // Echo the key, or the i18next defaultValue (2nd arg) when one is given.
    useTranslation: () => ({
        t: (key, defaultValue) => (typeof defaultValue === 'string' ? defaultValue : key),
        i18n: mockI18n,
    }),
}));

// eslint-disable-next-line import/first
import LanguageSelect from './LanguageSelect';

// The pre-fix component reads `localStorage.getItem("i18nextLng")` directly
// instead of the i18n instance - that's the real trigger for Bug B in
// production (i18next-browser-languagedetector persists the detected browser
// locale under this key). Setting it here alongside mockI18n reproduces the
// actual crash against the old code, not just a mocked-away scenario.
function setMockI18n(overrides) {
    mockI18n = { language: 'en', resolvedLanguage: 'en', changeLanguage: vi.fn(), ...overrides };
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

describe('LanguageSelect menu button', () => {
    afterEach(() => {
        setMockI18n({});
    });

    function getTrigger() {
        return screen.getByRole('button', { name: /Change language/ });
    }

    test('trigger exposes a menu popup and an accessible name that says what it does', () => {
        setMockI18n({ language: 'en', resolvedLanguage: 'en' });

        render(<LanguageSelect />);

        const trigger = getTrigger();
        expect(trigger).toHaveAccessibleName('EN (English). Change language');
        expect(trigger).toHaveAttribute('aria-haspopup', 'true');
        expect(trigger).toHaveAttribute('aria-expanded', 'false');
        expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    });

    test('clicking the trigger toggles aria-expanded and shows the controlled menu', () => {
        setMockI18n({ language: 'en', resolvedLanguage: 'en' });
        render(<LanguageSelect />);
        const trigger = getTrigger();

        userEvent.click(trigger);

        expect(trigger).toHaveAttribute('aria-expanded', 'true');
        const menu = screen.getByRole('menu');
        expect(trigger).toHaveAttribute('aria-controls', menu.id);
        expect(menu).toHaveAccessibleName('select_language');

        userEvent.click(trigger);

        expect(trigger).toHaveAttribute('aria-expanded', 'false');
        expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    });

    test('menu items carry the right lang attribute and checked state for the current language', () => {
        setMockI18n({ language: 'uk-UA', resolvedLanguage: 'uk-UA' });
        render(<LanguageSelect />);

        userEvent.click(getTrigger());

        const english = screen.getByRole('menuitemradio', { name: /EN/ });
        const ukrainian = screen.getByRole('menuitemradio', { name: /УКР/ });
        expect(english).toHaveAttribute('lang', 'en');
        expect(ukrainian).toHaveAttribute('lang', 'uk');
        expect(english).toHaveAttribute('aria-checked', 'false');
        expect(ukrainian).toHaveAttribute('aria-checked', 'true');
    });

    test('opening the menu moves focus to the current language item', () => {
        setMockI18n({ language: 'uk', resolvedLanguage: 'uk' });
        render(<LanguageSelect />);

        userEvent.click(getTrigger());

        expect(screen.getByRole('menuitemradio', { name: /УКР/ })).toHaveFocus();
    });

    test('keyboard: Enter opens, arrows move between items, Enter selects, closes and refocuses the trigger', () => {
        setMockI18n({ language: 'en', resolvedLanguage: 'en' });
        render(<LanguageSelect />);
        const trigger = getTrigger();

        userEvent.tab();
        expect(trigger).toHaveFocus();
        userEvent.keyboard('{Enter}');
        expect(screen.getByRole('menuitemradio', { name: /EN/ })).toHaveFocus();

        userEvent.keyboard('{ArrowDown}');
        expect(screen.getByRole('menuitemradio', { name: /УКР/ })).toHaveFocus();
        userEvent.keyboard('{ArrowUp}');
        expect(screen.getByRole('menuitemradio', { name: /EN/ })).toHaveFocus();
        userEvent.keyboard('{ArrowUp}');
        expect(screen.getByRole('menuitemradio', { name: /УКР/ })).toHaveFocus();

        userEvent.keyboard('{Enter}');

        expect(mockI18n.changeLanguage).toHaveBeenCalledWith('uk');
        expect(trigger).toHaveAttribute('aria-expanded', 'false');
        expect(trigger).toHaveFocus();
    });

    test('keyboard: Space selects the focused item', () => {
        setMockI18n({ language: 'en', resolvedLanguage: 'en' });
        render(<LanguageSelect />);
        userEvent.click(getTrigger());

        userEvent.keyboard('{ArrowDown}');
        userEvent.keyboard(' ');

        expect(mockI18n.changeLanguage).toHaveBeenCalledWith('uk');
        expect(getTrigger()).toHaveFocus();
    });

    test('Escape closes the menu without selecting and returns focus to the trigger', () => {
        setMockI18n({ language: 'en', resolvedLanguage: 'en' });
        render(<LanguageSelect />);
        const trigger = getTrigger();
        userEvent.click(trigger);

        userEvent.keyboard('{Escape}');

        expect(trigger).toHaveAttribute('aria-expanded', 'false');
        expect(screen.queryByRole('menu')).not.toBeInTheDocument();
        expect(trigger).toHaveFocus();
        expect(mockI18n.changeLanguage).not.toHaveBeenCalled();
    });

    test('Tab closes the menu without selecting', () => {
        setMockI18n({ language: 'en', resolvedLanguage: 'en' });
        render(<LanguageSelect />);
        const trigger = getTrigger();
        userEvent.click(trigger);

        userEvent.tab();

        expect(trigger).toHaveAttribute('aria-expanded', 'false');
        expect(screen.queryByRole('menu')).not.toBeInTheDocument();
        expect(mockI18n.changeLanguage).not.toHaveBeenCalled();
    });

    test('clicking outside closes the menu', () => {
        setMockI18n({ language: 'en', resolvedLanguage: 'en' });
        render(<LanguageSelect />);
        const trigger = getTrigger();
        userEvent.click(trigger);

        userEvent.click(document.body);

        expect(trigger).toHaveAttribute('aria-expanded', 'false');
        expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    });

    test('clicking an item selects it, closes the menu and returns focus to the trigger', () => {
        setMockI18n({ language: 'en', resolvedLanguage: 'en' });
        render(<LanguageSelect />);
        const trigger = getTrigger();
        userEvent.click(trigger);

        userEvent.click(screen.getByRole('menuitemradio', { name: /УКР/ }));

        expect(mockI18n.changeLanguage).toHaveBeenCalledWith('uk');
        expect(trigger).toHaveAttribute('aria-expanded', 'false');
        expect(trigger).toHaveFocus();
    });

    test('marks a handled Escape as defaultPrevented so an enclosing dialog can ignore it', () => {
        setMockI18n({ language: 'en', resolvedLanguage: 'en' });
        render(<LanguageSelect />);
        userEvent.click(getTrigger());

        const notPrevented = fireEvent.keyDown(screen.getByRole('menuitemradio', { name: /EN/ }), { key: 'Escape' });

        expect(notPrevented).toBe(false);
    });

    test('two instances get distinct ids, each trigger wired to its own menu and label', () => {
        setMockI18n({ language: 'en', resolvedLanguage: 'en' });
        render(<><LanguageSelect /><LanguageSelect /></>);

        const triggers = screen.getAllByRole('button', { name: /Change language/ });
        const menuIds = triggers.map((trigger) => trigger.getAttribute('aria-controls'));
        expect(new Set(menuIds).size).toBe(2);

        triggers.forEach((trigger, index) => {
            const menu = document.getElementById(menuIds[index]);
            expect(trigger.parentElement).toContainElement(menu);
            const label = document.getElementById(menu.getAttribute('aria-labelledby'));
            expect(trigger.parentElement).toContainElement(label);
        });

        userEvent.click(triggers[1]);
        expect(screen.getByRole('menu')).toHaveAttribute('id', menuIds[1]);
    });

    test('menuClassName replaces the default below-right popup position', () => {
        setMockI18n({ language: 'en', resolvedLanguage: 'en' });
        render(<><LanguageSelect /><LanguageSelect menuClassName="left-0 bottom-full mb-2" /></>);

        const [defaultPopup, customPopup] = screen.getAllByRole('button', { name: /Change language/ })
            .map((trigger) => document.getElementById(trigger.getAttribute('aria-controls')).parentElement);

        expect(defaultPopup).toHaveClass('absolute', 'right-0', 'top-full', 'mt-2');
        expect(customPopup).toHaveClass('absolute', 'left-0', 'bottom-full', 'mb-2');
        expect(customPopup).not.toHaveClass('top-full');
        expect(customPopup).not.toHaveClass('right-0');
    });

    test('updates <html lang> after a language is selected', () => {
        setMockI18n({ language: 'en', resolvedLanguage: 'en' });
        // Mirror the real i18n instance: changeLanguage updates the resolved
        // language that the next render reads.
        mockI18n.changeLanguage = vi.fn((lng) => {
            mockI18n.language = lng;
            mockI18n.resolvedLanguage = lng;
        });
        render(<LanguageSelect />);
        expect(document.documentElement.lang).toBe('en');

        userEvent.click(getTrigger());
        userEvent.click(screen.getByRole('menuitemradio', { name: /УКР/ }));

        expect(document.documentElement.lang).toBe('uk');
        expect(getTrigger()).toHaveAccessibleName('УКР (Українська). Change language');
    });
});
