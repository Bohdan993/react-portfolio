import React from 'react';
import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';

vi.mock('react-i18next', () => ({
    useTranslation: () => ({ t: (key, fallback) => fallback ?? key }),
}));

// eslint-disable-next-line import/first
import { AiOffer } from '.';

describe('AiOffer', () => {
    test('shows the offer as a complementary banner named by its heading', () => {
        render(<AiOffer />);

        expect(screen.getByRole('complementary')).toHaveAccessibleName(
            'Already on WordPress? Add AI, no rebuild.',
        );
    });

    test('"Ask how" links to the contact section', () => {
        render(<AiOffer />);

        expect(screen.getByRole('link', { name: 'Ask how' })).toHaveAttribute('href', '#footer');
    });
});
