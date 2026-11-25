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
    test('shows the offer as a labelled complementary banner', () => {
        render(<FreeCheckOffer />);

        expect(screen.getByRole('complementary')).toHaveAccessibleName(
            "Free 15-minute site check: I'll tell you exactly what's slowing your site down.",
        );
    });

    test('"Book it" opens the shared site audit dialog', () => {
        render(<SiteCheckProvider><FreeCheckOffer /></SiteCheckProvider>);

        fireEvent.click(screen.getByRole('button', { name: 'Book it' }));

        expect(document.querySelector('dialog')).toHaveAttribute('open');
    });
});
