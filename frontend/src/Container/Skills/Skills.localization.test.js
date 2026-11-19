import React from 'react';
import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

// CMS-sourced experience text: Ukrainian site shows the `*Uk` field when it is
// filled and falls back to the English field when it is empty or missing.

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
import Skills from './Skills';

const translatedExperience = {
    _id: 'exp1',
    year: '2025 - Present',
    yearUk: '2025 - Теперішній час',
    works: [
        {
            _key: 'work1',
            name: 'Front End Developer',
            nameUk: 'Фронтенд-розробник',
            company: 'Norml Studio',
            companyUk: 'Студія Норм',
            description: '- Built forms.\n- Maintained WordPress sites.',
            descriptionUk: '- Створював форми.\n- Підтримував сайти на WordPress.',
        },
    ],
};

const englishOnlyExperience = {
    _id: 'exp2',
    year: '2017 - 2020',
    works: [
        {
            _key: 'work2',
            name: 'Web Developer',
            nameUk: '',
            company: 'Agency Dimbrovskyi',
            description: '- Built landing pages.',
        },
    ],
};

const mountSkills = (experiences) => {
    client.fetch.mockImplementation((query) =>
        Promise.resolve(query.includes('experiences') ? experiences : []),
    );
    render(<Skills />);
};

afterEach(() => {
    mockLanguage = 'en';
});

describe('Skills experience localization', () => {
    test('renders the Ukrainian role, year and bullets on the Ukrainian site', async () => {
        mockLanguage = 'uk';
        mountSkills([translatedExperience]);

        const header = await screen.findByRole('button', { name: /Фронтенд-розробник/ });
        expect(header).toHaveTextContent('2025 - Теперішній час');

        userEvent.click(header);

        expect(await screen.findByText('Створював форми.')).toBeInTheDocument();
        expect(screen.getByText('Підтримував сайти на WordPress.')).toBeInTheDocument();
        expect(screen.queryByText('Built forms.')).not.toBeInTheDocument();
    });

    test('falls back to English per field when the Ukrainian field is empty or missing', async () => {
        mockLanguage = 'uk';
        mountSkills([englishOnlyExperience]);

        const header = await screen.findByRole('button', { name: /Web Developer/ });
        expect(header).toHaveTextContent('2017 - 2020');

        userEvent.click(header);

        expect(await screen.findByText('Built landing pages.')).toBeInTheDocument();
        expect(document.body).not.toHaveTextContent('undefined');
    });

    test('renders English on the English site even when Ukrainian fields exist', async () => {
        mockLanguage = 'en';
        mountSkills([translatedExperience]);

        const header = await screen.findByRole('button', { name: /Front End Developer/ });
        expect(header).toHaveTextContent('2025 - Present');

        userEvent.click(header);

        expect(await screen.findByText('Built forms.')).toBeInTheDocument();
        expect(screen.queryByText('Створював форми.')).not.toBeInTheDocument();
    });
});
