import React from 'react';
import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';

vi.mock('react-i18next', () => ({
    useTranslation: () => ({ t: (key, fallback) => fallback ?? key }),
}));

// eslint-disable-next-line import/first
import { SiteCheckProvider } from '../SiteCheck';
// eslint-disable-next-line import/first
import { FreeCheckOffer } from '.';

beforeAll(() => {
    HTMLDialogElement.prototype.showModal = function showModal() {
        this.setAttribute('open', '');
    };
});

describe('FreeCheckOffer', () => {
    test('shows the offer as a complementary banner named by its heading', () => {
        render(<FreeCheckOffer />);

        expect(screen.getByRole('complementary')).toHaveAccessibleName(
            'Is your site holding your business back?',
        );
    });

    test('"Get a free audit" opens the shared site audit dialog', () => {
        render(<SiteCheckProvider><FreeCheckOffer /></SiteCheckProvider>);

        fireEvent.click(screen.getByRole('button', { name: 'Get a free audit' }));

        expect(document.querySelector('dialog')).toHaveAttribute('open');
    });
});
