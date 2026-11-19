import React from 'react';
import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';

// About card title/description follow the site language; empty or missing Uk
// fields fall back to English.

let mockLanguage = 'en';

vi.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: (key, defaultValue) => (typeof defaultValue === 'string' ? defaultValue : key),
        i18n: { language: mockLanguage, resolvedLanguage: mockLanguage, changeLanguage: vi.fn() },
    }),
}));

vi.mock('../../Api/sanity', () => ({
    client: { fetch: vi.fn() },
    urlFor: vi.fn(),
}));

vi.mock('../../Components/Circles', () => ({
    Circles: () => null,
}));

// FlipCards' flip mechanics are out of scope: render the props About hands it.
vi.mock('../../Components/FlipCards', () => ({
    FlipCards: ({ items }) =>
        items.map((item) => (
            <div key={item.id}>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
            </div>
        )),
}));

// eslint-disable-next-line import/first
import { client } from '../../Api/sanity';
// eslint-disable-next-line import/first
import About from './About';

afterEach(() => {
    mockLanguage = 'en';
});

describe('About localization', () => {
    const abouts = [
        { _id: 'a1', title: 'Frontend', titleUk: 'Фронтенд', description: 'Builds UIs', descriptionUk: 'Створює інтерфейси' },
        { _id: 'a2', title: 'Emails', description: 'HTML emails' },
    ];

    test('passes Ukrainian title and description to the cards on the Ukrainian site', async () => {
        mockLanguage = 'uk';
        client.fetch.mockResolvedValue(abouts);

        render(<About />);

        expect(await screen.findByText('Фронтенд')).toBeInTheDocument();
        expect(screen.getByText('Створює інтерфейси')).toBeInTheDocument();
        expect(screen.queryByText('Frontend')).not.toBeInTheDocument();
    });

    test('falls back to English for a card without Ukrainian fields', async () => {
        mockLanguage = 'uk';
        client.fetch.mockResolvedValue(abouts);

        render(<About />);

        expect(await screen.findByText('Emails')).toBeInTheDocument();
        expect(screen.getByText('HTML emails')).toBeInTheDocument();
    });

    test('passes English on the English site even when Ukrainian fields exist', async () => {
        client.fetch.mockResolvedValue(abouts);

        render(<About />);

        expect(await screen.findByText('Frontend')).toBeInTheDocument();
        expect(screen.getByText('Builds UIs')).toBeInTheDocument();
        expect(screen.queryByText('Фронтенд')).not.toBeInTheDocument();
    });
});
