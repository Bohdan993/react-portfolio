import React from 'react';
import '@testing-library/jest-dom';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

jest.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: (key) => key,
        i18n: { language: 'en', resolvedLanguage: 'en', changeLanguage: jest.fn() },
    }),
}));

const mockWorks = [
    { _id: '1', title: 'Work One', description: 'Desc one', tags: ['React JS'], image: 'img1', projectLink: '#', codeLink: '#' },
    { _id: '2', title: 'Work Two', description: 'Desc two', tags: ['HTML/CSS'], image: 'img2', projectLink: '#', codeLink: '#' },
];

jest.mock('../../Api/sanity', () => ({
    client: { fetch: jest.fn() },
    urlFor: jest.fn(() => 'mock-url'),
}));

// eslint-disable-next-line import/first
import { client } from '../../Api/sanity';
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
});

afterEach(() => {
    jest.clearAllMocks();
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
