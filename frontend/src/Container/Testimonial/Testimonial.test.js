import React from 'react';
import '@testing-library/jest-dom';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const mockTestimonials = [
    { _id: 't1', image: 'img1', feedback: 'Feedback one', name: 'Name One', company: 'Company One' },
    { _id: 't2', image: 'img2', feedback: 'Feedback two', name: 'Name Two', company: 'Company Two' },
    { _id: 't3', image: 'img3', feedback: 'Feedback three', name: 'Name Three', company: 'Company Three' },
];

jest.mock('../../Api/sanity', () => ({
    client: { fetch: jest.fn() },
    urlFor: jest.fn(() => ({ url: () => 'mock-url' })),
}));

// eslint-disable-next-line import/first
import { client, urlFor } from '../../Api/sanity';
// eslint-disable-next-line import/first
import Testimonial from './Testimonial';

async function renderTestimonialAndWaitForData() {
    render(<Testimonial />);
    // Wait for the mocked Sanity fetch to resolve so the effect settles inside
    // an act()-wrapped update before any interaction assertions run.
    await screen.findByText('Feedback one');
}

beforeEach(() => {
    // Testimonial.jsx fires two separate client.fetch() calls (testimonials
    // query, then brands query) off the same mocked client - branch on the
    // GROQ query string so each call resolves the right fixture.
    client.fetch.mockImplementation((query) => {
        if (query.includes('testimonials')) {
            return Promise.resolve(mockTestimonials);
        }
        if (query.includes('brands')) {
            return Promise.resolve([]);
        }
        return Promise.resolve([]);
    });

    // CRA's Jest config sets resetMocks: true, which resets urlFor to a
    // no-op before every test - the jest.mock() factory literal above only
    // runs once at mock-eval time, so it must be re-armed here every time,
    // exactly like client.fetch above.
    urlFor.mockImplementation((source) => (source ? { url: () => 'mock-url' } : null));
});

afterEach(() => {
    jest.clearAllMocks();
});

describe('Testimonial carousel controls - semantics', () => {
    test('previous and next controls render as real <button> elements with the correct aria-label', async () => {
        await renderTestimonialAndWaitForData();

        const prevButton = screen.getByRole('button', { name: 'Previous testimonial' });
        const nextButton = screen.getByRole('button', { name: 'Next testimonial' });

        expect(prevButton.tagName).toBe('BUTTON');
        expect(nextButton.tagName).toBe('BUTTON');
        expect(prevButton).toHaveAttribute('type', 'button');
        expect(nextButton).toHaveAttribute('type', 'button');
    });
});

describe('Testimonial carousel controls - keyboard reachability', () => {
    test('both controls are reachable by role/name query (not just a class selector)', async () => {
        await renderTestimonialAndWaitForData();

        expect(screen.getByRole('button', { name: 'Previous testimonial' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Next testimonial' })).toBeInTheDocument();
    });

    test('Tab reaches both controls in DOM order', async () => {
        await renderTestimonialAndWaitForData();

        const prevButton = screen.getByRole('button', { name: 'Previous testimonial' });
        const nextButton = screen.getByRole('button', { name: 'Next testimonial' });

        userEvent.tab();
        expect(prevButton).toHaveFocus();

        userEvent.tab();
        expect(nextButton).toHaveFocus();
    });
});

describe('Testimonial carousel controls - index navigation', () => {
    test('clicking "Next testimonial" advances the shown testimonial, wrapping back to the first after the last', async () => {
        await renderTestimonialAndWaitForData();

        const nextButton = screen.getByRole('button', { name: 'Next testimonial' });

        expect(screen.getByText('Feedback one')).toBeInTheDocument();

        userEvent.click(nextButton);
        expect(await screen.findByText('Feedback two')).toBeInTheDocument();

        userEvent.click(nextButton);
        expect(await screen.findByText('Feedback three')).toBeInTheDocument();

        // currentIndex === testimonials.length - 1 -> wraps back to 0
        userEvent.click(nextButton);
        expect(await screen.findByText('Feedback one')).toBeInTheDocument();
    });

    test('clicking "Previous testimonial" rewinds the shown testimonial, wrapping to the last from the first', async () => {
        await renderTestimonialAndWaitForData();

        const prevButton = screen.getByRole('button', { name: 'Previous testimonial' });

        // currentIndex === 0 -> wraps to testimonials.length - 1
        userEvent.click(prevButton);
        expect(await screen.findByText('Feedback three')).toBeInTheDocument();

        userEvent.click(prevButton);
        expect(await screen.findByText('Feedback two')).toBeInTheDocument();

        userEvent.click(prevButton);
        expect(await screen.findByText('Feedback one')).toBeInTheDocument();
    });

    test('the name and company shown track the current testimonial index', async () => {
        await renderTestimonialAndWaitForData();

        expect(screen.getByText('Name One')).toBeInTheDocument();
        expect(screen.getByText('Company One')).toBeInTheDocument();

        userEvent.click(screen.getByRole('button', { name: 'Next testimonial' }));

        expect(await screen.findByText('Name Two')).toBeInTheDocument();
        expect(screen.getByText('Company Two')).toBeInTheDocument();
    });
});

describe('Testimonial carousel controls - Enter/Space activation', () => {
    // Testimonial.jsx attaches no custom onKeyDown handler to these controls
    // (unlike e.g. Work.jsx's filter chips), so Enter/Space activation is
    // provided for free by native <button> semantics: a focused <button>
    // fires a "click" event in response to Enter/Space in every real browser.
    // fireEvent.click below exercises exactly that resulting click.
    test('activating "Next testimonial" while focused (as Enter/Space would) advances the testimonial', async () => {
        await renderTestimonialAndWaitForData();

        const nextButton = screen.getByRole('button', { name: 'Next testimonial' });
        nextButton.focus();
        expect(nextButton).toHaveFocus();

        fireEvent.click(nextButton);

        expect(await screen.findByText('Feedback two')).toBeInTheDocument();
    });

    test('activating "Previous testimonial" while focused (as Enter/Space would) rewinds the testimonial', async () => {
        await renderTestimonialAndWaitForData();

        const prevButton = screen.getByRole('button', { name: 'Previous testimonial' });
        prevButton.focus();
        expect(prevButton).toHaveFocus();

        fireEvent.click(prevButton);

        expect(await screen.findByText('Feedback three')).toBeInTheDocument();
    });
});

// F8 prerequisite fix: `testimonials.length && (...)` short-circuited to the
// literal number 0 (not a boolean) when the array was empty, and React
// rendered that stray "0" as visible text. `testimonials.length > 0 && (...)`
// renders nothing instead.
describe('Testimonial - zero-testimonials edge case (F8 regression guard)', () => {
    test('renders no stray "0" and no carousel controls when the testimonials dataset is empty', async () => {
        client.fetch.mockImplementation((query) => {
            if (query.includes('testimonials')) {
                return Promise.resolve([]);
            }
            if (query.includes('brands')) {
                return Promise.resolve([]);
            }
            return Promise.resolve([]);
        });

        render(<Testimonial />);

        // The heading always renders, so it's a safe anchor to wait on before
        // asserting on the (absent) carousel body.
        await screen.findByText('Testimonial');

        expect(screen.queryByText('0')).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Previous testimonial' })).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Next testimonial' })).not.toBeInTheDocument();
    });
});

// Round 4c: the instant currentIndex swap is now an AnimatePresence
// exitBeforeEnter crossfade keyed on the current testimonial's stable Sanity
// `_id` (data shape confirmed via mockTestimonials above). exitBeforeEnter means
// the outgoing slide's text can still be present in the DOM for the brief
// exit-animation window right after a click - these tests assert on the
// eventual settled state via findBy, not on an immediate synchronous swap,
// which is what actually changed vs. the pre-4c behavior.
describe('Testimonial carousel - AnimatePresence crossfade regression guard', () => {
    test('no React "key" prop warnings fire while cycling through slides', async () => {
        const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

        await renderTestimonialAndWaitForData();
        const nextButton = screen.getByRole('button', { name: 'Next testimonial' });

        userEvent.click(nextButton);
        await screen.findByText('Feedback two');
        userEvent.click(nextButton);
        await screen.findByText('Feedback three');

        const keyWarnings = consoleErrorSpy.mock.calls.filter(([message]) =>
            typeof message === 'string' && message.includes('key')
        );
        expect(keyWarnings).toHaveLength(0);

        consoleErrorSpy.mockRestore();
    });
});
