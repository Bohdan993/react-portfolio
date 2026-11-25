import React, { useRef } from 'react';
import '@testing-library/jest-dom';
import { render, screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

let mockTranslations = {};

vi.mock('react-i18next', () => ({
    useTranslation: () => ({
        // A per-test translation when set, else the defaultValue (2nd arg),
        // with {{placeholders}} interpolated from the options (3rd arg).
        t: (key, defaultValue, options) => {
            const template = key in mockTranslations ? mockTranslations[key] : defaultValue;
            if (typeof template !== 'string') return key;
            return template.replace(/{{\s*(\w+)\s*}}/g, (_, name) => (options && options[name]) ?? '');
        },
    }),
}));

// Picture builds its srcsets through urlFor; re-armed in beforeEach below (the
// repo's Vitest config resets mocks between tests).
vi.mock('../../Api/sanity', () => ({
    urlFor: vi.fn(),
}));

// eslint-disable-next-line import/first
import { urlFor } from '../../Api/sanity';
// eslint-disable-next-line import/first
import TestimonialCarousel from './TestimonialCarousel';
// eslint-disable-next-line import/first
import useTestimonialCarousel from './useTestimonialCarousel';

const items = [
    { id: 't1', name: 'Name One', role: 'Company One', quote: 'Feedback one' },
    { id: 't2', name: 'Name Two', role: 'Company Two', quote: 'Feedback two' },
    { id: 't3', name: 'Name Three', role: 'Company Three', quote: 'Feedback three' },
];

// Same wiring as Testimonial.jsx: one hook call shared by the nav buttons
// (outside the carousel) and the carousel itself, inside one keyboard-scope
// element whose ref goes to the hook.
function Harness({ list = items }) {
    const scopeRef = useRef(null);
    const { visibleItems, total, direction, handlePrev, handleNext } = useTestimonialCarousel(list, scopeRef);

    return (
        <section ref={scopeRef}>
            <button type="button" onClick={handlePrev}>Previous testimonial</button>
            <button type="button" onClick={handleNext}>Next testimonial</button>
            <TestimonialCarousel visibleItems={visibleItems} total={total} direction={direction} onNext={handleNext} onPrev={handlePrev} />
        </section>
    );
}

const getRegion = () => screen.getByRole('region', { name: 'Client reviews' });
const getDesktopCenter = () => screen.getByTestId('testimonial-card-center');
// Side cards are aria-hidden, so getByRole only sees them with
// `hidden: true` (and they have no accessible name to match on).
const getSideCards = () =>
    screen.getAllByRole('group', { hidden: true }).filter((slide) => slide.getAttribute('aria-hidden') === 'true');
const getSideCardLabels = () => getSideCards().map((card) => card.getAttribute('aria-label')).sort();

beforeEach(() => {
    mockTranslations = {};
    urlFor.mockImplementation((source) => (source ? {
        width: (w) => ({
            url: () => `https://cdn.test/avatar?w=${w}`,
            format: (f) => ({ url: () => `https://cdn.test/avatar.${f}?w=${w}` }),
        }),
    } : null));
});

describe('TestimonialCarousel - carousel semantics', () => {
    test('renders a named region with the carousel role description', () => {
        render(<Harness />);

        expect(getRegion()).toHaveAttribute('aria-roledescription', 'carousel');
    });

    test('the region carries the id it is given, so controls can point at it with aria-controls', () => {
        render(<TestimonialCarousel id="testimonial-carousel" visibleItems={[{ ...items[0], position: 'center', index: 0 }]} total={1} />);

        expect(getRegion()).toHaveAttribute('id', 'testimonial-carousel');
    });

    test('the region name and role descriptions are translatable', () => {
        mockTranslations = {
            'a11y.testimonials_carousel': 'Відгуки клієнтів',
            'a11y.carousel': 'карусель',
            'a11y.slide': 'слайд',
            'a11y.slide_position': '{{index}} з {{total}}',
        };
        render(<Harness />);

        expect(screen.getByRole('region', { name: 'Відгуки клієнтів' })).toHaveAttribute('aria-roledescription', 'карусель');
        expect(getDesktopCenter()).toHaveAttribute('aria-roledescription', 'слайд');
        expect(getDesktopCenter()).toHaveAccessibleName('1 з 3');
    });

    test('each desktop slide is a group labelled "{{index}} of {{total}}" with the slide role description', () => {
        render(<Harness />);

        expect(getDesktopCenter()).toHaveAttribute('role', 'group');
        expect(getDesktopCenter()).toHaveAttribute('aria-roledescription', 'slide');
        expect(getDesktopCenter()).toHaveAccessibleName('1 of 3');
        expect(getSideCardLabels()).toEqual(['2 of 3', '3 of 3']);
        for (const sideCard of getSideCards()) {
            expect(sideCard).toHaveAttribute('aria-roledescription', 'slide');
        }
    });

    test('the mobile single card is a slide group too', () => {
        render(<Harness />);
        const mobileCard = screen.getByTestId('testimonial-card-center-mobile');

        expect(mobileCard).toHaveAttribute('role', 'group');
        expect(mobileCard).toHaveAttribute('aria-roledescription', 'slide');
        expect(mobileCard).toHaveAccessibleName('1 of 3');
    });
});

describe('TestimonialCarousel - blurred side cards', () => {
    test('side cards are aria-hidden and inert, the center card is not', () => {
        render(<Harness />);

        expect(getSideCards()).toHaveLength(2);
        for (const sideCard of getSideCards()) {
            expect(sideCard).toHaveAttribute('inert');
        }
        expect(getDesktopCenter()).not.toHaveAttribute('aria-hidden');
        expect(getDesktopCenter()).not.toHaveAttribute('inert');
    });

    test('only the center slide (desktop + mobile copy) is exposed to assistive tech', () => {
        render(<Harness />);

        const exposedSlides = screen.getAllByRole('group');
        expect(exposedSlides.map((slide) => slide.getAttribute('aria-label'))).toEqual(['1 of 3', '1 of 3']);
        expect(within(getSideCards()[0]).getByText(/Feedback (two|three)/)).toBeInTheDocument();
    });

    test('a card that slides into the center loses aria-hidden and inert', async () => {
        render(<Harness />);

        userEvent.click(screen.getByRole('button', { name: 'Next testimonial' }));

        await waitFor(() => {
            expect(within(getDesktopCenter()).getByText('Feedback two')).toBeInTheDocument();
        });
        expect(getDesktopCenter()).not.toHaveAttribute('aria-hidden');
        expect(getDesktopCenter()).not.toHaveAttribute('inert');
        expect(getSideCardLabels()).toEqual(['1 of 3', '3 of 3']);
        for (const sideCard of getSideCards()) {
            expect(sideCard).toHaveAttribute('inert');
        }
    });

    test('a center-only carousel (fewer than 3 items) has no hidden cards', () => {
        render(<Harness list={items.slice(0, 2)} />);

        expect(getDesktopCenter()).not.toHaveAttribute('aria-hidden');
        expect(getDesktopCenter()).not.toHaveAttribute('inert');
        expect(getDesktopCenter()).toHaveAccessibleName('1 of 2');
    });
});

describe('TestimonialCarousel - live region', () => {
    test('is polite and empty on first render', () => {
        render(<Harness />);
        const status = within(getRegion()).getByRole('status');

        expect(status).toHaveAttribute('aria-live', 'polite');
        expect(status).toBeEmptyDOMElement();
    });

    test('announces the new slide after navigating, and updates on every change', async () => {
        render(<Harness />);
        const status = within(getRegion()).getByRole('status');

        userEvent.click(screen.getByRole('button', { name: 'Next testimonial' }));
        await waitFor(() => {
            expect(status).toHaveTextContent('Testimonial 2 of 3: Name Two');
        });

        userEvent.click(screen.getByRole('button', { name: 'Previous testimonial' }));
        await waitFor(() => {
            expect(status).toHaveTextContent('Testimonial 1 of 3: Name One');
        });
    });

    test('arrow keys on a focused control also update the announcement', async () => {
        render(<Harness />);
        const prevButton = screen.getByRole('button', { name: 'Previous testimonial' });
        prevButton.focus();

        userEvent.keyboard('{ArrowLeft}');

        await waitFor(() => {
            expect(within(getRegion()).getByRole('status')).toHaveTextContent('Testimonial 3 of 3: Name Three');
        });
    });
});

describe('TestimonialCarousel - drag', () => {
    test('both layouts (desktop row and mobile card) are draggable tracks', () => {
        render(<Harness />);

        expect(screen.getAllByTestId('testimonial-drag-track')).toHaveLength(2);
    });

    test('a single testimonial is not draggable', () => {
        render(<Harness list={items.slice(0, 1)} />);

        expect(screen.queryByTestId('testimonial-drag-track')).not.toBeInTheDocument();
    });

    test('without next/prev handlers nothing is draggable', () => {
        render(<TestimonialCarousel visibleItems={[{ ...items[0], position: 'center', index: 0 }, { ...items[1], position: 'right', index: 1 }]} total={2} />);

        expect(screen.queryByTestId('testimonial-drag-track')).not.toBeInTheDocument();
    });
});

describe('TestimonialCarousel - avatars', () => {
    const avatar = { asset: { _ref: 'image-abc-96x96-jpg' } };
    const itemsWithImages = items.map((item) => ({ ...item, image: avatar }));
    const getMobileCenter = () => screen.getByTestId('testimonial-card-center-mobile');

    test('the desktop center card renders a picture with the webp source first, then the avatar img as fallback', () => {
        render(<Harness list={itemsWithImages} />);

        // <source> has no role, so the markup order is asserted on the card's HTML:
        // the webp <source> must be the <picture>'s first child, directly before the <img>.
        expect(getDesktopCenter().innerHTML).toContain(
            '<picture class="shrink-0">'
            + '<source type="image/webp" srcset="https://cdn.test/avatar.webp?w=96 96w, https://cdn.test/avatar.webp?w=144 144w" sizes="48px">'
            + '<img src="https://cdn.test/avatar?w=144"',
        );
        const img = within(getDesktopCenter()).getByRole('img', { name: 'Name One' });
        expect(img).toHaveAttribute('srcset', 'https://cdn.test/avatar?w=96 96w, https://cdn.test/avatar?w=144 144w');
        expect(img).toHaveAttribute('sizes', '48px');
        expect(img).toHaveAttribute('width', '48');
        expect(img).toHaveAttribute('height', '48');
        expect(img).toHaveAttribute('loading', 'lazy');
    });

    test('the center card avatar keeps its rounded, cropped, black-bordered classes', () => {
        render(<Harness list={itemsWithImages} />);

        expect(within(getDesktopCenter()).getByRole('img', { name: 'Name One' })).toHaveClass(
            'w-12', 'h-12', 'rounded-full', 'object-cover', 'object-top', 'border-2', 'border-black',
        );
    });

    test('a side card avatar uses the secondary border instead of the black one', () => {
        render(<Harness list={itemsWithImages} />);

        const sideCards = getSideCards();

        expect(sideCards).toHaveLength(2);
        sideCards.forEach((card) => {
            const img = within(card).getByRole('img', { hidden: true });
            expect(img).toHaveClass('rounded-full', 'border-2', 'border-secondary');
            expect(img).not.toHaveClass('border-black');
        });
    });

    test('the mobile center card renders the same picture markup', () => {
        render(<Harness list={itemsWithImages} />);

        expect(getMobileCenter().innerHTML).toContain(
            '<picture class="shrink-0"><source type="image/webp" srcset="https://cdn.test/avatar.webp?w=96 96w',
        );
        const img = within(getMobileCenter()).getByRole('img', { name: 'Name One' });
        expect(img).toHaveAttribute('width', '48');
        expect(img).toHaveAttribute('height', '48');
        expect(img).toHaveAttribute('loading', 'lazy');
        expect(img).toHaveClass('rounded-full', 'border-2', 'border-black');
    });

    // The default avatar is a decorative circle (the name is already text beside it).
    const getDefaultAvatar = (card) => card.querySelector('svg[aria-hidden="true"]').parentElement;

    test('renders a default avatar instead of a picture or img for an item without an image', () => {
        render(<Harness />);

        [getDesktopCenter(), getMobileCenter()].forEach((card) => {
            expect(within(card).queryByRole('img')).not.toBeInTheDocument();
            expect(card.querySelector('img')).toBeNull();
            expect(card.innerHTML).not.toContain('<picture');
            expect(card.querySelector('svg[aria-hidden="true"]')).toBeInTheDocument();
        });
    });

    test('the default avatar is a 48px rounded circle with the black border on the center cards', () => {
        render(<Harness />);

        [getDesktopCenter(), getMobileCenter()].forEach((card) => {
            expect(getDefaultAvatar(card)).toHaveClass('w-12', 'h-12', 'rounded-full', 'border-2', 'border-black');
        });
    });

    test('a side card default avatar uses the secondary border instead of the black one', () => {
        render(<Harness />);

        getSideCards().forEach((card) => {
            const circle = getDefaultAvatar(card);
            expect(circle).toHaveClass('w-12', 'h-12', 'rounded-full', 'border-2', 'border-secondary');
            expect(circle).not.toHaveClass('border-black');
        });
    });

    // Regression: the <picture> used to be `display: contents`, which promoted its
    // (zero-width, display-reset) <source> to a flex item of the `gap-4` author row, so the
    // photo avatar sat 16px further right than the default circle. The <picture> is now the
    // single flex item (shrink-0, like the default circle) and the <img> fills it.
    test('the photo avatar is wrapped in a non-contents, shrink-0 picture so it is one flex item like the default circle', () => {
        render(<Harness list={itemsWithImages} />);

        [getDesktopCenter(), getMobileCenter(), ...getSideCards()].forEach((card) => {
            const picture = card.querySelector('picture');
            expect(picture).toHaveClass('shrink-0');
            expect(picture).not.toHaveClass('contents');
            expect(picture.closest('div.mt-auto')).toBe(picture.parentElement);
        });
    });

    test('the photo avatar and the default avatar share the same size, shrink and border classes', () => {
        const classesOf = (element) => ['w-12', 'h-12', 'rounded-full', 'border-2'].filter((c) => element.classList.contains(c));
        const { unmount } = render(<Harness list={itemsWithImages} />);
        const photo = within(getDesktopCenter()).getByRole('img', { name: 'Name One' });
        const photoItemClasses = [photo.parentElement, photo].flatMap((e) => [...e.classList]);
        unmount();

        render(<Harness />);
        const circle = getDefaultAvatar(getDesktopCenter());

        expect(classesOf(photo)).toEqual(classesOf(circle));
        expect(photoItemClasses).toContain('shrink-0');
        expect(circle).toHaveClass('shrink-0');
    });

    test('an item with an image does not render the default avatar', () => {
        render(<Harness list={itemsWithImages} />);

        expect(getDesktopCenter().querySelector('svg')).toBeNull();
    });
});
