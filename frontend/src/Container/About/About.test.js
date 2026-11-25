import React from 'react';
import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';

// Records every t() call as [key, defaultValue] and echoes the key, so a
// rendered key proves the text went through t() (plain array, not vi.fn,
// because the Vitest config's `mockReset: true` wipes vi.fn history).
const { tCalls } = vi.hoisted(() => ({ tCalls: [] }));

vi.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: (key, defaultValue) => {
            tCalls.push([key, defaultValue]);
            return key;
        },
        i18n: { language: 'en', resolvedLanguage: 'en', changeLanguage: vi.fn() },
    }),
}));

vi.mock('../../Api/sanity', () => ({
    client: { fetch: vi.fn() },
    urlFor: vi.fn(),
}));

// Decorative background bubbles (rendered by withAppWrap) are unrelated to
// the section's reveal and drive several extra framer-motion hooks.
vi.mock('../../Components/Circles', () => ({
    Circles: () => null,
}));

// FlipCards' own flip mechanics are out of scope here; render just the titles
// (plus whether each card received its Sanity image, for the image-handoff test).
vi.mock('../../Components/FlipCards', () => ({
    FlipCards: ({ items }) => items.map((item) => <p key={item.id} data-image={item.image ? JSON.stringify(item.image) : undefined} data-image-url={item.imageUrl}>{item.title}</p>),
}));

// Records the props each motion.div receives, so the tests can check the
// reveal configuration handed to framer-motion without running real
// IntersectionObserver / animation timing in jsdom.
const { motionDivProps } = vi.hoisted(() => ({ motionDivProps: [] }));

vi.mock('framer-motion', () => {
    const ReactLib = require('react');
    return {
        motion: {
            div: ({ children, initial, whileInView, viewport, transition, variants, ...rest }) => {
                motionDivProps.push({ initial, whileInView, viewport, variants, className: rest.className });
                return ReactLib.createElement('div', rest, children);
            },
        },
        useReducedMotion: vi.fn(),
    };
});

// eslint-disable-next-line import/first
import { useReducedMotion } from 'framer-motion';
// eslint-disable-next-line import/first
import { client, urlFor } from '../../Api/sanity';
// eslint-disable-next-line import/first
import About from './About';

// Share of the element's own area that must be on screen before framer-motion
// fires `whileInView` (its `amount` option; "some" - the default - means any
// part, "all" means the whole element).
const requiredVisibleShare = ({ amount = 'some' }) => {
    if (typeof amount === 'number') return amount;
    return amount === 'all' ? 1 : 0;
};

const renderAboutCardGrid = async () => {
    render(<About />);
    await screen.findByText('Frontend');
    // The last motion.div rendered with the loaded data is the card grid wrapper.
    return motionDivProps.filter(({ className }) => className.includes('app__after-title')).pop();
};

beforeEach(() => {
    motionDivProps.length = 0;
    tCalls.length = 0;
    useReducedMotion.mockReturnValue(false);
    client.fetch.mockResolvedValue([{ _id: 'a1', title: 'Frontend', description: 'Builds UIs' }]);
});

describe('About card grid reveal', () => {
    test('reveals the card grid as soon as any part of it is on screen, however tall it gets', async () => {
        const grid = await renderAboutCardGrid();

        expect(requiredVisibleShare(grid.viewport)).toBe(0);
        expect(grid.viewport.once).toBe(true);
    });

    test('keeps the same fade-and-rise animation', async () => {
        const grid = await renderAboutCardGrid();

        expect(grid.initial).toBe('hidden');
        expect(grid.whileInView).toBe('visible');
        expect(grid.variants.hidden).toEqual({ opacity: 0, y: 24 });
        expect(grid.variants.visible).toMatchObject({ opacity: 1, y: 0 });
    });

    test('starts fully visible when the user prefers reduced motion', async () => {
        useReducedMotion.mockReturnValue(true);

        const grid = await renderAboutCardGrid();

        expect(grid.variants.hidden).toEqual({ opacity: 1, y: 0 });
    });
});

describe('About card images', () => {
    test('hands each card the raw Sanity image object so the Picture component builds the sized URLs', async () => {
        const image = { asset: { _ref: 'image-abc-2400x1792-jpg' } };
        client.fetch.mockResolvedValue([{ _id: 'a1', title: 'Frontend', description: 'Builds UIs', image }]);

        render(<About />);
        const card = await screen.findByText('Frontend');

        expect(card).toHaveAttribute('data-image', JSON.stringify(image));
        expect(card).not.toHaveAttribute('data-image-url');
        expect(urlFor).not.toHaveBeenCalled();
    });

    test('passes no image for a card without one', async () => {
        render(<About />);
        const card = await screen.findByText('Frontend');

        expect(card).not.toHaveAttribute('data-image');
    });
});

// The section used to render only a "Loading" line until Sanity answered,
// then grow by a whole card grid, pushing everything below it down.
describe('About loading placeholders (layout-shift guard)', () => {
    const neverResolves = () => new Promise(() => {});

    test('reserves the card grid with card-sized placeholders hidden from assistive tech', () => {
        client.fetch.mockReturnValue(neverResolves());

        render(<About />);

        const placeholders = screen.getByTestId('about-placeholders');
        expect(placeholders).toHaveAttribute('aria-hidden', 'true');
        // Same grid as FlipCards, so each box lands where a card will.
        expect(placeholders).toHaveClass('grid', 'w-full', 'gap-4', 'grid-cols-1', 'sm:grid-cols-2', 'xl:grid-cols-4');
        // No extra side inset / narrower cap: the grid fills the shared section container like every other section.
        expect(placeholders).not.toHaveClass('max-w-6xl', 'p-4', 'mx-auto');
        // Column counts must match FlipCards' (1 / 2 / 4 from xl) or the page shifts between lg and xl.
        expect(placeholders).not.toHaveClass('lg:grid-cols-4');
        expect(placeholders.children).toHaveLength(4);
        Array.from(placeholders.children).forEach((card) => {
            // 2:2.5 portrait boxes (capped to 20rem and centered in a single column below sm).
            expect(card).toHaveClass('aspect-[2/2.5]', 'max-sm:mx-auto', 'max-sm:max-w-80', 'rounded-xl');
        });
    });

    test('shows the section heading while loading, so the section keeps its name and height', () => {
        client.fetch.mockReturnValue(neverResolves());

        render(<About />);

        expect(screen.getByRole('heading', { level: 2 })).toHaveAttribute('id', 'about-heading');
    });

    test('replaces the placeholders with the cards once the data arrives', async () => {
        render(<About />);

        await screen.findByText('Frontend');

        expect(screen.queryByTestId('about-placeholders')).not.toBeInTheDocument();
    });

    test('shows no placeholders when the data fails to load', async () => {
        client.fetch.mockRejectedValue(new Error('network down'));

        render(<About />);

        await screen.findByRole('alert');
        expect(screen.queryByTestId('about-placeholders')).not.toBeInTheDocument();
    });
});

describe('About section copy translation', () => {
    test('announces a translated loading status while the data is fetched', async () => {
        render(<About />);

        expect(screen.getByRole('status')).toHaveTextContent('about_section.loading');
        expect(tCalls).toContainEqual(['about_section.loading', 'Loading']);
        await screen.findByText('Frontend');
    });

    test('keeps the loading status text available to screen readers only', async () => {
        render(<About />);

        expect(screen.getByRole('status')).toHaveClass('sr-only');
        await screen.findByText('Frontend');
        expect(screen.queryByRole('status')).not.toBeInTheDocument();
    });

    test('announces a translated error when the data fails to load', async () => {
        client.fetch.mockRejectedValue(new Error('network down'));

        render(<About />);

        expect(await screen.findByRole('alert')).toHaveTextContent('about_section.error');
        expect(tCalls).toContainEqual(['about_section.error', 'Something went wrong']);
    });

    test('routes every fragment of the section heading through t() and keeps its accent spans', async () => {
        render(<About />);
        await screen.findByText('Frontend');

        const heading = screen.getByRole('heading', { level: 2 });
        const [goodDesign, goodBusiness] = heading.querySelectorAll('span');
        expect(heading).toHaveTextContent('about_section.heading_intro');
        expect(heading).toHaveTextContent('about_section.heading_means');
        expect(goodDesign.textContent).toBe(' about_section.heading_good_design');
        expect(goodBusiness.textContent).toBe(' about_section.heading_good_business');
        expect(heading.querySelector('br')).toBeInTheDocument();
        expect(tCalls).toEqual(expect.arrayContaining([
            ['about_section.heading_intro', 'I build'],
            ['about_section.heading_good_design', 'Custom Websites'],
            ['about_section.heading_means', 'that'],
            ['about_section.heading_good_business', 'Grow Your Business'],
        ]));
    });

    test('fetches the about cards sorted by their Studio "order" field', async () => {
        render(<About />);
        await screen.findByText('Frontend');

        expect(client.fetch).toHaveBeenCalledWith('*[_type == "abouts"] | order(order asc, _createdAt asc)');
    });

    test('the section heading has id "about-heading" and names the about section', async () => {
        render(<About />);
        await screen.findByText('Frontend');

        expect(screen.getByRole('heading', { level: 2 })).toHaveAttribute('id', 'about-heading');
        expect(document.getElementById('about')).toHaveAttribute('aria-labelledby', 'about-heading');
    });
});
