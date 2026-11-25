import React from 'react';
import '@testing-library/jest-dom';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import Footer from './Footer';

// Mirrors i18next's own missing-key behaviour: return the inline defaultValue
// (second arg) when one is given, otherwise the key itself. Every call is also
// recorded on `mockT` (hoisted so the mock factory can see it) so tests can
// check which keys are used; it is only a recorder, so the config's
// `mockReset: true` clearing it between tests doesn't affect the return value.
const { mockT } = vi.hoisted(() => ({ mockT: vi.fn() }));

vi.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: (key, defaultValue) => {
            mockT(key, defaultValue);
            return typeof defaultValue === 'string' ? defaultValue : key;
        },
    }),
}));

function fillValidForm() {
    userEvent.type(screen.getByLabelText('Your name'), 'Jane Doe');
    userEvent.type(screen.getByLabelText('Your email'), 'jane@example.com');
    userEvent.type(screen.getByLabelText('Your message'), 'Hello, I would like to get in touch.');
}

function getSubmitButton() {
    return screen.getByRole('button', { name: /send message|sending/i });
}

describe('Footer contact form', () => {
    beforeEach(() => {
        global.fetch = vi.fn();
    });

    afterEach(() => {
        delete global.fetch;
        vi.clearAllMocks();
    });

    test('submitting with empty fields shows a validation error and never calls fetch', () => {
        render(<Footer />);

        userEvent.click(getSubmitButton());

        expect(screen.getByText('Please fill in your name, email, and message.')).toBeInTheDocument();
        expect(global.fetch).not.toHaveBeenCalled();
    });

    test('submitting with a malformed email shows a validation error and never calls fetch', () => {
        render(<Footer />);

        userEvent.type(screen.getByLabelText('Your name'), 'Jane Doe');
        userEvent.type(screen.getByLabelText('Your email'), 'not-an-email');
        userEvent.type(screen.getByLabelText('Your message'), 'Hello there');
        userEvent.click(getSubmitButton());

        expect(screen.getByText('Please provide a valid email address.')).toBeInTheDocument();
        expect(global.fetch).not.toHaveBeenCalled();
    });

    test('a successful submission calls /api/contact and swaps to the submitted UI state', async () => {
        global.fetch.mockResolvedValue({
            ok: true,
            json: vi.fn().mockResolvedValue({ success: true }),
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
        expect(screen.queryByLabelText('Your name')).not.toBeInTheDocument();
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
            json: vi.fn().mockResolvedValue({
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
        global.fetch = vi.fn();
    });

    afterEach(() => {
        delete global.fetch;
        vi.clearAllMocks();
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

describe('Footer contact form field accessibility', () => {
    beforeEach(() => {
        global.fetch = vi.fn();
    });

    afterEach(() => {
        delete global.fetch;
        vi.clearAllMocks();
    });

    test.each([
        ['Your name', 'name'],
        ['Your email', 'email'],
        ['Your message', 'message'],
    ])('the %s field is findable by its label, and the label is shown above it', (labelText, fieldName) => {
        render(<Footer />);

        const field = screen.getByLabelText(labelText);

        expect(field).toHaveAttribute('name', fieldName);
        expect(screen.getByText(labelText).tagName).toBe('LABEL');
        expect(screen.getByText(labelText)).not.toHaveClass('sr-only');
    });

    test('the fields and the submit button live inside a form, and the button is type="submit"', () => {
        render(<Footer />);

        const button = getSubmitButton();

        expect(button).toHaveAttribute('type', 'submit');
        expect(button.form).not.toBeNull();
        expect(screen.getByLabelText('Your name').form).toBe(button.form);
        expect(screen.getByLabelText('Your email').form).toBe(button.form);
        expect(screen.getByLabelText('Your message').form).toBe(button.form);
    });

    test('the form opts out of native validation bubbles so the custom error message still shows', () => {
        render(<Footer />);

        expect(getSubmitButton().form).toHaveAttribute('novalidate');
    });

    test.each(['Your name', 'Your email'])('pressing Enter in the %s field submits the form', (labelText) => {
        global.fetch.mockReturnValue(new Promise(() => {})); // intentionally never resolves within this test

        render(<Footer />);
        fillValidForm();

        userEvent.type(screen.getByLabelText(labelText), '{enter}');

        expect(global.fetch).toHaveBeenCalledTimes(1);
        expect(global.fetch).toHaveBeenCalledWith('/api/contact', expect.objectContaining({ method: 'POST' }));
    });

    test('pressing Enter in an empty field shows the existing validation error and never calls fetch', () => {
        render(<Footer />);

        userEvent.type(screen.getByLabelText('Your name'), '{enter}');

        expect(screen.getByText('Please fill in your name, email, and message.')).toBeInTheDocument();
        expect(global.fetch).not.toHaveBeenCalled();
    });

    test('a single click on the submit button triggers the submit logic exactly once', () => {
        global.fetch.mockReturnValue(new Promise(() => {})); // intentionally never resolves within this test

        render(<Footer />);
        fillValidForm();
        userEvent.click(getSubmitButton());

        expect(global.fetch).toHaveBeenCalledTimes(1);
    });

    test.each(['Your name', 'Your email', 'Your message'])('the %s field is marked required', (labelText) => {
        render(<Footer />);

        const field = screen.getByLabelText(labelText);

        expect(field).toBeRequired();
        expect(field).toHaveAttribute('aria-required', 'true');
    });

    test('name and email fields carry the right autocomplete tokens', () => {
        render(<Footer />);

        expect(screen.getByLabelText('Your name')).toHaveAttribute('autocomplete', 'name');
        expect(screen.getByLabelText('Your email')).toHaveAttribute('autocomplete', 'email');
        expect(screen.getByLabelText('Your email')).toHaveAttribute('type', 'email');
    });
});

describe('Footer contact form status announcements', () => {
    const FIELD_LABELS = ['Your name', 'Your email', 'Your message'];

    function getErrorLiveRegion(container) {
        return container.querySelector('[aria-live="assertive"]');
    }

    beforeEach(() => {
        global.fetch = vi.fn();
    });

    afterEach(() => {
        delete global.fetch;
        vi.clearAllMocks();
    });

    test('an empty assertive live region is rendered before any error, so later errors are announced', () => {
        const { container } = render(<Footer />);

        const liveRegion = getErrorLiveRegion(container);

        expect(liveRegion).toBeInTheDocument();
        expect(liveRegion).toHaveAttribute('aria-atomic', 'true');
        expect(liveRegion).toBeEmptyDOMElement();
    });

    test('submitting empty puts the validation error inside the live region', () => {
        const { container } = render(<Footer />);

        userEvent.click(getSubmitButton());

        expect(
            within(getErrorLiveRegion(container)).getByText('Please fill in your name, email, and message.')
        ).toBeInTheDocument();
    });

    test('a failed send puts the server error inside the live region', async () => {
        global.fetch.mockRejectedValue(new Error('Failed to fetch'));
        const { container } = render(<Footer />);

        fillValidForm();
        userEvent.click(getSubmitButton());

        expect(await within(getErrorLiveRegion(container)).findByText('Failed to fetch')).toBeInTheDocument();
    });

    test('submitting empty marks every empty field aria-invalid and points it at the error message', () => {
        render(<Footer />);

        userEvent.click(getSubmitButton());

        const error = screen.getByText('Please fill in your name, email, and message.');
        expect(error.id).toBeTruthy();
        FIELD_LABELS.forEach((labelText) => {
            const field = screen.getByLabelText(labelText);
            expect(field).toHaveAttribute('aria-invalid', 'true');
            expect(field).toHaveAttribute('aria-describedby', error.id);
        });
    });

    test('fields are not marked invalid before the first submit attempt', () => {
        render(<Footer />);

        FIELD_LABELS.forEach((labelText) => {
            const field = screen.getByLabelText(labelText);
            expect(field).not.toHaveAttribute('aria-invalid');
            expect(field).not.toHaveAttribute('aria-describedby');
        });
    });

    test('a malformed email marks only the email field invalid', () => {
        render(<Footer />);

        userEvent.type(screen.getByLabelText('Your name'), 'Jane Doe');
        userEvent.type(screen.getByLabelText('Your email'), 'not-an-email');
        userEvent.type(screen.getByLabelText('Your message'), 'Hello there');
        userEvent.click(getSubmitButton());

        const error = screen.getByText('Please provide a valid email address.');
        expect(screen.getByLabelText('Your email')).toHaveAttribute('aria-invalid', 'true');
        expect(screen.getByLabelText('Your email')).toHaveAttribute('aria-describedby', error.id);
        expect(screen.getByLabelText('Your name')).not.toHaveAttribute('aria-invalid');
        expect(screen.getByLabelText('Your message')).not.toHaveAttribute('aria-invalid');
    });

    test('fixing a field clears its aria-invalid while the still-empty fields stay invalid', () => {
        render(<Footer />);

        userEvent.click(getSubmitButton());
        userEvent.type(screen.getByLabelText('Your name'), 'Jane Doe');

        expect(screen.getByLabelText('Your name')).not.toHaveAttribute('aria-invalid');
        expect(screen.getByLabelText('Your name')).not.toHaveAttribute('aria-describedby');
        expect(screen.getByLabelText('Your email')).toHaveAttribute('aria-invalid', 'true');
        expect(screen.getByLabelText('Your message')).toHaveAttribute('aria-invalid', 'true');
    });

    test('a submit that passes validation clears aria-invalid from every field', () => {
        global.fetch.mockReturnValue(new Promise(() => {})); // intentionally never resolves within this test
        render(<Footer />);

        userEvent.click(getSubmitButton());
        fillValidForm();
        userEvent.click(getSubmitButton());

        FIELD_LABELS.forEach((labelText) => {
            expect(screen.getByLabelText(labelText)).not.toHaveAttribute('aria-invalid');
            expect(screen.getByLabelText(labelText)).not.toHaveAttribute('aria-describedby');
        });
    });

    test('the sending state is announced through a polite status region', () => {
        global.fetch.mockReturnValue(new Promise(() => {})); // intentionally never resolves within this test
        render(<Footer />);

        const status = screen.getByRole('status');
        expect(status).toBeEmptyDOMElement();

        fillValidForm();
        userEvent.click(getSubmitButton());

        expect(screen.getByRole('status')).toHaveTextContent('Sending...');
        expect(screen.getByRole('button', { name: /sending/i })).toHaveTextContent('Sending...');
    });

    test('after a successful send, focus moves to the thank-you heading', async () => {
        global.fetch.mockResolvedValue({
            ok: true,
            json: vi.fn().mockResolvedValue({ success: true }),
        });
        render(<Footer />);

        fillValidForm();
        userEvent.click(getSubmitButton());

        const heading = await screen.findByRole('heading', { name: 'Thank you for getting in touch!' });
        expect(heading).toHaveAttribute('tabindex', '-1');
        await waitFor(() => expect(heading).toHaveFocus());
    });
});

describe('Footer contact form contrast classes', () => {
    test.each(['Your name', 'Your email', 'Your message'])(
        'the %s field uses AA-contrast placeholder, border and focus-ring tokens',
        (labelText) => {
            render(<Footer />);

            const field = screen.getByLabelText(labelText);

            expect(field).toHaveClass('placeholder:text-gray', 'border-secondary-dark', 'focus:ring-2', 'focus:ring-focus-ring');
            expect(field).not.toHaveClass('border-secondary', 'focus:ring-1', 'focus:ring-secondary-hover');
        }
    );

    // backdrop-blur is reserved for the navbar; a near-opaque white keeps the
    // gray placeholder at AA contrast even over the green circles behind it.
    test.each(['Your name', 'Your email', 'Your message'])(
        'the %s field uses a near-opaque white background instead of the blurred glass',
        (labelText) => {
            render(<Footer />);

            const field = screen.getByLabelText(labelText);

            expect(field).toHaveClass('bg-white/90');
            expect(field.className).not.toMatch(/backdrop-blur|bg-surface-glass/);
        }
    );

    // Stays black: a decorative circle sits behind it on mobile, where the
    // body gray only reaches ~2.5:1.
    test('the intro paragraph stays text-black', () => {
        render(<Footer />);

        const intro = screen.getByText(/^Need a custom WordPress site/);

        expect(intro).toHaveClass('text-black', 'text-base', 'leading-body');
        expect(intro).not.toHaveClass('text-gray');
    });
});

describe('Footer thank-you heading', () => {
    beforeEach(() => {
        global.fetch = vi.fn();
    });

    afterEach(() => {
        delete global.fetch;
        vi.clearAllMocks();
    });

    test('uses a sub-heading size instead of the section-title size', async () => {
        global.fetch.mockResolvedValue({ ok: true, json: vi.fn().mockResolvedValue({ success: true }) });
        render(<Footer />);

        fillValidForm();
        userEvent.click(getSubmitButton());

        const heading = await screen.findByRole('heading', { level: 3, name: 'Thank you for getting in touch!' });
        expect(heading).toHaveClass('!text-2xl', 'max-sm:!text-xl');
    });
});

describe('Footer contact form translations', () => {
    beforeEach(() => {
        global.fetch = vi.fn();
    });

    afterEach(() => {
        delete global.fetch;
        vi.clearAllMocks();
    });

    test('renders the exact English copy', () => {
        render(<Footer />);

        expect(screen.getByText('Contact Me')).toBeInTheDocument();
        expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('I Want To Hear From You');
        expect(screen.getByText('From You').tagName).toBe('SPAN');
        expect(
            screen.getByText(
                "Need a custom WordPress site, a Figma design brought to life, or an API integration? Tell me a little about your project and I'll get back to you as soon as I can."
            )
        ).toBeInTheDocument();
        expect(screen.getByText('Email')).toBeInTheDocument();
        expect(screen.getByLabelText('Your name')).toBeInTheDocument();
        expect(screen.getByLabelText('Your email')).toBeInTheDocument();
        expect(screen.getByLabelText('Your message')).toBeInTheDocument();
        expect(screen.getByPlaceholderText('John Smith')).toBeInTheDocument();
        expect(getSubmitButton()).toHaveTextContent('Send Message');
    });

    test('the section heading has id "contact-heading" and names the contact section landmark', () => {
        render(<Footer />);

        expect(screen.getByRole('heading', { level: 2 })).toHaveAttribute('id', 'contact-heading');
        expect(screen.getByRole('region', { name: 'I Want To Hear From You' })).toHaveAttribute('id', 'footer');
    });

    test.each([
        ['contact.eyebrow', 'Contact Me'],
        ['contact.heading', 'I Want To Hear'],
        ['contact.heading_highlight', 'From You'],
        [
            'contact.intro',
            "Need a custom WordPress site, a Figma design brought to life, or an API integration? Tell me a little about your project and I'll get back to you as soon as I can.",
        ],
        ['contact.email_label', 'Email'],
        ['contact.placeholder_name', 'John Smith'],
        ['contact.placeholder_email', 'you@company.com'],
        ['contact.placeholder_message', 'A few lines about your project: goals, deadline, budget'],
        ['contact.submit', 'Send Message'],
    ])('looks up %s with its English default', (key, english) => {
        render(<Footer />);

        expect(mockT).toHaveBeenCalledWith(key, english);
    });

    test('validation messages go through translation keys', () => {
        render(<Footer />);

        userEvent.click(getSubmitButton());
        expect(mockT).toHaveBeenCalledWith('contact.error_required', 'Please fill in your name, email, and message.');

        userEvent.type(screen.getByLabelText('Your name'), 'Jane Doe');
        userEvent.type(screen.getByLabelText('Your email'), 'not-an-email');
        userEvent.type(screen.getByLabelText('Your message'), 'Hello there');
        userEvent.click(getSubmitButton());
        expect(mockT).toHaveBeenCalledWith('contact.error_email', 'Please provide a valid email address.');
    });

    test('a failed send without a server message shows the translated generic error', async () => {
        global.fetch.mockResolvedValue({ ok: false, json: vi.fn().mockResolvedValue({}) });
        render(<Footer />);

        fillValidForm();
        userEvent.click(getSubmitButton());

        expect(await screen.findByText('Something went wrong. Please try again later.')).toBeInTheDocument();
        expect(mockT).toHaveBeenCalledWith('contact.error_generic', 'Something went wrong. Please try again later.');
    });

    test('sending and thank-you texts go through translation keys', async () => {
        global.fetch.mockResolvedValue({ ok: true, json: vi.fn().mockResolvedValue({ success: true }) });
        render(<Footer />);

        fillValidForm();
        userEvent.click(getSubmitButton());

        await screen.findByText('Thank you for getting in touch!');
        expect(mockT).toHaveBeenCalledWith('contact.sending', 'Sending...');
        expect(mockT).toHaveBeenCalledWith('contact.success', 'Thank you for getting in touch!');
    });
});

describe('Footer extra contact links', () => {
    test.each([
        ['Chat on Telegram @bohdan193', 'https://t.me/bohdan193', 'Telegram', '@bohdan193'],
        ['Chat on Viber +380 97 414 0212', 'viber://chat?number=%2B380974140212', 'Viber', '+380 97 414 0212'],
        ['Phone: call +380 97 414 0212', 'tel:+380974140212', 'Phone', '+380 97 414 0212'],
    ])('"%s" is a real link to %s showing "%s" and "%s"', (accessibleName, href, label, value) => {
        render(<Footer />);

        const link = screen.getByRole('link', { name: accessibleName });

        expect(link).toHaveAttribute('href', href);
        expect(link).toHaveTextContent(label);
        expect(link).toHaveTextContent(value);
        expect(link.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    });

    test('only the Telegram link opens in a new tab, with noopener noreferrer', () => {
        render(<Footer />);

        const telegram = screen.getByRole('link', { name: /Telegram/ });
        expect(telegram).toHaveAttribute('target', '_blank');
        expect(telegram).toHaveAttribute('rel', 'noopener noreferrer');

        expect(screen.getByRole('link', { name: /Viber/ })).not.toHaveAttribute('target');
        expect(screen.getByRole('link', { name: /Phone/ })).not.toHaveAttribute('target');
    });

    test('the new contact labels go through translation keys with English defaults', () => {
        render(<Footer />);

        expect(mockT).toHaveBeenCalledWith('contact.telegram_aria', 'Chat on Telegram');
        expect(mockT).toHaveBeenCalledWith('contact.viber_aria', 'Chat on Viber');
        expect(mockT).toHaveBeenCalledWith('contact.phone_label', 'Phone');
        expect(mockT).toHaveBeenCalledWith('contact.phone_aria', 'Phone: call');
    });
});

describe('Footer contact item hover and focus feedback', () => {
    const LINK_NAMES = [/Email/, /Telegram/, /Viber/, /Phone/];

    test.each(LINK_NAMES.map((name) => [String(name), name]))('%s item: badge tint, icon scale and value colour respond to hover and keyboard focus', (_label, name) => {
        render(<Footer />);

        const link = screen.getByRole('link', { name });
        const badge = link.querySelector('span[aria-hidden="true"]');
        const icon = badge.querySelector('svg');
        const value = link.querySelector('.text-gray');

        expect(link).toHaveClass('group', 'app__footer-link');
        expect(badge).toHaveClass('transition-colors', 'duration-base', 'ease-standard', 'group-hover:bg-accent-200', 'group-focus-visible:bg-accent-200');
        expect(icon).toHaveClass('transition-transform', 'duration-base', 'ease-standard', 'group-hover:scale-110', 'group-focus-visible:scale-110');
        expect(value).toHaveClass('transition-colors', 'group-hover:text-secondary-dark', 'group-focus-visible:text-secondary-dark');
    });

    test.each(LINK_NAMES.map((name) => [String(name), name]))('%s item: no vertical lift, shadow pop or transition-all', (_label, name) => {
        render(<Footer />);

        const link = screen.getByRole('link', { name });
        const classes = [link, ...link.querySelectorAll('*')].map((element) => element.getAttribute('class') || '').join(' ');

        expect(classes).not.toMatch(/translate/);
        expect(classes).not.toMatch(/shadow/);
        expect(classes).not.toMatch(/transition-all/);
    });
});

describe('Footer contact grid layout', () => {
    const LINK_NAMES = [/Email/, /Telegram/, /Viber/, /Phone/];

    function getContactLinks() {
        return LINK_NAMES.map((name) => screen.getByRole('link', { name }));
    }

    test('all four contact links share one grid container: one column on phones, two from 620px', () => {
        render(<Footer />);

        const links = getContactLinks();
        const grid = links[0].parentElement;

        expect(grid).toHaveClass('grid', 'grid-cols-1', 'min-[620px]:grid-cols-2');
        links.forEach((link) => expect(link.parentElement).toBe(grid));
    });

    test('contact links are in DOM order Email, Telegram, Viber, Phone', () => {
        render(<Footer />);

        const links = getContactLinks();

        links.slice(1).forEach((link, index) => {
            const previous = links[index];
            expect(previous.compareDocumentPosition(link) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
        });
    });

    test('every link badge is 75px and every title uses the reduced size', () => {
        render(<Footer />);

        getContactLinks().forEach((link) => {
            const badge = link.querySelector('span[aria-hidden="true"]');
            const title = link.querySelector('span.font-medium');

            expect(badge).toHaveClass('w-[75px]', 'h-[75px]');
            expect(badge).not.toHaveClass('w-[90px]', 'h-[90px]');
            expect(title).toHaveClass('text-xl', 'max-sm:text-lg');
            expect(title).not.toHaveClass('text-2xl', 'max-sm:text-xl');
        });
    });

    test('links can shrink inside their grid cell so long values wrap instead of overflowing', () => {
        render(<Footer />);

        getContactLinks().forEach((link) => expect(link).toHaveClass('min-w-0'));
    });
});
