import React from 'react';
import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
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

// Plain passthrough elements: these tests cover only the mobile toggle's
// accessible name, not framer-motion's reveal animation.
vi.mock('framer-motion', () => {
    const ReactLib = require('react');
    const passthrough = ({ initial, animate, exit, transition, ...rest }) => ReactLib.createElement('div', rest);
    return {
        motion: { div: passthrough },
        AnimatePresence: ({ children }) => ReactLib.createElement(ReactLib.Fragment, null, children),
        useReducedMotion: () => false,
    };
});

// Chain mock shaped like the real builder (what <Picture /> calls):
// urlFor(img).width(w).url() and urlFor(img).width(w).format(f).url().
vi.mock('../../Api/sanity', () => ({
    urlFor: vi.fn(),
}));

// eslint-disable-next-line import/first
import { urlFor } from '../../Api/sanity';
// eslint-disable-next-line import/first
import FlipCards from './FlipCards';

const ITEMS = [{ id: 'design', title: 'Web Design', description: 'Pixel-perfect layouts' }];
const IMAGE = { asset: { _ref: 'image-abc-2400x1792-jpg' } };
const ITEMS_WITH_IMAGE = [{ ...ITEMS[0], image: IMAGE }];

// The repo's Vitest config resets mocks between tests, so urlFor is re-armed
// here (the vi.mock factory only runs once).
beforeEach(() => {
    mockTranslations = {};
    urlFor.mockImplementation((source) => ({
        width: (w) => ({
            url: () => `https://cdn.test/${source.asset._ref}?w=${w}`,
            format: (f) => ({ url: () => `https://cdn.test/${source.asset._ref}?w=${w}&fm=${f}` }),
        }),
    }));
});

// jsdom applies no CSS, so both the desktop flip card and the mobile tap-card
// (CSS-gated to opposite sides of the lg breakpoint) are present here: every
// card has two toggle buttons sharing one open state.
const getDesktopToggle = (name) =>
    screen.getAllByRole('button', { name }).find((button) => document.getElementById(button.getAttribute('aria-controls')));

describe('FlipCards mobile toggle label', () => {
    test('reads "Show details about {title}" closed and "Hide details about {title}" open', () => {
        render(<FlipCards items={ITEMS} />);

        userEvent.click(screen.getAllByRole('button', { name: 'Show details about Web Design' })[0]);

        const hideButtons = screen.getAllByRole('button', { name: 'Hide details about Web Design' });
        expect(hideButtons).toHaveLength(2);
        hideButtons.forEach((button) => expect(button).toHaveAttribute('aria-expanded', 'true'));
    });

    test('is translated via a11y.show_details / a11y.hide_details with the title interpolated', () => {
        mockTranslations = {
            'a11y.show_details': 'Показати деталі: {{title}}',
            'a11y.hide_details': 'Сховати деталі: {{title}}',
        };
        render(<FlipCards items={ITEMS} />);

        userEvent.click(screen.getAllByRole('button', { name: 'Показати деталі: Web Design' })[0]);

        expect(screen.getAllByRole('button', { name: 'Сховати деталі: Web Design' })).toHaveLength(2);
    });
});

describe('FlipCards headings', () => {
    test('renders card titles as level-3 headings (the section heading is an h2)', () => {
        render(<FlipCards items={ITEMS} />);

        expect(screen.getAllByRole('heading', { level: 3, name: 'Web Design' })).toHaveLength(2);
        expect(screen.queryByRole('heading', { level: 4 })).not.toBeInTheDocument();
    });
});

describe('FlipCards desktop flip card keyboard access', () => {
    test('has no tabIndex-ed or aria-labelled generic element - the only stops are native buttons', () => {
        const { container } = render(<FlipCards items={ITEMS} />);

        expect(container.querySelectorAll('[tabindex]')).toHaveLength(0);
        expect(container.querySelectorAll('div[aria-label]')).toHaveLength(0);
    });

    test('exposes a disclosure button whose back face is hidden from assistive tech until expanded', () => {
        render(<FlipCards items={ITEMS} />);
        const toggle = getDesktopToggle('Show details about Web Design');
        const backFace = document.getElementById(toggle.getAttribute('aria-controls'));

        expect(toggle).toHaveAttribute('aria-expanded', 'false');
        expect(backFace).toHaveTextContent('Pixel-perfect layouts');
        expect(backFace).toHaveAttribute('aria-hidden', 'true');

        userEvent.click(toggle);

        expect(toggle).toHaveAttribute('aria-expanded', 'true');
        expect(toggle).toHaveAccessibleName('Hide details about Web Design');
        expect(backFace).not.toHaveAttribute('aria-hidden');
        expect(screen.getAllByRole('region', { name: 'Hide details about Web Design' })[0]).toHaveTextContent('Pixel-perfect layouts');
    });

    test('flips with the keyboard: Tab reaches the desktop toggle first, Enter expands it', () => {
        render(<FlipCards items={ITEMS} />);
        const toggle = getDesktopToggle('Show details about Web Design');

        userEvent.tab();
        expect(toggle).toHaveFocus();
        userEvent.keyboard('{Enter}');

        expect(toggle).toHaveAttribute('aria-expanded', 'true');
    });

    test('keeps every id unique while both layouts are rendered and open', () => {
        const { container } = render(<FlipCards items={ITEMS} />);

        userEvent.click(getDesktopToggle('Show details about Web Design'));

        const ids = Array.from(container.querySelectorAll('[id]'), (element) => element.id);
        expect(new Set(ids).size).toBe(ids.length);
    });
});

describe('FlipCards surfaces', () => {
    // Owner decision: backdrop blur is reserved for the navbar.
    test('uses no backdrop blur on any face, panel or toggle', () => {
        const { container } = render(<FlipCards items={ITEMS} />);

        userEvent.click(getDesktopToggle('Show details about Web Design'));

        expect(container.querySelector('[class*="backdrop-blur"]')).toBeNull();
    });
});

describe('FlipCards layout', () => {
    // Side margins must match every other section: the grid fills the shared
    // section container, with no extra inset (p-4) or narrower cap (max-w-6xl).
    test('fills the section container without its own side inset or width cap', () => {
        render(<FlipCards items={ITEMS} />);

        const grid = screen.getByRole('list');
        expect(grid).toHaveClass('grid', 'w-full', 'gap-4');
        expect(grid).not.toHaveClass('max-w-6xl', 'p-4', 'mx-auto');
    });
});

describe('FlipCards images', () => {
    test('renders the image in each variant as a <picture> with a WebP source and the card title as alt', () => {
        const { container } = render(<FlipCards items={ITEMS_WITH_IMAGE} />);

        // Desktop flip card + mobile tap-card.
        const pictures = container.querySelectorAll('picture');
        expect(pictures).toHaveLength(2);
        pictures.forEach((picture) => {
            const source = picture.querySelector('source');
            expect(source).toHaveAttribute('type', 'image/webp');
            expect(source.getAttribute('srcset')).toContain('fm=webp');
            expect(picture.querySelector('img')).toHaveAttribute('alt', 'Web Design');
        });
        expect(screen.getAllByRole('img', { name: 'Web Design' })).toHaveLength(2);
    });

    test('lazy-loads both images so the CSS-hidden variant is never downloaded', () => {
        const { container } = render(<FlipCards items={ITEMS_WITH_IMAGE} />);

        container.querySelectorAll('picture > img').forEach((img) => {
            expect(img).toHaveAttribute('loading', 'lazy');
        });
    });

    test('crops the image to fill its card, centered', () => {
        const { container } = render(<FlipCards items={ITEMS_WITH_IMAGE} />);

        container.querySelectorAll('picture > img').forEach((img) => {
            expect(img).toHaveClass('absolute', 'inset-0', 'h-full', 'w-full', 'object-cover', 'object-center');
        });
    });

    test('keeps the title scrim above the image and below the title on both variants', () => {
        const { container } = render(<FlipCards items={ITEMS_WITH_IMAGE} />);

        const scrims = container.querySelectorAll('.bg-gradient-to-t');
        expect(scrims).toHaveLength(2);
        scrims.forEach((scrim) => {
            const picture = scrim.parentElement.querySelector('picture');
            const title = scrim.parentElement.querySelector('h3');
            expect(picture.compareDocumentPosition(scrim) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
            expect(scrim.compareDocumentPosition(title) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
        });
    });

    test('uses no CSS background image, inline or via bg-cover', () => {
        const { container } = render(<FlipCards items={ITEMS_WITH_IMAGE} />);

        expect(container.querySelector('[style*="background-image"]')).toBeNull();
        expect(container.querySelector('.bg-cover')).toBeNull();
    });

    test('falls back to the solid accent background, with no picture or scrim, when the item has no image', () => {
        const { container } = render(<FlipCards items={ITEMS} />);

        expect(container.querySelector('picture')).toBeNull();
        expect(container.querySelector('.bg-gradient-to-t')).toBeNull();
        expect(container.querySelectorAll('.bg-secondary-dark')).toHaveLength(2);
        expect(urlFor).not.toHaveBeenCalled();
    });

    test('keeps the mobile card image a 3:2 landscape, 2.5:3 from sm', () => {
        const { container } = render(<FlipCards items={ITEMS_WITH_IMAGE} />);

        const mobileFace = container.querySelector('[class~="lg:hidden"] picture').parentElement;
        expect(mobileFace).toHaveClass('relative', 'aspect-3/2', 'sm:aspect-2.5/3', 'overflow-hidden');
        expect(mobileFace).not.toHaveClass('min-h-[200px]');
    });

    test('lets the mobile card fill its grid column instead of capping and centering its width', () => {
        const { container } = render(<FlipCards items={ITEMS_WITH_IMAGE} />);

        const mobileCard = container.querySelector('[class~="lg:hidden"] picture').parentElement.parentElement;
        expect(mobileCard).not.toHaveClass('max-sm:mx-auto', 'max-sm:max-w-80');
    });

    test('sizes the desktop flip frame by aspect ratio (2.5:2 landscape from lg, 2:2.5 portrait from xl) instead of a fixed height', () => {
        const { container } = render(<FlipCards items={ITEMS_WITH_IMAGE} />);

        const frame = container.querySelector('[class~="group/card"]');
        expect(frame).toHaveClass('aspect-2.5/2', 'xl:aspect-2/2.5');
        expect(frame).not.toHaveClass('aspect-[2/3]', 'h-80', 'xxxl:h-[420px]');
    });

    // Between lg and xl the face is 2.5:2 landscape, so object-cover crops the
    // portrait art top and bottom; biasing the focal point up keeps the top art
    // (e.g. the rocket) in frame. Every other range stays centered.
    test('shifts only the desktop image focal point up between lg and xl, back to center from xl', () => {
        const { container } = render(<FlipCards items={ITEMS_WITH_IMAGE} />);

        const [desktopImg, mobileImg] = container.querySelectorAll('picture > img');
        expect(desktopImg).toHaveClass('object-center', 'lg:object-[center_40%]', 'xl:object-center');
        expect(mobileImg).toHaveClass('object-center');
        expect(mobileImg).not.toHaveClass('lg:object-[center_40%]', 'xl:object-center');
    });
});

describe('FlipCards image sizing', () => {
    // Art is 1600x2400; widths cover ~2x of the rendered card widths (desktop
    // ~276-400px, mobile 320px single column / <=~455px two columns).
    test('requests 340-960px WebP widths, never above the 1600px source', () => {
        const { container } = render(<FlipCards items={ITEMS_WITH_IMAGE} />);

        container.querySelectorAll('picture > source').forEach((source) => {
            const widths = source.getAttribute('srcset').split(',').map((entry) => entry.trim().split(' ')[1]);
            expect(widths).toEqual(['340w', '520w', '680w', '840w', '960w']);
        });
    });

    test('states the real rendered card widths in sizes for each variant', () => {
        const { container } = render(<FlipCards items={ITEMS_WITH_IMAGE} />);

        const [desktopImg, mobileImg] = container.querySelectorAll('picture > img');
        expect(desktopImg).toHaveAttribute('sizes', '(min-width: 2000px) 400px, 340px');
        expect(mobileImg).toHaveAttribute('sizes', '(min-width: 576px) 50vw, 320px');
    });
});

describe('FlipCards mobile title panel', () => {
    test('puts the white title on a 50% black panel so it reads on light art', () => {
        const { container } = render(<FlipCards items={ITEMS_WITH_IMAGE} />);

        const mobileTitle = container.querySelector('[class~="lg:hidden"] h3');
        expect(mobileTitle).toHaveClass('rounded-lg', 'p-2', 'bg-black/50', 'text-white');
        expect(mobileTitle).not.toHaveClass('bg-black/40');
    });

    test('gives the + toggle the same 50% black treatment with a light border', () => {
        const { container } = render(<FlipCards items={ITEMS_WITH_IMAGE} />);

        const toggle = container.querySelector('[class~="lg:hidden"] button');
        expect(toggle).toHaveClass('bg-black/50', 'border-white/40');
        expect(toggle).not.toHaveClass('bg-black/40', 'bg-white/20');
    });
});

describe('FlipCards desktop title chip', () => {
    test('uses a 50% black chip that keeps a rounded padded box on every wrapped line', () => {
        const { container } = render(<FlipCards items={ITEMS_WITH_IMAGE} />);

        const chip = container.querySelector('[class~="group/card"] h3 > span');
        expect(chip).toHaveClass('rounded-lg', 'p-2', 'bg-black/50', 'box-decoration-clone');
        expect(chip).not.toHaveClass('bg-black/40');
    });
});
