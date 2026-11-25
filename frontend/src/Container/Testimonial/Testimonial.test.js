import React from 'react';
import '@testing-library/jest-dom';
import { render, screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const mockTestimonials = [
    { _id: 't1', image: 'img1', feedback: 'Feedback one', name: 'Name One', company: 'Company One' },
    { _id: 't2', image: 'img2', feedback: 'Feedback two', name: 'Name Two', company: 'Company Two' },
    { _id: 't3', image: 'img3', feedback: 'Feedback three', name: 'Name Three', company: 'Company Three' },
];

// Per-test stand-in for a loaded locale: keys listed here return their
// "translated" value instead of the English default (reset after each test).
let mockTranslations = {};

vi.mock('react-i18next', () => ({
    useTranslation: () => ({
        // Returns the defaultValue (2nd arg), or the key when no default is
        // given - the same fallback real i18next uses for a missing key.
        t: (key, defaultValue) => {
            if (key in mockTranslations) return mockTranslations[key];
            return typeof defaultValue === 'string' ? defaultValue : key;
        },
        i18n: { language: 'en', resolvedLanguage: 'en', changeLanguage: vi.fn() },
    }),
}));

vi.mock('../../Api/sanity', () => ({
    client: { fetch: vi.fn() },
    urlFor: vi.fn(() => ({ url: () => 'mock-url' })),
}));

// Chainable stand-in for the @sanity/image-url builder urlFor() returns: the
// requested width (if any) ends up as a `w` query param on the final URL, and a
// forced format (Picture's WebP <source>) as an extension on the host.
const fakeImageBuilder = (width, format) => ({
    width: (w) => fakeImageBuilder(w, format),
    format: (f) => fakeImageBuilder(width, f),
    url: () => {
        const host = format ? `mock-url.${format}` : 'mock-url';
        return width ? `${host}?w=${width}` : host;
    },
});

// eslint-disable-next-line import/first
import { client, urlFor } from '../../Api/sanity';
// eslint-disable-next-line import/first
import Testimonial from './Testimonial';

async function renderTestimonialAndWaitForData() {
    render(<Testimonial />);
    // Wait for the mocked Sanity fetch to resolve so the effect settles inside
    // an act()-wrapped update before any interaction assertions run. Waits on
    // the desktop center card's testid (unique) rather than
    // `findByText('Feedback one')` - since the mobile single-card slide
    // (TestimonialCarousel.jsx's `< md` block) renders the SAME centered
    // testimonial's text a second time (jsdom has no real stylesheet, so the
    // `hidden md:flex`/`md:hidden` Tailwind classes that make the two blocks
    // mutually exclusive in a real browser don't hide anything here - both
    // are simultaneously present in the test DOM), `findByText` would now
    // match two elements and throw.
    await screen.findByTestId('testimonial-card-center');
}

// TestimonialCarousel.jsx's own left/center/right sliding-card visual keeps
// every visible testimonial mounted simultaneously (3 mock items here means
// all 3 are on screen at once, just in different slots) - unlike the old
// single-card crossfade this replaced, `getByText('Feedback one')` alone no
// longer tells you WHICH slot a testimonial is in. The carousel marks its
// highlighted slot with `data-testid="testimonial-card-center"` (and
// `aria-current="true"`) specifically so tests (and assistive tech) can
// identify the "currently active" card - this helper scopes queries to that
// element the same way the old tests implicitly scoped to "the one card
// that's rendered".
//
// This is specifically the DESKTOP center card. The mobile single-card slide
// added alongside it uses its own, differently-named testid
// (`testimonial-card-center-mobile`, see `getMobileCenterCard()` below) so
// the two never collide under `getByTestId` - existing tests that scope via
// this helper keep asserting on the desktop 3-up card exactly as before.
function getCenterCard() {
    return screen.getByTestId('testimonial-card-center');
}

// The mobile single-card slide's own centered card (see
// TestimonialCarousel.jsx's "Mobile fix" header comment) - real browsers show
// only one of this or `getCenterCard()` at a time depending on viewport
// width, but jsdom has no stylesheet so both are always in the test DOM
// simultaneously; this helper scopes assertions to the mobile-only one.
function getMobileCenterCard() {
    return screen.getByTestId('testimonial-card-center-mobile');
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
    // no-op before every test - the vi.mock() factory literal above only
    // runs once at mock-eval time, so it must be re-armed here every time,
    // exactly like client.fetch above.
    urlFor.mockImplementation((source) => (source ? fakeImageBuilder() : null));
});

afterEach(() => {
    vi.clearAllMocks();
    mockTranslations = {};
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
    test('clicking "Next testimonial" advances the CENTERED testimonial, wrapping back to the first after the last', async () => {
        await renderTestimonialAndWaitForData();

        const nextButton = screen.getByRole('button', { name: 'Next testimonial' });

        expect(within(getCenterCard()).getByText('Feedback one')).toBeInTheDocument();

        userEvent.click(nextButton);
        await waitFor(() => {
            expect(within(getCenterCard()).getByText('Feedback two')).toBeInTheDocument();
        });

        userEvent.click(nextButton);
        await waitFor(() => {
            expect(within(getCenterCard()).getByText('Feedback three')).toBeInTheDocument();
        });

        // currentIndex === testimonials.length - 1 -> wraps back to 0
        userEvent.click(nextButton);
        await waitFor(() => {
            expect(within(getCenterCard()).getByText('Feedback one')).toBeInTheDocument();
        });
    });

    test('clicking "Previous testimonial" rewinds the CENTERED testimonial, wrapping to the last from the first', async () => {
        await renderTestimonialAndWaitForData();

        const prevButton = screen.getByRole('button', { name: 'Previous testimonial' });

        // currentIndex === 0 -> wraps to testimonials.length - 1
        userEvent.click(prevButton);
        await waitFor(() => {
            expect(within(getCenterCard()).getByText('Feedback three')).toBeInTheDocument();
        });

        userEvent.click(prevButton);
        await waitFor(() => {
            expect(within(getCenterCard()).getByText('Feedback two')).toBeInTheDocument();
        });

        userEvent.click(prevButton);
        await waitFor(() => {
            expect(within(getCenterCard()).getByText('Feedback one')).toBeInTheDocument();
        });
    });

    test('the centered name and company track the current testimonial index', async () => {
        await renderTestimonialAndWaitForData();

        expect(within(getCenterCard()).getByText('Name One')).toBeInTheDocument();
        expect(within(getCenterCard()).getByText('Company One')).toBeInTheDocument();

        userEvent.click(screen.getByRole('button', { name: 'Next testimonial' }));

        await waitFor(() => {
            expect(within(getCenterCard()).getByText('Name Two')).toBeInTheDocument();
        });
        expect(within(getCenterCard()).getByText('Company Two')).toBeInTheDocument();
    });

    test('the ArrowRight/ArrowLeft keys also move the centered testimonial while a carousel control has focus', async () => {
        await renderTestimonialAndWaitForData();

        expect(within(getCenterCard()).getByText('Feedback one')).toBeInTheDocument();
        // The keyboard nav (useTestimonialCarousel.js) only reacts while focus
        // is inside the testimonial section; userEvent.keyboard types into the
        // focused element like a real key press.
        screen.getByRole('button', { name: 'Next testimonial' }).focus();

        userEvent.keyboard('{ArrowRight}');
        await waitFor(() => {
            expect(within(getCenterCard()).getByText('Feedback two')).toBeInTheDocument();
        });

        userEvent.keyboard('{ArrowLeft}');
        await waitFor(() => {
            expect(within(getCenterCard()).getByText('Feedback one')).toBeInTheDocument();
        });
    });
});

describe('Testimonial carousel - controls wiring and keyboard scope', () => {
    test('the prev/next buttons have aria-controls pointing at the carousel region id', async () => {
        await renderTestimonialAndWaitForData();

        const regionId = screen.getByRole('region', { name: 'Client reviews' }).id;

        expect(regionId).not.toBe('');
        expect(screen.getByRole('button', { name: 'Previous testimonial' })).toHaveAttribute('aria-controls', regionId);
        expect(screen.getByRole('button', { name: 'Next testimonial' })).toHaveAttribute('aria-controls', regionId);
    });

    test('arrow keys in an input or on a button elsewhere on the page do not move the slide', async () => {
        render(
            <>
                <Testimonial />
                <input aria-label="Elsewhere input" />
                <button type="button">Elsewhere button</button>
            </>
        );
        await screen.findByTestId('testimonial-card-center');

        screen.getByRole('textbox', { name: 'Elsewhere input' }).focus();
        userEvent.keyboard('{ArrowRight}');
        screen.getByRole('button', { name: 'Elsewhere button' }).focus();
        userEvent.keyboard('{ArrowRight}');

        expect(within(getCenterCard()).getByText('Feedback one')).toBeInTheDocument();
    });
});

describe('Testimonial - heading row layout', () => {
    test('stacks the heading above the nav buttons below sm and puts them side by side from sm up', async () => {
        await renderTestimonialAndWaitForData();

        const row = screen.getByRole('heading', { name: 'Testimonials' }).parentElement;
        expect(row).toHaveClass('flex-col', 'sm:flex-row');
        expect(row).toContainElement(screen.getByRole('button', { name: 'Next testimonial' }));
    });

    test('the loading heading row reserves the stacked height below sm and the side-by-side height from sm up', () => {
        client.fetch.mockImplementation(() => new Promise(() => {}));
        render(<Testimonial />);

        const row = screen.getByRole('heading', { name: 'Testimonials' }).parentElement;
        expect(row).toHaveClass('min-h-[124px]', 'sm:min-h-[56px]', 'md:min-h-[72px]', 'xxxl:min-h-[100px]');
    });
});

describe('Testimonial - loading placeholder', () => {
    const getPlaceholder = () => screen.queryByTestId('testimonial-placeholder');

    test('announces the loading state via a status element, which is gone once the data arrives', async () => {
        client.fetch.mockResolvedValue(mockTestimonials);
        render(<Testimonial />);

        expect(screen.getByText('Loading testimonials')).toHaveAttribute('role', 'status');
        await waitFor(() => expect(screen.queryByText('Loading testimonials')).not.toBeInTheDocument());
    });

    test('reserves the carousel space with an aria-hidden placeholder until the data arrives, then shows the carousel', async () => {
        let resolveTestimonials;
        client.fetch.mockImplementation(() => new Promise((resolve) => { resolveTestimonials = resolve; }));
        render(<Testimonial />);

        expect(getPlaceholder()).toHaveAttribute('aria-hidden', 'true');
        expect(screen.queryByRole('region', { name: 'Client reviews' })).not.toBeInTheDocument();

        resolveTestimonials(mockTestimonials);

        expect(await screen.findByRole('region', { name: 'Client reviews' })).toBeInTheDocument();
        expect(getPlaceholder()).not.toBeInTheDocument();
    });

    test('the placeholder is replaced by the error message when loading fails', async () => {
        client.fetch.mockRejectedValue(new Error('network'));
        render(<Testimonial />);

        await screen.findByRole('alert');
        expect(getPlaceholder()).not.toBeInTheDocument();
    });

    test('the placeholder goes away when the dataset is empty', async () => {
        client.fetch.mockResolvedValue([]);
        render(<Testimonial />);

        await waitFor(() => expect(getPlaceholder()).not.toBeInTheDocument());
        expect(screen.queryByRole('region', { name: 'Client reviews' })).not.toBeInTheDocument();
    });
});

// Mobile single-card slide (TestimonialCarousel.jsx's `< md` block, added
// alongside the pre-existing desktop 3-up layout to fix the "looks bad on
// mobile" report) - mirrors the exact same centered testimonial the desktop
// card shows, so it should track `currentIndex` identically for both click
// and keyboard nav.
describe('Testimonial carousel - mobile single-card slide', () => {
    test('renders the same centered testimonial as the desktop card', async () => {
        await renderTestimonialAndWaitForData();

        expect(within(getMobileCenterCard()).getByText('Feedback one')).toBeInTheDocument();
        expect(within(getMobileCenterCard()).getByText('Name One')).toBeInTheDocument();
        expect(within(getMobileCenterCard()).getByText('Company One')).toBeInTheDocument();
    });

    test('clicking "Next testimonial" advances the mobile card in lockstep with the desktop card', async () => {
        await renderTestimonialAndWaitForData();

        userEvent.click(screen.getByRole('button', { name: 'Next testimonial' }));

        await waitFor(() => {
            expect(within(getMobileCenterCard()).getByText('Feedback two')).toBeInTheDocument();
        });
        expect(within(getCenterCard()).getByText('Feedback two')).toBeInTheDocument();
    });

    test('clicking "Previous testimonial" rewinds the mobile card in lockstep with the desktop card', async () => {
        await renderTestimonialAndWaitForData();

        userEvent.click(screen.getByRole('button', { name: 'Previous testimonial' }));

        await waitFor(() => {
            expect(within(getMobileCenterCard()).getByText('Feedback three')).toBeInTheDocument();
        });
        expect(within(getCenterCard()).getByText('Feedback three')).toBeInTheDocument();
    });
});


describe('Testimonial carousel controls - Enter/Space activation', () => {
    // TestimonialCarousel.jsx attaches no custom onKeyDown handler to these
    // controls (unlike e.g. Work.jsx's filter chips), so Enter/Space
    // activation is provided for free by native <button> semantics: a
    // focused <button> fires a "click" event in response to Enter/Space in
    // every real browser. userEvent.click below exercises exactly that
    // resulting click.
    test('activating "Next testimonial" while focused (as Enter/Space would) advances the testimonial', async () => {
        await renderTestimonialAndWaitForData();

        const nextButton = screen.getByRole('button', { name: 'Next testimonial' });
        nextButton.focus();
        expect(nextButton).toHaveFocus();

        userEvent.click(nextButton);

        await waitFor(() => {
            expect(within(getCenterCard()).getByText('Feedback two')).toBeInTheDocument();
        });
    });

    test('activating "Previous testimonial" while focused (as Enter/Space would) rewinds the testimonial', async () => {
        await renderTestimonialAndWaitForData();

        const prevButton = screen.getByRole('button', { name: 'Previous testimonial' });
        prevButton.focus();
        expect(prevButton).toHaveFocus();

        userEvent.click(prevButton);

        await waitFor(() => {
            expect(within(getCenterCard()).getByText('Feedback three')).toBeInTheDocument();
        });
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
        await screen.findByText('Testimonials');

        expect(screen.queryByText('0')).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Previous testimonial' })).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Next testimonial' })).not.toBeInTheDocument();
        expect(screen.queryByTestId('testimonial-card-center')).not.toBeInTheDocument();
    });
});

// TestimonialCarousel.jsx's own sparse-dataset guard: fewer than 3 real
// testimonials would otherwise duplicate the one non-centered item into
// both the "left" and "right" slots via the reference's modulo math - this
// project instead hides the side cards entirely below 3 items (same
// "decide sensibly for the sparse case" precedent as Masonry's single-item
// handling, referenced in TestimonialCarousel.jsx's own header comment).
describe('Testimonial carousel - sparse dataset (fewer than 3 real testimonials)', () => {
    test('with exactly 1 testimonial, only the center card renders and there are no prev/next controls to go nowhere', async () => {
        client.fetch.mockImplementation((query) => {
            if (query.includes('testimonials')) {
                return Promise.resolve([mockTestimonials[0]]);
            }
            if (query.includes('brands')) {
                return Promise.resolve([]);
            }
            return Promise.resolve([]);
        });

        render(<Testimonial />);

        // Not `findByText('Feedback one')` - both the desktop center card and
        // the mobile single-card slide render the same centered testimonial
        // simultaneously in jsdom (no real stylesheet to make their
        // `hidden md:flex`/`md:hidden` classes mutually exclusive), so that
        // text now matches twice. The testid is unique to the desktop card.
        await screen.findByTestId('testimonial-card-center');

        expect(getCenterCard()).toBeInTheDocument();
        expect(screen.queryByText('Feedback two')).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Previous testimonial' })).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Next testimonial' })).not.toBeInTheDocument();
    });

    test('with exactly 2 testimonials, only the center card renders (no duplicated side card) but prev/next still toggle between them', async () => {
        client.fetch.mockImplementation((query) => {
            if (query.includes('testimonials')) {
                return Promise.resolve([mockTestimonials[0], mockTestimonials[1]]);
            }
            if (query.includes('brands')) {
                return Promise.resolve([]);
            }
            return Promise.resolve([]);
        });

        render(<Testimonial />);

        // See the single-testimonial test above for why this waits on the
        // testid rather than `findByText('Feedback one')`.
        await screen.findByTestId('testimonial-card-center');

        // Only one card in the DOM at all (the center one) - no left/right
        // duplicate of "Feedback two" sitting off to the side.
        expect(screen.queryByText('Feedback two')).not.toBeInTheDocument();

        const nextButton = screen.getByRole('button', { name: 'Next testimonial' });
        userEvent.click(nextButton);

        await waitFor(() => {
            expect(within(getCenterCard()).getByText('Feedback two')).toBeInTheDocument();
        });
        expect(screen.queryByText('Feedback one')).not.toBeInTheDocument();
    });
});

// Round 4c (superseded, see below): the previous single-card carousel used an
// AnimatePresence exitBeforeEnter crossfade keyed on the current
// testimonial's stable Sanity `_id`. TestimonialCarousel.jsx's 3-up sliding
// layout keys every visible card (left/center/right) by that same stable
// `_id` at whichever slot it currently occupies - this guards that the
// underlying key discipline (never a bare array index or position string)
// survived the rewrite, since regressing to index/position keys would
// silently break AnimatePresence's enter/exit tracking without necessarily
// throwing in this test environment.
describe('Testimonial carousel - AnimatePresence crossfade regression guard', () => {
    test('no React "key" prop warnings fire while cycling through slides', async () => {
        const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

        await renderTestimonialAndWaitForData();
        const nextButton = screen.getByRole('button', { name: 'Next testimonial' });

        userEvent.click(nextButton);
        await waitFor(() => {
            expect(within(getCenterCard()).getByText('Feedback two')).toBeInTheDocument();
        });
        userEvent.click(nextButton);
        await waitFor(() => {
            expect(within(getCenterCard()).getByText('Feedback three')).toBeInTheDocument();
        });

        const keyWarnings = consoleErrorSpy.mock.calls.filter(([message]) =>
            typeof message === 'string' && message.includes('key')
        );
        expect(keyWarnings).toHaveLength(0);

        consoleErrorSpy.mockRestore();
    });
});

describe('Testimonial avatars', () => {
    test('requests each avatar at 96px and 144px wide (2x and 3x its 48px display size), WebP first', async () => {
        await renderTestimonialAndWaitForData();

        const avatars = screen.getAllByRole('img', { name: 'Name One' });
        expect(avatars.length).toBeGreaterThan(0);
        avatars.forEach((avatar) => {
            expect(avatar).toHaveAttribute('src', 'mock-url?w=144');
            expect(avatar).toHaveAttribute('srcset', 'mock-url?w=96 96w, mock-url?w=144 144w');
        });
        // <source> has no role: assert on the center card's HTML that the webp
        // <source> comes first in the <picture>, directly before the <img>.
        expect(getCenterCard().innerHTML).toContain(
            '<source type="image/webp" srcset="mock-url.webp?w=96 96w, mock-url.webp?w=144 144w" sizes="48px"><img src="mock-url?w=144"',
        );
    });
});

describe('Testimonial - translated UI strings', () => {
    test('the English heading text is unchanged', async () => {
        await renderTestimonialAndWaitForData();

        expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(/^Testimonials$/);
    });

    test('the heading comes from a translation key', async () => {
        mockTranslations = { 'testimonial.heading': 'Відгуки' };
        await renderTestimonialAndWaitForData();

        expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(/^Відгуки$/);
    });

    test('the section heading has id "testimonial-heading" and names the testimonial section landmark', async () => {
        await renderTestimonialAndWaitForData();

        expect(screen.getByRole('heading', { level: 2 })).toHaveAttribute('id', 'testimonial-heading');
        expect(screen.getByRole('region', { name: 'Testimonials' })).toHaveAttribute('id', 'testimonial');
    });

    test('the English load-error message is unchanged and announced as an alert', async () => {
        client.fetch.mockRejectedValue(new Error('network'));
        render(<Testimonial />);

        expect(await screen.findByRole('alert')).toHaveTextContent(
            'Something went wrong loading testimonials. Please try again later.'
        );
    });

    test('the load-error message is translated', async () => {
        mockTranslations = { 'testimonial.load_error': 'Не вдалося завантажити відгуки. Спробуйте пізніше.' };
        client.fetch.mockRejectedValue(new Error('network'));
        render(<Testimonial />);

        expect(await screen.findByRole('alert')).toHaveTextContent(
            'Не вдалося завантажити відгуки. Спробуйте пізніше.'
        );
    });
});
