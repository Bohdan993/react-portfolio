import React from 'react';
import '@testing-library/jest-dom';
import { render, screen, fireEvent, waitForElementToBeRemoved } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('react-i18next', () => ({
    useTranslation: () => ({
        // Returns the defaultValue (2nd arg) with {{placeholders}}
        // interpolated, or the key when no default is given - the same
        // fallback real i18next uses for a key missing from the locale files.
        t: (key, defaultValue, options) => {
            if (typeof defaultValue !== 'string') return key;
            return defaultValue.replace(/{{\s*(\w+)\s*}}/g, (_, name) => (options && options[name]) ?? '');
        },
        i18n: { language: 'en', resolvedLanguage: 'en', changeLanguage: vi.fn() },
    }),
}));

const mockWorks = [
    { _id: '1', title: 'Work One', description: 'Desc one', tags: ['React JS'], image: 'img1', projectLink: '#', codeLink: '#' },
    { _id: '2', title: 'Work Two', description: 'Desc two', tags: ['HTML/CSS'], image: 'img2', projectLink: '#', codeLink: '#' },
];

vi.mock('../../Api/sanity', () => ({
    client: { fetch: vi.fn() },
    urlFor: vi.fn(() => ({ url: () => 'mock-url' })),
}));

// Chainable stand-in for the @sanity/image-url builder urlFor() returns: the
// requested width (if any) ends up as a `w` query param on the final URL.
const fakeImageBuilder = (width) => ({
    width: (w) => fakeImageBuilder(w),
    url: () => (width ? `mock-url?w=${width}` : 'mock-url'),
});

// eslint-disable-next-line import/first
import { client, urlFor } from '../../Api/sanity';
// eslint-disable-next-line import/first
import Work from './Work';

const CHIP_LABELS = ['HTML/CSS', 'Emails', 'React JS', 'Opencart', 'All'];

async function renderWorkAndWaitForData() {
    render(<Work />);
    // Wait for the mocked Sanity fetch to resolve so the effect settles inside
    // an act()-wrapped update before any keyboard interaction assertions run.
    await screen.findByText('Work One');
}

beforeEach(() => {
    client.fetch.mockResolvedValue(mockWorks);

    // CRA's Jest config sets resetMocks: true, which resets urlFor to a
    // no-op before every test - the vi.mock() factory literal above only
    // runs once at mock-eval time, so it must be re-armed here every time,
    // exactly like client.fetch above.
    urlFor.mockImplementation((source) => (source ? fakeImageBuilder() : null));
});

afterEach(() => {
    vi.clearAllMocks();
});

describe('Work filter chips - group wrapper', () => {
    test('the filter row is exposed as a labelled group', async () => {
        await renderWorkAndWaitForData();

        const group = screen.getByRole('group', { name: 'Filter works by category' });
        expect(group).toBeInTheDocument();
        expect(group.getAttribute('aria-label')).toBeTruthy();
    });
});

describe('Work filter chips - roles and keyboard reachability', () => {
    test('each chip exposes role="button" and tabIndex="0"', async () => {
        await renderWorkAndWaitForData();

        const chips = CHIP_LABELS.map((label) => screen.getByRole('button', { name: label }));
        expect(chips).toHaveLength(5);
        chips.forEach((chip) => {
            expect(chip).toHaveAttribute('tabIndex', '0');
        });
    });

    test('the "All" chip is pressed by default and the others are not', async () => {
        await renderWorkAndWaitForData();

        expect(screen.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true');
        expect(screen.getByRole('button', { name: 'HTML/CSS' })).toHaveAttribute('aria-pressed', 'false');
        expect(screen.getByRole('button', { name: 'Emails' })).toHaveAttribute('aria-pressed', 'false');
        expect(screen.getByRole('button', { name: 'React JS' })).toHaveAttribute('aria-pressed', 'false');
        expect(screen.getByRole('button', { name: 'Opencart' })).toHaveAttribute('aria-pressed', 'false');
    });

    test('Tab reaches every chip in DOM order', async () => {
        await renderWorkAndWaitForData();

        const chips = CHIP_LABELS.map((label) => screen.getByRole('button', { name: label }));

        chips.forEach((chip) => {
            userEvent.tab();
            expect(chip).toHaveFocus();
        });
    });
});

describe('Work filter chips - Enter/Space activation', () => {
    test('pressing Enter on a focused chip activates that filter and deactivates the others', async () => {
        await renderWorkAndWaitForData();

        const reactChip = screen.getByRole('button', { name: 'React JS' });
        reactChip.focus();
        expect(reactChip).toHaveFocus();

        fireEvent.keyDown(reactChip, { key: 'Enter', code: 'Enter' });

        expect(reactChip).toHaveAttribute('aria-pressed', 'true');
        expect(screen.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'false');
        expect(screen.getByRole('button', { name: 'HTML/CSS' })).toHaveAttribute('aria-pressed', 'false');
        expect(screen.getByRole('button', { name: 'Emails' })).toHaveAttribute('aria-pressed', 'false');
        expect(screen.getByRole('button', { name: 'Opencart' })).toHaveAttribute('aria-pressed', 'false');
    });

    test('pressing Space on a focused chip activates that filter and calls preventDefault', async () => {
        await renderWorkAndWaitForData();

        const emailsChip = screen.getByRole('button', { name: 'Emails' });
        emailsChip.focus();
        expect(emailsChip).toHaveFocus();

        const notCancelled = fireEvent.keyDown(emailsChip, { key: ' ', code: 'Space' });

        // dispatchEvent (surfaced via fireEvent's return value) is false when
        // preventDefault() was called on a cancelable event - proves the
        // Space-key handler calls event.preventDefault() as required.
        expect(notCancelled).toBe(false);
        expect(emailsChip).toHaveAttribute('aria-pressed', 'true');
        expect(screen.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'false');
    });

    test('clicking a chip still activates that filter (mouse path unaffected)', async () => {
        await renderWorkAndWaitForData();

        userEvent.click(screen.getByRole('button', { name: 'Opencart' }));

        expect(screen.getByRole('button', { name: 'Opencart' })).toHaveAttribute('aria-pressed', 'true');
        expect(screen.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'false');
    });
});

// Round 4c: the old setTimeout(500) crossfade is gone, replaced by
// AnimatePresence-driven enter/exit keyed on the Sanity `_id` (the F6
// prerequisite fix - array-index keys previously broke reconciliation).
// These tests exercise the actually-rendered content after filtering
// (not just the aria-pressed bookkeeping covered above) and guard against
// a regression back to index keys.
describe('Work filter - AnimatePresence content transitions', () => {
    test('filtering by a category replaces the rendered grid with only matching items', async () => {
        await renderWorkAndWaitForData();

        expect(screen.getByText('Work Two')).toBeInTheDocument();

        userEvent.click(screen.getByRole('button', { name: 'React JS' }));

        // findBy retries until AnimatePresence's exit animation for
        // non-matching items resolves and they actually unmount - a fixed
        // setTimeout wait would either race this or over-wait it.
        expect(await screen.findByText('Work One')).toBeInTheDocument();
        await waitForElementToBeRemoved(() => screen.queryByText('Work Two'));
    });

    test('switching back to "All" restores every work item', async () => {
        await renderWorkAndWaitForData();

        userEvent.click(screen.getByRole('button', { name: 'HTML/CSS' }));
        await waitForElementToBeRemoved(() => screen.queryByText('Work One'));

        userEvent.click(screen.getByRole('button', { name: 'All' }));

        expect(await screen.findByText('Work One')).toBeInTheDocument();
        expect(screen.getByText('Work Two')).toBeInTheDocument();
    });

    test('no React "key" prop warnings fire while rendering and filtering the work grid', async () => {
        // Regression guard for the F6 fix: array-index keys don't normally
        // trigger a console warning by themselves, but a *missing* or
        // *duplicate* key does - this catches an accidental revert or a bad
        // Sanity `_id` collision.
        const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

        await renderWorkAndWaitForData();
        userEvent.click(screen.getByRole('button', { name: 'React JS' }));
        await screen.findByText('Work One');
        userEvent.click(screen.getByRole('button', { name: 'All' }));
        await screen.findByText('Work Two');

        const keyWarnings = consoleErrorSpy.mock.calls.filter(([message]) =>
            typeof message === 'string' && message.includes('key')
        );
        expect(keyWarnings).toHaveLength(0);

        consoleErrorSpy.mockRestore();
    });
});

describe('Work cards - accessible names and image alt text', () => {
    test('each card\'s live-demo and source-code links are named after the project', async () => {
        await renderWorkAndWaitForData();

        mockWorks.forEach(({ title }) => {
            const liveLink = screen.getByRole('link', { name: new RegExp(`${title}.*live demo`, 'i') });
            const codeLink = screen.getByRole('link', { name: new RegExp(`${title}.*source code`, 'i') });
            expect(liveLink).toHaveAccessibleName(expect.stringMatching(/new tab/i));
            expect(codeLink).toHaveAccessibleName(expect.stringMatching(/new tab/i));
        });
    });

    test('the icons inside the card links are hidden from assistive tech', async () => {
        await renderWorkAndWaitForData();

        screen.getAllByRole('link').forEach((link) => {
            link.querySelectorAll('svg').forEach((icon) => {
                expect(icon).toHaveAttribute('aria-hidden', 'true');
            });
        });
    });

    test('every rendered project image has an alt attribute', async () => {
        const { container } = render(<Work />);
        await screen.findByText('Work One');

        const images = container.querySelectorAll('img');
        expect(images).toHaveLength(mockWorks.length);
        images.forEach((image) => {
            expect(image).toHaveAttribute('alt');
        });
    });
});

describe('Work cards - preview image loading', () => {
    test('each preview is lazy-loaded, decoded async and offered at 400/800/1200px wide', async () => {
        const { container } = render(<Work />);
        await screen.findByText('Work One');

        const images = container.querySelectorAll('img');
        expect(images).toHaveLength(mockWorks.length);
        images.forEach((image) => {
            expect(image).toHaveAttribute('loading', 'lazy');
            expect(image).toHaveAttribute('decoding', 'async');
            expect(image).toHaveAttribute('src', 'mock-url?w=800');
            expect(image).toHaveAttribute('srcset', 'mock-url?w=400 400w, mock-url?w=800 800w, mock-url?w=1200 1200w');
            expect(image.getAttribute('sizes')).toMatch(/\(min-width: [\d.]+rem\) \d+px/);
        });
    });
});
