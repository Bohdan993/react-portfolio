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

const getRegion = () => screen.getByRole('region', { name: 'Testimonials' });
const getDesktopCenter = () => screen.getByTestId('testimonial-card-center');
// Side cards are aria-hidden, so getByRole only sees them with
// `hidden: true` (and they have no accessible name to match on).
const getSideCards = () =>
    screen.getAllByRole('group', { hidden: true }).filter((slide) => slide.getAttribute('aria-hidden') === 'true');
const getSideCardLabels = () => getSideCards().map((card) => card.getAttribute('aria-label')).sort();

beforeEach(() => {
    mockTranslations = {};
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
            'a11y.testimonials_carousel': 'Відгуки',
            'a11y.carousel': 'карусель',
            'a11y.slide': 'слайд',
            'a11y.slide_position': '{{index}} з {{total}}',
        };
        render(<Harness />);

        expect(screen.getByRole('region', { name: 'Відгуки' })).toHaveAttribute('aria-roledescription', 'карусель');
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
