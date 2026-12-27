import React from 'react';
import '@testing-library/jest-dom';
import { render, screen, fireEvent, waitForElementToBeRemoved } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

// Per-test stand-in for a loaded locale: keys listed here return their
// "translated" value instead of the English default (reset after each test).
let mockTranslations = {};

vi.mock('react-i18next', () => ({
    useTranslation: () => ({
        // Returns the defaultValue (2nd arg) with {{placeholders}}
        // interpolated, or the key when no default is given - the same
        // fallback real i18next uses for a key missing from the locale files.
        t: (key, defaultValue, options) => {
            if (key in mockTranslations) return mockTranslations[key];
            if (typeof defaultValue !== 'string') return key;
            return defaultValue.replace(/{{\s*(\w+)\s*}}/g, (_, name) => (options && options[name]) ?? '');
        },
        i18n: { language: 'en', resolvedLanguage: 'en', changeLanguage: vi.fn() },
    }),
}));

const mockWorks = [
    { _id: '1', title: 'Work One', description: 'Desc one', tags: ['React JS'], image: 'img1', projectLink: '#', codeLink: '#' },
    { _id: '2', title: 'Work Two', description: 'Desc two', tags: ['JavaScript'], image: 'img2', projectLink: '#', codeLink: '#' },
];

vi.mock('../../Api/sanity', () => ({
    client: { fetch: vi.fn() },
    urlFor: vi.fn(() => ({ url: () => 'mock-url' })),
}));

// Chainable stand-in for the @sanity/image-url builder urlFor() returns: the
// requested width (if any) ends up as a `w` query param and a forced format
// (if any) as an `fm` param on the final URL.
const fakeImageBuilder = (width, format) => ({
    width: (w) => fakeImageBuilder(w, format),
    format: (f) => fakeImageBuilder(width, f),
    url: () => {
        const params = [width && `w=${width}`, format && `fm=${format}`].filter(Boolean).join('&');
        return params ? `mock-url?${params}` : 'mock-url';
    },
});

// eslint-disable-next-line import/first
import { client, urlFor } from '../../Api/sanity';
// eslint-disable-next-line import/first
import Work from './Work';

const CHIP_LABELS = ['React JS', 'Node.js', 'E-commerce', 'JavaScript', 'All'];

async function renderWorkAndWaitForData() {
    render(<Work />);
    // Wait for the mocked Sanity fetch to resolve so the effect settles inside
    // an act()-wrapped update before any keyboard interaction assertions run.
    await screen.findByText('Work One');
}

beforeEach(() => {
    client.fetch.mockResolvedValue(mockWorks);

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

describe('Work data query', () => {
    test('requests the works ordered by creation date, oldest first', async () => {
        await renderWorkAndWaitForData();

        expect(client.fetch).toHaveBeenCalledWith('*[_type == "works"] | order(_createdAt asc)');
    });
});

describe('Work filter chips - group wrapper', () => {
    test('the filter row is exposed as a labelled group', async () => {
        await renderWorkAndWaitForData();

        const group = screen.getByRole('group', { name: 'Filter works by category' });
        expect(group).toBeInTheDocument();
        expect(group.getAttribute('aria-label')).toBeTruthy();
    });
});

describe('Work filter chips - roles and keyboard reachability', () => {
    test('each chip exposes role="button" and tabIndex="0"', async () => {
        await renderWorkAndWaitForData();

        const chips = CHIP_LABELS.map((label) => screen.getByRole('button', { name: label }));
        expect(chips).toHaveLength(5);
        chips.forEach((chip) => {
            expect(chip).toHaveAttribute('tabIndex', '0');
        });
    });

    test('the "All" chip is pressed by default and the others are not', async () => {
        await renderWorkAndWaitForData();

        expect(screen.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true');
        expect(screen.getByRole('button', { name: 'JavaScript' })).toHaveAttribute('aria-pressed', 'false');
        expect(screen.getByRole('button', { name: 'E-commerce' })).toHaveAttribute('aria-pressed', 'false');
        expect(screen.getByRole('button', { name: 'React JS' })).toHaveAttribute('aria-pressed', 'false');
        expect(screen.getByRole('button', { name: 'Node.js' })).toHaveAttribute('aria-pressed', 'false');
    });

    test('Tab reaches every chip in DOM order', async () => {
        await renderWorkAndWaitForData();

        const chips = CHIP_LABELS.map((label) => screen.getByRole('button', { name: label }));

        chips.forEach((chip) => {
            userEvent.tab();
            expect(chip).toHaveFocus();
        });
    });
});

describe('Work filter chips - Enter/Space activation', () => {
    test('pressing Enter on a focused chip activates that filter and deactivates the others', async () => {
        await renderWorkAndWaitForData();

        const reactChip = screen.getByRole('button', { name: 'React JS' });
        reactChip.focus();
        expect(reactChip).toHaveFocus();

        fireEvent.keyDown(reactChip, { key: 'Enter', code: 'Enter' });

        expect(reactChip).toHaveAttribute('aria-pressed', 'true');
        expect(screen.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'false');
        expect(screen.getByRole('button', { name: 'JavaScript' })).toHaveAttribute('aria-pressed', 'false');
        expect(screen.getByRole('button', { name: 'E-commerce' })).toHaveAttribute('aria-pressed', 'false');
        expect(screen.getByRole('button', { name: 'Node.js' })).toHaveAttribute('aria-pressed', 'false');
    });

    test('pressing Space on a focused chip activates that filter and calls preventDefault', async () => {
        await renderWorkAndWaitForData();

        const ecommerceChip = screen.getByRole('button', { name: 'E-commerce' });
        ecommerceChip.focus();
        expect(ecommerceChip).toHaveFocus();

        const notCancelled = fireEvent.keyDown(ecommerceChip, { key: ' ', code: 'Space' });

        // dispatchEvent (surfaced via fireEvent's return value) is false when
        // preventDefault() was called on a cancelable event - proves the
        // Space-key handler calls event.preventDefault() as required.
        expect(notCancelled).toBe(false);
        expect(ecommerceChip).toHaveAttribute('aria-pressed', 'true');
        expect(screen.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'false');
    });

    test('clicking a chip still activates that filter (mouse path unaffected)', async () => {
        await renderWorkAndWaitForData();

        userEvent.click(screen.getByRole('button', { name: 'Node.js' }));

        expect(screen.getByRole('button', { name: 'Node.js' })).toHaveAttribute('aria-pressed', 'true');
        expect(screen.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'false');
    });
});

describe('Work filter - result count announcement', () => {
    const getLiveRegion = () => screen.getByRole('status');

    test('has an empty polite live region on first render (nothing is announced)', async () => {
        await renderWorkAndWaitForData();

        const region = getLiveRegion();
        expect(region).toHaveAttribute('aria-live', 'polite');
        expect(region).toBeEmptyDOMElement();
    });

    test('announces how many projects match once the active filter changes', async () => {
        await renderWorkAndWaitForData();

        userEvent.click(screen.getByRole('button', { name: 'Node.js' }));
        expect(getLiveRegion()).toHaveTextContent('Showing 0 projects');

        userEvent.click(screen.getByRole('button', { name: 'All' }));
        expect(getLiveRegion()).toHaveTextContent('Showing 2 projects');
    });

    test('uses the translated a11y.works_shown message', async () => {
        // The mock returns a translation verbatim (no interpolation); real
        // plural/interpolation behavior is covered in i18nextInit.test.js.
        mockTranslations = { 'a11y.works_shown': 'Показано проєкти' };
        await renderWorkAndWaitForData();

        userEvent.click(screen.getByRole('button', { name: 'JavaScript' }));

        expect(getLiveRegion()).toHaveTextContent('Показано проєкти');
    });
});

// Round 4c: the old setTimeout(500) crossfade is gone, replaced by
// AnimatePresence-driven enter/exit keyed on the Sanity `_id` (the F6
// prerequisite fix - array-index keys previously broke reconciliation).
// These tests exercise the actually-rendered content after filtering
// (not just the aria-pressed bookkeeping covered above) and guard against
// a regression back to index keys.
describe('Work filter - AnimatePresence content transitions', () => {
    test('filtering by a category replaces the rendered grid with only matching items', async () => {
        await renderWorkAndWaitForData();

        expect(screen.getByText('Work Two')).toBeInTheDocument();

        userEvent.click(screen.getByRole('button', { name: 'React JS' }));

        // findBy retries until AnimatePresence's exit animation for
        // non-matching items resolves and they actually unmount - a fixed
        // setTimeout wait would either race this or over-wait it.
        expect(await screen.findByText('Work One')).toBeInTheDocument();
        await waitForElementToBeRemoved(() => screen.queryByText('Work Two'));
    });

    test('switching back to "All" restores every work item', async () => {
        await renderWorkAndWaitForData();

        userEvent.click(screen.getByRole('button', { name: 'JavaScript' }));
        await waitForElementToBeRemoved(() => screen.queryByText('Work One'));

        userEvent.click(screen.getByRole('button', { name: 'All' }));

        expect(await screen.findByText('Work One')).toBeInTheDocument();
        expect(screen.getByText('Work Two')).toBeInTheDocument();
    });

    test('no React "key" prop warnings fire while rendering and filtering the work grid', async () => {
        // Regression guard for the F6 fix: array-index keys don't normally
        // trigger a console warning by themselves, but a *missing* or
        // *duplicate* key does - this catches an accidental revert or a bad
        // Sanity `_id` collision.
        const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

        await renderWorkAndWaitForData();
        userEvent.click(screen.getByRole('button', { name: 'React JS' }));
        await screen.findByText('Work One');
        userEvent.click(screen.getByRole('button', { name: 'All' }));
        await screen.findByText('Work Two');

        const keyWarnings = consoleErrorSpy.mock.calls.filter(([message]) =>
            typeof message === 'string' && message.includes('key')
        );
        expect(keyWarnings).toHaveLength(0);

        consoleErrorSpy.mockRestore();
    });
});

describe('Work cards - accessible names and image alt text', () => {
    test('each card\'s live-demo and source-code links are named after the project', async () => {
        await renderWorkAndWaitForData();

        mockWorks.forEach(({ title }) => {
            const liveLink = screen.getByRole('link', { name: new RegExp(`${title}.*live demo`, 'i') });
            const codeLink = screen.getByRole('link', { name: new RegExp(`${title}.*source code`, 'i') });
            expect(liveLink).toHaveAccessibleName(expect.stringMatching(/new tab/i));
            expect(codeLink).toHaveAccessibleName(expect.stringMatching(/new tab/i));
        });
    });

    test('a work without a projectLink renders no live-demo link and no hover dimming, while one with it does', async () => {
        client.fetch.mockResolvedValue([mockWorks[0], { ...mockWorks[1], projectLink: undefined }]);
        await renderWorkAndWaitForData();

        const liveLink = screen.getByRole('link', { name: /live demo/i });
        expect(liveLink).toHaveAccessibleName(expect.stringMatching(/Work One/));
        expect(liveLink.parentElement).toHaveClass('hover:opacity-100');
        const codeLink = screen.getByRole('link', { name: /Work Two.*source code/i });
        expect(codeLink.parentElement).not.toHaveClass('hover:opacity-100');
    });

    test('the icons inside the card links are hidden from assistive tech', async () => {
        await renderWorkAndWaitForData();

        screen.getAllByRole('link').forEach((link) => {
            link.querySelectorAll('svg').forEach((icon) => {
                expect(icon).toHaveAttribute('aria-hidden', 'true');
            });
        });
    });

    test('every rendered project image is described by its project title', async () => {
        await renderWorkAndWaitForData();

        expect(screen.getAllByRole('img')).toHaveLength(mockWorks.length);
        mockWorks.forEach(({ title }) => {
            expect(screen.getByRole('img', { name: title })).toBeInTheDocument();
        });
    });
});

const PREVIEW_SIZES =
    '(min-width: 125rem) 375px, (min-width: 87.5rem) 402px, (min-width: 75rem) 382px, (min-width: 62rem) 536px, (min-width: 48rem) 613px, (min-width: 36rem) 419px, calc(100vw - 64px)';

// The preview <img>s are the only exposed images; a <picture>/<source> has no
// ARIA role, so they are reached from the <img> they wrap.
const getPreviews = () => screen.getAllByRole('img').map((image) => ({
    image,
    picture: image.parentElement,
    source: image.previousElementSibling,
}));

describe('Work cards - preview image loading', () => {
    test('each preview is a <picture> with the webp <source> first and the <img> fallback last', async () => {
        await renderWorkAndWaitForData();

        const previews = getPreviews();
        expect(previews).toHaveLength(mockWorks.length);
        previews.forEach(({ picture, source, image }) => {
            expect(picture.tagName).toBe('PICTURE');
            expect(picture.children).toHaveLength(2);
            expect(picture.firstElementChild).toBe(source);
            expect(source.tagName).toBe('SOURCE');
            expect(source).toHaveAttribute('type', 'image/webp');
            expect(picture.lastElementChild).toBe(image);
        });
    });

    test('the webp source is offered at 400/800/1200px wide with the same sizes as the fallback', async () => {
        await renderWorkAndWaitForData();

        const previews = getPreviews();
        expect(previews).toHaveLength(mockWorks.length);
        previews.forEach(({ source }) => {
            expect(source).toHaveAttribute(
                'srcset',
                'mock-url?w=400&fm=webp 400w, mock-url?w=800&fm=webp 800w, mock-url?w=1200&fm=webp 1200w'
            );
            expect(source).toHaveAttribute('sizes', PREVIEW_SIZES);
        });
    });

    test('each fallback <img> is lazy-loaded, decoded async and offered at 400/800/1200px wide', async () => {
        await renderWorkAndWaitForData();

        const previews = getPreviews();
        expect(previews).toHaveLength(mockWorks.length);
        previews.forEach(({ image }) => {
            expect(image).toHaveAttribute('loading', 'lazy');
            expect(image).toHaveAttribute('decoding', 'async');
            expect(image).toHaveAttribute('src', 'mock-url?w=800');
            expect(image).toHaveAttribute('srcset', 'mock-url?w=400 400w, mock-url?w=800 800w, mock-url?w=1200 1200w');
            expect(image.getAttribute('sizes')).toMatch(/\(min-width: [\d.]+rem\) \d+px/);
        });
    });

    test('the <img> keeps the cover / hover-zoom classes and the <picture> wrapper generates no box', async () => {
        await renderWorkAndWaitForData();

        const previews = getPreviews();
        expect(previews).toHaveLength(mockWorks.length);
        previews.forEach(({ image, picture }) => {
            expect(image).toHaveClass(
                'w-full', 'h-full', 'rounded-md', 'object-cover', 'group-hover:scale-105'
            );
            expect(picture).toHaveClass('contents');
        });
    });

    // Widest drawn preview per grid step (1/2/4 columns inside the 1440px
    // .app__container, split at the sizes ladder's breakpoints): the larger of
    // the image box width and the 4:3 image's width at the ratio-driven box
    // height (measured values in Work.jsx).
    test('sizes describe the widest preview drawn at each grid breakpoint', async () => {
        await renderWorkAndWaitForData();

        const previews = getPreviews();
        expect(previews).toHaveLength(mockWorks.length);
        previews.forEach(({ image }) => {
            expect(image).toHaveAttribute('sizes', PREVIEW_SIZES);
        });
    });

    test('a work without an image renders no preview', async () => {
        client.fetch.mockResolvedValue([{ ...mockWorks[0], image: undefined }]);
        await renderWorkAndWaitForData();

        expect(screen.queryByRole('img')).not.toBeInTheDocument();
    });
});

// Work cards are 12.5% taller than the About (FlipCards) cards at the same
// width: width/height = the About ratio / 1.125. About is 3:2 below sm,
// 2.5:3 from sm, 2.5:2 from lg and 2:2.5 from xl -> 4:3, 20:27, 10:9, 32:45.
const WORK_CARD_RATIO_CLASSES = [
    'flex', 'flex-col', 'aspect-[4/3]', 'sm:aspect-[20/27]', 'lg:aspect-[10/9]', 'xl:aspect-[32/45]',
];
const WORK_PREVIEW_MIN_HEIGHT_CLASSES = ['flex-1', 'min-h-40'];

// Same grid as the About section (FlipCards): 1 column, 2 from sm (576px),
// 4 from xl (1200px), 16px gap, full width of the section. `items-stretch` is
// explicit because a grid item with an `aspect-ratio` is NOT stretched by the
// default `normal` alignment - without it a card with long text grows alone
// and its row neighbours stay shorter.
const WORK_GRID_CLASSES = ['grid', 'w-full', 'grid-cols-1', 'items-stretch', 'gap-4', 'sm:grid-cols-2', 'xl:grid-cols-4'];

describe('Work cards - grid layout (replicates the About grid)', () => {
    test('the cards sit directly in a CSS grid with the About grid classes', async () => {
        await renderWorkAndWaitForData();

        const grid = screen.getByTestId('work-grid');
        expect(grid).toHaveClass(...WORK_GRID_CLASSES);
        const cards = screen.getAllByRole('heading', { level: 3 }).map((heading) => heading.closest('.group'));
        expect(cards).toHaveLength(mockWorks.length);
        cards.forEach((card) => expect(card.parentElement).toBe(grid));
    });

    test('no masonry column layout or lg 3-column step is left', async () => {
        await renderWorkAndWaitForData();

        const grid = screen.getByTestId('work-grid');
        expect(grid.className).not.toMatch(/columns-|lg:grid-cols|xxl:grid-cols/);
    });

    test('cards fill their grid cell, so a row stretches to equal heights', async () => {
        await renderWorkAndWaitForData();

        const grid = screen.getByTestId('work-grid');
        expect(grid.className).not.toMatch(/items-(start|center|end)/);
        Array.from(grid.children).forEach((card) => {
            expect(card).toHaveClass('w-full');
            expect(card.className).not.toMatch(/self-(start|center|end)/);
        });
    });

    test('filtering keeps the remaining cards inside the grid', async () => {
        await renderWorkAndWaitForData();

        userEvent.click(screen.getByRole('button', { name: 'React JS' }));
        await waitForElementToBeRemoved(() => screen.queryByText('Work Two'));

        const grid = screen.getByTestId('work-grid');
        expect(screen.getByText('Work One').closest('.group').parentElement).toBe(grid);
    });
});

describe('Work cards - aspect ratio', () => {
    test('each card follows the About ratio / 1.125 at every breakpoint', async () => {
        await renderWorkAndWaitForData();

        const cards = screen.getAllByRole('heading', { level: 3 }).map((heading) => heading.closest('.group'));
        expect(cards).toHaveLength(mockWorks.length);
        cards.forEach((card) => {
            expect(card).toHaveClass(...WORK_CARD_RATIO_CLASSES);
            // overflow-hidden would zero the automatic minimum height and clip long text.
            expect(card).toHaveClass('overflow-clip');
            expect(card).not.toHaveClass('overflow-hidden');
        });
    });

    test('the preview box flexes to fill the card but keeps a minimum height, so long text grows the card instead of squashing the image', async () => {
        await renderWorkAndWaitForData();

        const card = screen.getAllByRole('heading', { level: 3 })[0].closest('.group');
        const preview = card.querySelector('.flex-1');
        expect(preview).toHaveClass(...WORK_PREVIEW_MIN_HEIGHT_CLASSES);
        expect(preview.querySelector('.h-\\[230px\\]')).toBeNull();
    });
});

// The grid used to be empty until Sanity answered, then grow by a full row of
// cards, pushing every section below it down.
describe('Work loading placeholders (layout-shift guard)', () => {
    const neverResolves = () => new Promise(() => {});

    test('announces the loading state to assistive tech via a status element, which goes away once loaded', async () => {
        client.fetch.mockResolvedValue(mockWorks);

        render(<Work />);

        expect(screen.getByText('Loading projects')).toHaveAttribute('role', 'status');
        await waitForElementToBeRemoved(() => screen.queryByText('Loading projects'));
    });

    test('reserves one row of card-sized placeholders, hidden from assistive tech, while loading', () => {
        client.fetch.mockReturnValue(neverResolves());

        render(<Work />);

        const placeholders = screen.getByTestId('work-placeholders');
        expect(placeholders).toHaveAttribute('aria-hidden', 'true');
        // The same grid as the loaded cards (and the About section's).
        expect(placeholders).toHaveClass(...WORK_GRID_CLASSES);
        const cards = Array.from(placeholders.children);
        expect(cards).toHaveLength(4);
        // Exactly one row: a placeholder only shows once its column exists
        // (1 column below sm, 2 from sm, 4 from xl).
        expect(cards[0]).not.toHaveClass('hidden');
        expect(cards[1]).toHaveClass('hidden', 'sm:block');
        expect(cards[2]).toHaveClass('hidden', 'xl:block');
        expect(cards[3]).toHaveClass('hidden', 'xl:block');
        cards.forEach((card) => {
            expect(card).toHaveClass('rounded-xl');
            expect(card).not.toHaveClass('xxxl:rounded-2xl');
            // Same shape as a real card: the card ratio, a flexible preview
            // box and its measured body height.
            expect(card).toHaveClass(...WORK_CARD_RATIO_CLASSES);
            expect(card.querySelector('.flex-1')).toHaveClass(...WORK_PREVIEW_MIN_HEIGHT_CLASSES);
            expect(card.querySelector('.h-\\[139px\\]')).toHaveClass('max-sm:h-[134px]', 'xxxl:h-[160px]');
        });
    });

    test('replaces the placeholders with the project cards once the data arrives', async () => {
        await renderWorkAndWaitForData();

        expect(screen.queryByTestId('work-placeholders')).not.toBeInTheDocument();
    });

    test('shows no placeholders when the data fails to load', async () => {
        client.fetch.mockRejectedValue(new Error('network'));

        render(<Work />);

        await screen.findByRole('alert');
        expect(screen.queryByTestId('work-placeholders')).not.toBeInTheDocument();
    });
});

describe('Work - translated UI strings', () => {
    const UK_FILTER_LABELS = {
        'work.filter_all': 'Усі',
        'work.filter_ecommerce': 'Електронна комерція',
    };

    test('"All" and "E-commerce" chips show their translated labels while the tech-name chips stay as-is', async () => {
        mockTranslations = UK_FILTER_LABELS;
        await renderWorkAndWaitForData();

        expect(screen.getByRole('button', { name: 'Усі' })).toHaveAttribute('aria-pressed', 'true');
        expect(screen.getByRole('button', { name: 'Електронна комерція' })).toHaveAttribute('aria-pressed', 'false');
        ['React JS', 'Node.js', 'JavaScript'].forEach((label) => {
            expect(screen.getByRole('button', { name: label })).toBeInTheDocument();
        });
        expect(screen.queryByRole('button', { name: 'All' })).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'E-commerce' })).not.toBeInTheDocument();
    });

    test('translated chips still filter by the untranslated Sanity tag values', async () => {
        mockTranslations = UK_FILTER_LABELS;
        client.fetch.mockResolvedValue([
            ...mockWorks,
            { _id: '3', title: 'Work Three', description: 'Desc three', tags: ['E-commerce'], image: 'img3', projectLink: '#', codeLink: '#' },
        ]);
        await renderWorkAndWaitForData();

        userEvent.click(screen.getByRole('button', { name: 'Електронна комерція' }));

        expect(screen.getByRole('button', { name: 'Електронна комерція' })).toHaveAttribute('aria-pressed', 'true');
        expect(screen.getByRole('button', { name: 'Усі' })).toHaveAttribute('aria-pressed', 'false');
        expect(await screen.findByText('Work Three')).toBeInTheDocument();
        await waitForElementToBeRemoved(() => screen.queryByText('Work One'));
        expect(screen.queryByText('Work Two')).not.toBeInTheDocument();

        userEvent.click(screen.getByRole('button', { name: 'Усі' }));

        expect(await screen.findByText('Work One')).toBeInTheDocument();
        expect(screen.getByText('Work Two')).toBeInTheDocument();
        expect(screen.getByText('Work Three')).toBeInTheDocument();
    });

    test('the load-error message is translated and announced as an alert', async () => {
        mockTranslations = { 'work.load_error': 'Не вдалося завантажити проєкти. Спробуйте пізніше.' };
        client.fetch.mockRejectedValue(new Error('network'));
        render(<Work />);

        const alert = await screen.findByRole('alert');
        expect(alert).toHaveTextContent('Не вдалося завантажити проєкти. Спробуйте пізніше.');
    });

    test('the English load-error message is unchanged', async () => {
        client.fetch.mockRejectedValue(new Error('network'));
        render(<Work />);

        expect(await screen.findByRole('alert')).toHaveTextContent(
            'Something went wrong loading these projects. Please try again later.'
        );
    });
});

// `.bold-text` is a deliberately unlayered rule in index.css, so its
// `color: black` beat the `group-hover:text-secondary-dark` utility on the
// same element and the title's hover color never showed.
describe('Work cards - title hover color', () => {
    test('the project title uses utilities instead of .bold-text so the hover color can apply', async () => {
        await renderWorkAndWaitForData();

        const title = screen.getByRole('heading', { level: 3, name: 'Work One' });
        expect(title).not.toHaveClass('bold-text');
        expect(title).toHaveClass(
            'text-lg', 'font-bold', 'text-black', 'text-left', 'xxxl:text-xl', 'max-sm:text-base',
            'group-hover:text-secondary-dark',
        );
    });
});

describe('Work cards - heading outline', () => {
    test('project titles are <h3>s directly under the section <h2>, with no skipped level', async () => {
        await renderWorkAndWaitForData();

        expect(screen.getByRole('heading', { level: 2 })).toBeInTheDocument();
        mockWorks.forEach(({ title }) => {
            expect(screen.getByRole('heading', { level: 3, name: title })).toBeInTheDocument();
        });
        expect(screen.queryAllByRole('heading', { level: 4 })).toHaveLength(0);
    });

    test('the section heading has id "work-heading" and names the work section landmark', async () => {
        await renderWorkAndWaitForData();

        expect(screen.getByRole('heading', { level: 2 })).toHaveAttribute('id', 'work-heading');
        expect(screen.getByRole('region', { name: 'my works' })).toHaveAttribute('id', 'work');
    });
});

// jsdom can't evaluate media queries or :hover, so these check the utilities
// that drive the responsive behaviour.
describe('Work cards - Live/Code links on touch-size screens', () => {
    test('below lg the link overlay is always shown, as a transparent layer that leaves the image visible', async () => {
        await renderWorkAndWaitForData();

        const liveLink = screen.getByRole('link', { name: /Work One.*live demo/i });
        const overlay = liveLink.parentElement;
        expect(overlay).toHaveClass('max-lg:opacity-100', 'max-lg:bg-transparent');
        expect(overlay).toContainElement(screen.getByRole('link', { name: /Work One.*source code/i }));
    });

    test('the link buttons are centred on the thumbnail at every width (no bottom-right positioning below lg)', async () => {
        await renderWorkAndWaitForData();

        const liveLink = screen.getByRole('link', { name: /Work One.*live demo/i });
        const overlay = liveLink.parentElement;
        // app__flex is the centred flex container (justify/align center).
        expect(overlay).toHaveClass('app__flex', 'absolute', 'inset-0');
        expect(overlay.className).not.toMatch(/(^|\s)(max-\w+:|sm:|md:|lg:)?(items|justify)-(start|end)/);
        expect(liveLink.className).not.toMatch(/\bm[trbl]-/);
    });

    test('from lg up the overlay stays hidden until hover or keyboard focus', async () => {
        await renderWorkAndWaitForData();

        const overlay = screen.getByRole('link', { name: /Work One.*live demo/i }).parentElement;
        expect(overlay).toHaveClass('opacity-0', 'bg-black-500', 'hover:opacity-100', 'group-focus-within:opacity-100');
    });

    // Regression: framer-motion's whileHover used to leave an inline
    // `opacity: 0` behind after the pointer left, which beat both
    // max-lg:opacity-100 (links vanished on narrow screens after a mouse
    // hover) and group-focus-within:opacity-100 (keyboard focus no longer
    // revealed them after a hover).
    test('hovering and leaving the image leaves no inline opacity behind', async () => {
        // jsdom has no pointer events but does expose `ontouchstart`, which
        // makes framer-motion skip hover listeners entirely; hide it so the
        // page behaves like a mouse-only browser (mouseenter/mouseleave).
        const ontouchstart = Object.getOwnPropertyDescriptor(window, 'ontouchstart');
        Object.defineProperty(window, 'ontouchstart', { value: undefined, configurable: true, writable: true });
        try {
            await renderWorkAndWaitForData();

            const overlay = screen.getByRole('link', { name: /Work One.*live demo/i }).parentElement;
            userEvent.hover(overlay);
            await new Promise((resolve) => setTimeout(resolve, 400));
            userEvent.unhover(overlay);
            await new Promise((resolve) => setTimeout(resolve, 400));

            expect(overlay.style.opacity).toBe('');
        } finally {
            if (ontouchstart) Object.defineProperty(window, 'ontouchstart', ontouchstart);
            else delete window.ontouchstart;
        }
    });
});

describe('Work cards - hover lift transition', () => {
    test('the card transitions only the translate it changes on hover, not every property', async () => {
        await renderWorkAndWaitForData();

        const card = screen.getByRole('heading', { level: 3, name: 'Work One' }).closest('.group');
        expect(card).toHaveClass('hover:translate-y-lift-md', 'transition-[translate]');
        expect(card).not.toHaveClass('transition-all');
    });
});
