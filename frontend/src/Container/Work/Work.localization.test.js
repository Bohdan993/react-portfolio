import React from 'react';
import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';

// Work card title/description (and the title inside the link aria-labels)
// follow the site language; tags stay untouched because they are filter keys.

let mockLanguage = 'en';

vi.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: (key, defaultValue, options) => {
            if (typeof defaultValue !== 'string') return key;
            return defaultValue.replace(/{{\s*(\w+)\s*}}/g, (_, name) => (options && options[name]) ?? '');
        },
        i18n: { language: mockLanguage, resolvedLanguage: mockLanguage, changeLanguage: vi.fn() },
    }),
}));

vi.mock('../../Api/sanity', () => ({
    client: { fetch: vi.fn() },
    urlFor: vi.fn(() => ({ width: () => ({ url: () => 'mock-url' }), url: () => 'mock-url' })),
}));

// eslint-disable-next-line import/first
import { client } from '../../Api/sanity';
// eslint-disable-next-line import/first
import Work from './Work';

const works = [
    { _id: 'w1', title: 'Shop', titleUk: 'Магазин', description: 'An online store', descriptionUk: 'Інтернет-магазин', tags: ['E-commerce'], projectLink: '#', codeLink: '#' },
    { _id: 'w2', title: 'Landing', description: 'A landing page', tags: ['JavaScript'], projectLink: '#', codeLink: '#' },
];

afterEach(() => {
    mockLanguage = 'en';
});

describe('Work localization', () => {
    test('shows the Ukrainian title, description and link label, keeping the tag chip as is', async () => {
        mockLanguage = 'uk';
        client.fetch.mockResolvedValue(works);

        render(<Work />);

        expect(await screen.findByText('Магазин')).toBeInTheDocument();
        expect(screen.getByText('Інтернет-магазин')).toBeInTheDocument();
        expect(screen.getByLabelText(/Магазин – live demo/)).toBeInTheDocument();
        expect(screen.getAllByText('E-commerce').length).toBeGreaterThan(0);
        expect(screen.queryByText('An online store')).not.toBeInTheDocument();
    });

    test('falls back to English for a work without Ukrainian fields', async () => {
        mockLanguage = 'uk';
        client.fetch.mockResolvedValue(works);

        render(<Work />);

        expect(await screen.findByText('Landing')).toBeInTheDocument();
        expect(screen.getByText('A landing page')).toBeInTheDocument();
    });

    test('shows English on the English site even when Ukrainian fields exist', async () => {
        client.fetch.mockResolvedValue(works);

        render(<Work />);

        expect(await screen.findByText('Shop')).toBeInTheDocument();
        expect(screen.getByText('An online store')).toBeInTheDocument();
        expect(screen.queryByText('Магазин')).not.toBeInTheDocument();
    });
});
