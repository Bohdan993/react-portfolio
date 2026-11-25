import React from 'react';
import '@testing-library/jest-dom';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';

// Returns the English fallback, so assertions read like the real UI.
vi.mock('react-i18next', () => ({
    useTranslation: () => ({ t: (key, fallback) => fallback ?? key }),
}));

// eslint-disable-next-line import/first
import { SiteCheckProvider, useOpenSiteCheck } from '.';

const OpenButton = () => <button type="button" onClick={useOpenSiteCheck()}>Open audit</button>;

// jsdom has no showModal()/close(); a minimal stand-in with the same open
// attribute and close event.
beforeAll(() => {
    HTMLDialogElement.prototype.showModal = function showModal() {
        this.setAttribute('open', '');
    };
    HTMLDialogElement.prototype.close = function close() {
        this.removeAttribute('open');
        this.dispatchEvent(new Event('close'));
    };
});

beforeEach(() => {
    global.fetch = vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve({ success: true }) });
});

afterEach(() => {
    delete global.fetch;
});

const openDialog = () => {
    render(<SiteCheckProvider><OpenButton /></SiteCheckProvider>);
    fireEvent.click(screen.getByRole('button', { name: 'Open audit' }));
    return document.querySelector('dialog');
};

const fill = ({ siteUrl = '', contact = '' }) => {
    fireEvent.change(screen.getByLabelText('Your site'), { target: { value: siteUrl } });
    fireEvent.change(screen.getByLabelText('How can I reach you?'), { target: { value: contact } });
};

const send = () => fireEvent.click(screen.getByRole('button', { name: 'Get My Free Audit' }));

describe('SiteCheckDialog', () => {
    test('opens from useOpenSiteCheck() as a dialog named by its heading, focused on the site field', () => {
        const dialog = openDialog();

        expect(dialog).toHaveAttribute('open');
        expect(dialog).toHaveAccessibleName('Order your Site Audit');
        expect(screen.getByText('Speed and Core Web Vitals')).toBeInTheDocument();
        expect(screen.getByLabelText('Your site')).toHaveFocus();
    });

    test('does not take focus while the dialog is closed', () => {
        render(<SiteCheckProvider><OpenButton /></SiteCheckProvider>);

        expect(document.body).toHaveFocus();
    });

    test('sends a trimmed audit request and shows the thank-you message', async () => {
        openDialog();
        fill({ siteUrl: '  myshop.com ', contact: ' @shop_owner ' });
        send();

        expect(await screen.findByRole('status')).toHaveTextContent("Thank you!");
        expect(global.fetch).toHaveBeenCalledWith('/api/contact', expect.objectContaining({ method: 'POST' }));
        expect(JSON.parse(global.fetch.mock.calls[0][1].body)).toEqual({
            kind: 'audit',
            siteUrl: 'myshop.com',
            contact: '@shop_owner',
        });
    });

    test.each([
        ['an empty form', {}, 'Your site', 'Please enter your site address and how to reach you.'],
        ['a site without a domain', { siteUrl: 'myshop', contact: 'a@b.co' }, 'Your site', 'Please enter a valid site address.'],
        ['an unreachable contact', { siteUrl: 'myshop.com', contact: 'call me' }, 'How can I reach you?', 'Please enter a phone number, email or Telegram username.'],
    ])('blocks %s with a message on the right field and sends nothing', (_label, values, fieldLabel, message) => {
        openDialog();
        fill(values);
        send();

        expect(screen.getByText(message)).toBeInTheDocument();
        expect(screen.getByLabelText(fieldLabel)).toHaveAttribute('aria-invalid', 'true');
        expect(screen.getByLabelText(fieldLabel)).toHaveAccessibleDescription(message);
        expect(global.fetch).not.toHaveBeenCalled();
    });

    test('flags every empty field, and clears a flag once that field is edited', () => {
        openDialog();
        send();

        expect(screen.getByLabelText('Your site')).toHaveAttribute('aria-invalid', 'true');
        expect(screen.getByLabelText('How can I reach you?')).toHaveAttribute('aria-invalid', 'true');

        fireEvent.change(screen.getByLabelText('Your site'), { target: { value: 'myshop.com' } });

        expect(screen.getByLabelText('Your site')).not.toHaveAttribute('aria-invalid');
        expect(screen.getByLabelText('How can I reach you?')).toHaveAttribute('aria-invalid', 'true');
    });

    test('keeps the form and shows an error when the request is not delivered', async () => {
        global.fetch.mockResolvedValue({ ok: false, json: () => Promise.resolve({ success: false }) });
        openDialog();
        fill({ siteUrl: 'myshop.com', contact: '+380 97 000 0000' });
        send();

        expect(await screen.findByText(/Something went wrong/)).toBeInTheDocument();
        expect(screen.getByLabelText('Your site')).toHaveValue('myshop.com');
        expect(screen.queryByRole('status')).not.toBeInTheDocument();
    });

    test('starts with an empty form when reopened after a sent request', async () => {
        const dialog = openDialog();
        fill({ siteUrl: 'myshop.com', contact: 'owner@myshop.com' });
        send();
        await screen.findByRole('status');

        fireEvent.click(screen.getByRole('button', { name: 'Close' }));
        expect(dialog).not.toHaveAttribute('open');
        fireEvent.click(screen.getByRole('button', { name: 'Open audit' }));

        await waitFor(() => expect(screen.getByLabelText('Your site')).toHaveValue(''));
    });

    test('closes on a backdrop click but not on a click inside', () => {
        const dialog = openDialog();

        fireEvent.click(screen.getByLabelText('Your site'));
        expect(dialog).toHaveAttribute('open');
        fireEvent.click(dialog);
        expect(dialog).not.toHaveAttribute('open');
    });

    test('links straight to Telegram, Viber, phone and email', () => {
        openDialog();

        expect(screen.getByRole('link', { name: 'Telegram' })).toHaveAttribute('href', 'https://t.me/bohdan193');
        expect(screen.getByRole('link', { name: 'Viber' })).toHaveAttribute('href', 'viber://chat?number=%2B380974140212');
        expect(screen.getByRole('link', { name: 'Phone' })).toHaveAttribute('href', 'tel:+380974140212');
        expect(screen.getByRole('link', { name: 'Email' })).toHaveAttribute('href', 'mailto:bohdan1trush@gmail.com');
    });
});
