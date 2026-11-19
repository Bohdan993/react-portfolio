import React from 'react';
import '@testing-library/jest-dom';
import { render, screen, within } from '@testing-library/react';

// Testimonial quotes and company labels follow the site language; client
// names are never translated. Empty/missing Uk fields fall back to English.

let mockLanguage = 'en';

vi.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: (key, defaultValue) => (typeof defaultValue === 'string' ? defaultValue : key),
        i18n: { language: mockLanguage, resolvedLanguage: mockLanguage, changeLanguage: vi.fn() },
    }),
}));

vi.mock('../../Api/sanity', () => ({
    client: { fetch: vi.fn() },
    urlFor: vi.fn(() => null),
}));

// eslint-disable-next-line import/first
import { client } from '../../Api/sanity';
// eslint-disable-next-line import/first
import Testimonial from './Testimonial';

const mountTestimonial = async (testimonials) => {
    client.fetch.mockResolvedValue(testimonials);
    render(<Testimonial />);
    return within(await screen.findByTestId('testimonial-card-center'));
};

afterEach(() => {
    mockLanguage = 'en';
});

describe('Testimonial localization', () => {
    const translated = [
        { _id: 't1', name: 'Jane Doe', company: 'Acme CEO', companyUk: 'Генеральна директорка Acme', feedback: 'Great work.', feedbackUk: 'Чудова робота.' },
    ];

    test('shows the Ukrainian quote and company with the name unchanged on the Ukrainian site', async () => {
        mockLanguage = 'uk';

        const card = await mountTestimonial(translated);

        expect(card.getByText('Чудова робота.')).toBeInTheDocument();
        expect(card.getByText('Генеральна директорка Acme')).toBeInTheDocument();
        expect(card.getByText('Jane Doe')).toBeInTheDocument();
        expect(card.queryByText('Great work.')).not.toBeInTheDocument();
    });

    test('falls back to English when the Ukrainian fields are empty or missing', async () => {
        mockLanguage = 'uk';

        const card = await mountTestimonial([
            { _id: 't2', name: 'John Roe', company: 'Beta Founder', companyUk: '', feedback: 'Very good.' },
        ]);

        expect(card.getByText('Very good.')).toBeInTheDocument();
        expect(card.getByText('Beta Founder')).toBeInTheDocument();
    });

    test('shows English on the English site even when Ukrainian fields exist', async () => {
        const card = await mountTestimonial(translated);

        expect(card.getByText('Great work.')).toBeInTheDocument();
        expect(card.getByText('Acme CEO')).toBeInTheDocument();
        expect(card.queryByText('Чудова робота.')).not.toBeInTheDocument();
    });
});
