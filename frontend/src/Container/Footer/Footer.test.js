import React from 'react';
import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import Footer from './Footer';

function fillValidForm() {
    userEvent.type(screen.getByPlaceholderText('Your Name'), 'Jane Doe');
    userEvent.type(screen.getByPlaceholderText('Your Email'), 'jane@example.com');
    userEvent.type(screen.getByPlaceholderText('Your Message'), 'Hello, I would like to get in touch.');
}

function getSubmitButton() {
    return screen.getByRole('button', { name: /send message|sending/i });
}

describe('Footer contact form', () => {
    beforeEach(() => {
        global.fetch = jest.fn();
    });

    afterEach(() => {
        delete global.fetch;
        jest.clearAllMocks();
    });

    test('submitting with empty fields shows a validation error and never calls fetch', () => {
        render(<Footer />);

        userEvent.click(getSubmitButton());

        expect(screen.getByText('Please fill in your name, email, and message.')).toBeInTheDocument();
        expect(global.fetch).not.toHaveBeenCalled();
    });

    test('submitting with a malformed email shows a validation error and never calls fetch', () => {
        render(<Footer />);

        userEvent.type(screen.getByPlaceholderText('Your Name'), 'Jane Doe');
        userEvent.type(screen.getByPlaceholderText('Your Email'), 'not-an-email');
        userEvent.type(screen.getByPlaceholderText('Your Message'), 'Hello there');
        userEvent.click(getSubmitButton());

        expect(screen.getByText('Please provide a valid email address.')).toBeInTheDocument();
        expect(global.fetch).not.toHaveBeenCalled();
    });

    test('a successful submission calls /api/contact and swaps to the submitted UI state', async () => {
        global.fetch.mockResolvedValue({
            ok: true,
            json: jest.fn().mockResolvedValue({ success: true }),
        });

        render(<Footer />);
        fillValidForm();
        userEvent.click(getSubmitButton());

        await screen.findByText('Thank you for getting in touch!');

        expect(global.fetch).toHaveBeenCalledWith(
            '/api/contact',
            expect.objectContaining({
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name: 'Jane Doe',
                    email: 'jane@example.com',
                    message: 'Hello, I would like to get in touch.',
                }),
            })
        );
        expect(screen.queryByPlaceholderText('Your Name')).not.toBeInTheDocument();
    });

    test('a network error shows an error message and resets loading instead of leaving the button stuck', async () => {
        global.fetch.mockRejectedValue(new Error('Failed to fetch'));

        render(<Footer />);
        fillValidForm();
        userEvent.click(getSubmitButton());

        await screen.findByText('Failed to fetch');

        const button = screen.getByRole('button', { name: /send message/i });
        expect(button).not.toBeDisabled();
        expect(button).toHaveTextContent('Send Message');
    });

    test('a non-2xx response shows the server error message and resets loading instead of leaving the button stuck', async () => {
        global.fetch.mockResolvedValue({
            ok: false,
            json: jest.fn().mockResolvedValue({
                success: false,
                error: 'Could not save your message. Please try again later.',
            }),
        });

        render(<Footer />);
        fillValidForm();
        userEvent.click(getSubmitButton());

        await screen.findByText('Could not save your message. Please try again later.');

        const button = screen.getByRole('button', { name: /send message/i });
        expect(button).not.toBeDisabled();
        expect(button).toHaveTextContent('Send Message');
    });
});

describe('Footer submit button focus-state accessibility', () => {
    beforeEach(() => {
        global.fetch = jest.fn();
    });

    afterEach(() => {
        delete global.fetch;
        jest.clearAllMocks();
    });

    test('while loading, the submit button uses aria-disabled (not native disabled) and stays focusable', () => {
        global.fetch.mockReturnValue(new Promise(() => {})); // intentionally never resolves within this test

        render(<Footer />);
        fillValidForm();
        userEvent.click(getSubmitButton());

        const sendingButton = screen.getByRole('button', { name: /sending/i });

        // aria-disabled communicates the disabled state to assistive tech,
        // but must not be the native `disabled` attribute (that would pull
        // the button out of the tab order).
        expect(sendingButton).toHaveAttribute('aria-disabled', 'true');
        expect(sendingButton).not.toBeDisabled();
        expect(sendingButton).not.toHaveAttribute('disabled');

        sendingButton.focus();
        expect(sendingButton).toHaveFocus();
    });

    test('clicking submit twice in quick succession while loading only triggers the submit logic once', () => {
        global.fetch.mockReturnValue(new Promise(() => {})); // intentionally never resolves within this test

        render(<Footer />);
        fillValidForm();

        userEvent.click(getSubmitButton());
        // Second activation while still "loading" - handleSubmit's `if (loading) return;`
        // guard should make this a no-op.
        userEvent.click(screen.getByRole('button', { name: /sending/i }));

        expect(global.fetch).toHaveBeenCalledTimes(1);
    });
});
