import React from 'react';
import '@testing-library/jest-dom';
import { render, screen, within, act } from '@testing-library/react';
import enTranslation from '../../locales/en/translation.json';
import ukTranslation from '../../locales/uk/translation.json';
import { useReducedMotion, useInView } from 'framer-motion';
import { client } from '../../Api/sanity';
import Numbers from './Numbers';

// t() backed by the real locale files, so the tests read the same strings the
// site ships. Falls back to the i18next defaultValue, then the key, like i18next.
const { locales, state } = vi.hoisted(() => ({ locales: {}, state: { language: 'en' } }));

vi.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: (key, defaultValue) => {
            const value = key.split('.').reduce((node, part) => node?.[part], locales[state.language]);
            if (typeof value === 'string') return value;
            return typeof defaultValue === 'string' ? defaultValue : key;
        },
        i18n: { language: state.language, resolvedLanguage: state.language, changeLanguage: vi.fn() },
    }),
}));

vi.mock('../../Api/sanity', () => ({
    client: { fetch: vi.fn() },
    urlFor: vi.fn(),
}));

vi.mock('../../Components/Circles', () => ({
    Circles: () => null,
}));

// motion.div is a plain div; animate() is the real framer-motion one, so the
// count-up runs on the (faked) clock. useReducedMotion / useInView are
// controlled per test.
vi.mock('framer-motion', async () => {
    const ReactLib = require('react');
    const { animate } = await vi.importActual('framer-motion');
    return {
        motion: {
            div: ({ children, initial, whileInView, viewport, transition, variants, ...rest }) =>
                ReactLib.createElement('div', rest, children),
        },
        animate,
        useReducedMotion: vi.fn(),
        useInView: vi.fn(),
    };
});


// The documents seeded into Sanity (numbers-experience ... numbers-reviews),
// in the shape the query returns them.
const NUMBERS_QUERY = '*[_type == "numbers"] | order(order asc, _createdAt asc)';

const SANITY_DOCS = [
    {
        _id: 'numbers-experience',
        value: 8,
        suffix: '+',
        order: 1,
        label: 'Years of experience',
        labelUk: 'Років досвіду',
        description: 'Building for the web since 2017, from small business sites to complex custom builds.',
        descriptionUk: 'Створюю сайти з 2017 року — від невеликих бізнес-сайтів до складних індивідуальних проєктів.',
    },
    {
        _id: 'numbers-projects',
        value: 20,
        suffix: '+',
        order: 2,
        label: 'Delivered projects',
        labelUk: 'Завершених проєктів',
        description: 'E-commerce, SaaS, fintech and corporate projects for clients across Europe and beyond.',
        descriptionUk: 'E-commerce, SaaS, Fintech і корпоративна веброзробка для клієнтів з Європи та інших країн світу.',
    },
    {
        _id: 'numbers-freelancehunt',
        value: 100,
        suffix: '%',
        order: 3,
        label: 'Job Success on Freelancehunt',
        labelUk: 'Job Success на Freelancehunt',
        description: 'Maximum Job Success rating on my Freelancehunt profile.',
        descriptionUk: 'Максимальний показник Job Success на моєму профілі Freelancehunt.',
    },
    {
        _id: 'numbers-reviews',
        value: 40,
        suffix: '+',
        order: 4,
        label: 'Positive client reviews',
        labelUk: 'Позитивних відгуків клієнтів',
        description: "Positive feedback from clients on the projects I've delivered.",
        descriptionUk: 'Позитивні відгуки клієнтів про реалізовані мною проєкти.',
    },
];

const EXPECTED_STATS = [
    { value: '8+', label: SANITY_DOCS[0].label, description: SANITY_DOCS[0].description },
    { value: '20+', label: SANITY_DOCS[1].label, description: SANITY_DOCS[1].description },
    { value: '100%', label: SANITY_DOCS[2].label, description: SANITY_DOCS[2].description },
    { value: '40+', label: SANITY_DOCS[3].label, description: SANITY_DOCS[3].description },
];

beforeAll(() => {
    locales.en = enTranslation;
    locales.uk = ukTranslation;
});

// Mirrors the section's timing: 1.6s count plus the last card's 0.3s stagger.
const COUNT_UP_TOTAL_MS = 2000;
const TIMER_APIS = ['setTimeout', 'clearTimeout', 'Date', 'performance', 'requestAnimationFrame', 'cancelAnimationFrame'];

const getItems = () => within(screen.getByRole('list')).getAllByRole('listitem');
// Each card holds two number elements in DOM order: the animated one, then
// the screen-reader one (told apart by the aria-hidden / sr-only assertions).
const getNumberElements = (item) => within(item).getAllByText(/^\d+[+%]$/);
const getVisualValue = (item) => getNumberElements(item)[0];
const getScreenReaderValue = (item) => getNumberElements(item)[1];
// Renders the section and lets the (mocked) Sanity answer settle. Flushes
// microtasks instead of using findBy*, so it also works under fake timers.
const renderNumbers = async () => {
    const view = render(<Numbers />);
    await act(() => Promise.resolve());
    return view;
};
const neverResolves = () => new Promise(() => {});
const advance = (ms) => act(() => { vi.advanceTimersByTime(ms); });

beforeEach(() => {
    state.language = 'en';
    client.fetch.mockResolvedValue(SANITY_DOCS);
    useReducedMotion.mockReturnValue(true);
    useInView.mockReturnValue(false);
});

describe('Numbers section - structure', () => {
    test('is a region with id "numbers" named by its heading', async () => {
        await renderNumbers();

        const section = screen.getByRole('region', { name: 'The numbers behind my work' });
        expect(section).toHaveAttribute('id', 'numbers');
        expect(section.tagName).toBe('SECTION');
        const heading = screen.getByRole('heading', { level: 2 });
        expect(section).toHaveAttribute('aria-labelledby', heading.id);
    });

    test('highlights "my work" in the heading with the site accent span', async () => {
        await renderNumbers();

        const heading = screen.getByRole('heading', { level: 2 });
        expect(heading).toHaveTextContent('The numbers behind my work');
        // The site's accent is the bare <span> inside the `.head-text` h2 (`.head-text span` colors it).
        expect(heading).toHaveClass('head-text');
        const accent = within(heading).getByText('my work');
        expect(accent.tagName).toBe('SPAN');
    });

    test('shows the "In numbers" eyebrow', async () => {
        await renderNumbers();

        expect(screen.getByText('In numbers')).toBeInTheDocument();
    });

    test('the call to action reuses the "Let\'s talk" link to the contact section', async () => {
        await renderNumbers();

        const cta = screen.getByRole('link', { name: "Let's talk" });
        expect(cta).toHaveAttribute('href', '#footer');
    });
});

describe('Numbers section - stats', () => {
    test('lists the four stats as a list, in order', async () => {
        await renderNumbers();

        const list = screen.getByRole('list');
        const items = within(list).getAllByRole('listitem');
        expect(items).toHaveLength(EXPECTED_STATS.length);
    });

    test.each(EXPECTED_STATS.map((stat, index) => [stat.label, index, stat]))(
        'stat "%s" shows its value, label and description at position %i',
        async (_label, index, stat) => {
            await renderNumbers();

            const item = getItems()[index];
            expect(getScreenReaderValue(item)).toHaveTextContent(stat.value);
            expect(getVisualValue(item)).toHaveTextContent(stat.value);
            expect(within(item).getByText(stat.label)).toBeInTheDocument();
            expect(within(item).getByText(stat.description)).toBeInTheDocument();
        },
    );

    test('groups value, label and description in a readable order inside each item', async () => {
        await renderNumbers();

        const item = getItems()[0];
        const { value, label, description } = EXPECTED_STATS[0];
        // Visual (aria-hidden) value, then the screen-reader value, label, description.
        expect(item.textContent).toBe(`${value}${value}${label}${description}`);
    });
});

describe('Numbers section - count-up animation', () => {
    afterEach(() => {
        vi.useRealTimers();
        delete window.IntersectionObserver;
    });

    test('counts up from zero to the final values and stops there', async () => {
        useReducedMotion.mockReturnValue(false);
        vi.useFakeTimers({ toFake: TIMER_APIS });
        await renderNumbers();

        expect(getItems().map((item) => getVisualValue(item).textContent)).toEqual(['0+', '0+', '0%', '0+']);

        advance(400);
        const midway = getVisualValue(getItems()[1]).textContent;
        expect(parseInt(midway, 10)).toBeGreaterThan(0);
        expect(parseInt(midway, 10)).toBeLessThan(20);

        advance(COUNT_UP_TOTAL_MS);
        expect(getItems().map((item) => getVisualValue(item).textContent)).toEqual(
            EXPECTED_STATS.map(({ value }) => value),
        );
    });

    test('the animated number never decreases while counting', async () => {
        useReducedMotion.mockReturnValue(false);
        vi.useFakeTimers({ toFake: TIMER_APIS });
        await renderNumbers();

        let previous = 0;
        for (let step = 0; step < 25; step += 1) {
            advance(100);
            const current = parseInt(getVisualValue(getItems()[1]).textContent, 10);
            expect(current).toBeGreaterThanOrEqual(previous);
            previous = current;
        }
        expect(previous).toBe(20);
    });

    test('screen readers get only the final value, from the first render to the last frame', async () => {
        useReducedMotion.mockReturnValue(false);
        vi.useFakeTimers({ toFake: TIMER_APIS });
        await renderNumbers();

        const readValues = () => getItems().map((item) => getScreenReaderValue(item).textContent);
        const expected = EXPECTED_STATS.map(({ value }) => value);
        expect(readValues()).toEqual(expected);
        advance(400);
        expect(readValues()).toEqual(expected);
        advance(COUNT_UP_TOTAL_MS);
        expect(readValues()).toEqual(expected);
    });

    test('the animated number is hidden from assistive technology and the final one is not', async () => {
        await renderNumbers();

        getItems().forEach((item) => {
            expect(getVisualValue(item)).toHaveAttribute('aria-hidden', 'true');
            expect(getScreenReaderValue(item)).not.toHaveAttribute('aria-hidden');
        });
    });

    test('with reduced motion the final values show at once and no timers run', async () => {
        useReducedMotion.mockReturnValue(true);
        vi.useFakeTimers({ toFake: TIMER_APIS });
        await renderNumbers();

        expect(getItems().map((item) => getVisualValue(item).textContent)).toEqual(
            EXPECTED_STATS.map(({ value }) => value),
        );
        expect(vi.getTimerCount()).toBe(0);
    });

    test('with IntersectionObserver available it waits until the numbers scroll into view, then counts once', async () => {
        useReducedMotion.mockReturnValue(false);
        window.IntersectionObserver = class {
            observe() {}

            disconnect() {}
        };
        vi.useFakeTimers({ toFake: TIMER_APIS });
        const { rerender } = await renderNumbers();

        advance(COUNT_UP_TOTAL_MS);
        expect(getItems().map((item) => getVisualValue(item).textContent)).toEqual(['0+', '0+', '0%', '0+']);

        useInView.mockReturnValue(true);
        rerender(<Numbers />);
        advance(COUNT_UP_TOTAL_MS);
        expect(getItems().map((item) => getVisualValue(item).textContent)).toEqual(
            EXPECTED_STATS.map(({ value }) => value),
        );
    });
});

describe('Numbers section - Ukrainian', () => {
    test('renders the Ukrainian copy and no English strings', async () => {
        state.language = 'uk';
        await renderNumbers();

        expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Цифри, що стоять за моєю роботою');
        expect(screen.getByText('У цифрах')).toBeInTheDocument();
        ['Років досвіду', 'Завершених проєктів', 'Job Success на Freelancehunt', 'Позитивних відгуків клієнтів'].forEach((label) => {
            expect(screen.getByText(label)).toBeInTheDocument();
        });
        EXPECTED_STATS.forEach(({ label, description }) => {
            expect(screen.queryByText(label)).not.toBeInTheDocument();
            expect(screen.queryByText(description)).not.toBeInTheDocument();
        });
        expect(screen.queryByText('In numbers')).not.toBeInTheDocument();
    });

    test('en and uk define the same numbers.* keys', () => {
        expect(Object.keys(ukTranslation.numbers).sort()).toEqual(Object.keys(enTranslation.numbers).sort());
    });

    test('the locale files only hold the section chrome; the stats live in Sanity', () => {
        expect(Object.keys(enTranslation.numbers).sort()).toEqual(
            ['eyebrow', 'error', 'heading', 'heading_highlight', 'loading'].sort(),
        );
    });

    test('shows the Ukrainian fields from Sanity, and falls back to English where one is missing', async () => {
        state.language = 'uk';
        client.fetch.mockResolvedValue([
            { ...SANITY_DOCS[0], labelUk: '' },
            { ...SANITY_DOCS[1], descriptionUk: undefined },
            SANITY_DOCS[2],
        ]);
        await renderNumbers();

        const items = getItems();
        expect(within(items[0]).getByText(SANITY_DOCS[0].label)).toBeInTheDocument();
        expect(within(items[0]).getByText(SANITY_DOCS[0].descriptionUk)).toBeInTheDocument();
        expect(within(items[1]).getByText(SANITY_DOCS[1].labelUk)).toBeInTheDocument();
        expect(within(items[1]).getByText(SANITY_DOCS[1].description)).toBeInTheDocument();
        expect(within(items[2]).getByText(SANITY_DOCS[2].labelUk)).toBeInTheDocument();
        expect(within(items[2]).getByText(SANITY_DOCS[2].descriptionUk)).toBeInTheDocument();
    });
});

describe('Numbers section - Sanity data', () => {
    test('asks Sanity for the numbers documents in Studio order, oldest first among ties', async () => {
        await renderNumbers();

        expect(client.fetch).toHaveBeenCalledTimes(1);
        expect(client.fetch).toHaveBeenCalledWith(NUMBERS_QUERY);
    });

    test('keeps the order Sanity returns them in', async () => {
        client.fetch.mockResolvedValue([SANITY_DOCS[3], SANITY_DOCS[0]]);
        await renderNumbers();

        const labels = getItems().map((item) => within(item).getByText(/Positive client reviews|Years of experience/).textContent);
        expect(labels).toEqual(['Positive client reviews', 'Years of experience']);
    });

    test('counts up to the value from Sanity and appends its suffix', async () => {
        client.fetch.mockResolvedValue([{ ...SANITY_DOCS[0], value: 12, suffix: '%' }]);
        await renderNumbers();

        const item = getItems()[0];
        expect(getVisualValue(item)).toHaveTextContent('12%');
        expect(getScreenReaderValue(item)).toHaveTextContent('12%');
    });

    test('shows the bare number when a document has no suffix', async () => {
        const { suffix, ...withoutSuffix } = SANITY_DOCS[0];
        client.fetch.mockResolvedValue([withoutSuffix]);
        await renderNumbers();

        const item = getItems()[0];
        expect(within(item).getAllByText('8')).toHaveLength(2);
        expect(item.textContent).not.toContain('undefined');
    });
});

// Until Sanity answers, the section holds its loaded height with card-sized
// placeholders, so the content below does not jump down.
describe('Numbers section - loading placeholders (layout-shift guard)', () => {
    test('reserves the stat grid with four placeholders hidden from assistive tech', () => {
        client.fetch.mockReturnValue(neverResolves());
        render(<Numbers />);

        const placeholders = screen.getByTestId('numbers-placeholders');
        expect(placeholders).toHaveAttribute('aria-hidden', 'true');
        // Same grid classes as the loaded list, so each box lands where a card will.
        expect(placeholders).toHaveClass('grid', 'w-full', 'auto-rows-fr', 'grid-cols-1', 'sm:grid-cols-2', 'gap-4', 'md:gap-6');
        const cards = within(placeholders).getAllByTestId('numbers-placeholder-card');
        expect(cards).toHaveLength(4);
        cards.forEach((card) => {
            expect(card).toHaveClass('rounded-xl');
        });
        expect(screen.queryByRole('list')).not.toBeInTheDocument();
    });

    test('keeps the heading and the call to action while loading', () => {
        client.fetch.mockReturnValue(neverResolves());
        render(<Numbers />);

        expect(screen.getByRole('heading', { level: 2 })).toHaveAttribute('id', 'numbers-heading');
        expect(screen.getByRole('link', { name: "Let's talk" })).toHaveAttribute('href', '#footer');
    });

    test('announces a translated loading status to screen readers only', () => {
        client.fetch.mockReturnValue(neverResolves());
        render(<Numbers />);

        const status = screen.getByRole('status');
        expect(status).toHaveClass('sr-only');
        expect(status).toHaveTextContent('Loading');
    });

    test('swaps the placeholders for the cards once the data arrives', async () => {
        await renderNumbers();

        expect(screen.queryByTestId('numbers-placeholders')).not.toBeInTheDocument();
        expect(screen.queryByRole('status')).not.toBeInTheDocument();
        expect(getItems()).toHaveLength(4);
    });
});

describe('Numbers section - empty and failed loads', () => {
    test('renders the heading and call to action but no list when Sanity has no documents', async () => {
        client.fetch.mockResolvedValue([]);
        await renderNumbers();

        expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('The numbers behind my work');
        expect(screen.queryByRole('list')).not.toBeInTheDocument();
        expect(screen.queryByTestId('numbers-placeholders')).not.toBeInTheDocument();
        expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });

    test('announces a translated error and drops the placeholders when the fetch fails', async () => {
        client.fetch.mockRejectedValue(new Error('network down'));
        await renderNumbers();

        expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong');
        expect(screen.queryByTestId('numbers-placeholders')).not.toBeInTheDocument();
        expect(screen.queryByRole('list')).not.toBeInTheDocument();
    });

    test('shows the error in Ukrainian on the Ukrainian site', async () => {
        state.language = 'uk';
        client.fetch.mockRejectedValue(new Error('network down'));
        await renderNumbers();

        expect(screen.getByRole('alert')).toHaveTextContent('Щось пішло не так');
    });
});
