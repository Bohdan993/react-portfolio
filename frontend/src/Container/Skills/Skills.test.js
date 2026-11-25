import React from 'react';
import '@testing-library/jest-dom';
import { render, screen, waitForElementToBeRemoved, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

// Skills.jsx (Round 5) renders each experience's works as a real accordion
// (button + conditionally-mounted panel) - no react-tooltip mocking needed
// any more (unlike the pre-Round-5 hover-tooltip version).

const mockSkills = [
    { _id: 's1', name: 'With Icon', bgColor: '#fff', icon: 'icon-ref-1' },
    { _id: 's2', name: 'Undefined Icon', bgColor: '#eee', icon: undefined },
    { _id: 's3', name: 'Null Icon', bgColor: '#ddd', icon: null },
];

// Mirrors the real live-data shape (see backend/schemas/workExperience.js
// convention + the actual production `experiences` documents): multi-line
// `description`, one achievement bullet per line, each prefixed "- ".
const mockExperiences = [
    {
        _id: 'exp1',
        year: '2025 - Present',
        works: [
            {
                _key: 'work1',
                name: 'Front End Developer',
                company: 'Norml Studio',
                description: '- Built forms.\n- Maintained WordPress sites.',
            },
        ],
    },
    {
        _id: 'exp2',
        year: '2017 - 2020',
        works: [
            {
                _key: 'work2',
                name: 'Front End Developer',
                company: 'Agency Dimbrovskyi',
                description: '- Built landing pages.',
            },
        ],
    },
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
    // Mirrors the real (fixed) urlFor contract: a falsy source resolves to
    // null instead of a builder object, and a real source resolves to an
    // object exposing .url() (never an implicit toString()).
    urlFor: vi.fn((source) => (source ? {
        url: () => 'mock-icon-url',
        width: (w) => ({
            url: () => `mock-icon-url?w=${w}`,
            format: (f) => ({ url: () => `mock-icon-url?w=${w}&fm=${f}` }),
        }),
    } : null)),
}));

// eslint-disable-next-line import/first
import { client, urlFor } from '../../Api/sanity';
// eslint-disable-next-line import/first
import Skills from './Skills';

beforeEach(() => {
    client.fetch.mockImplementation((query) => {
        if (query.includes('skills')) {
            return Promise.resolve(mockSkills);
        }
        if (query.includes('experiences')) {
            return Promise.resolve(mockExperiences);
        }
        return Promise.resolve([]);
    });

    // CRA's Jest config sets resetMocks: true, which resets urlFor to a
    // no-op before every test - the vi.mock() factory literal above only
    // runs once at mock-eval time, so it must be re-armed here every time,
    // exactly like client.fetch above.
    urlFor.mockImplementation((source) => (source ? {
        url: () => 'mock-url',
        width: (w) => ({
            url: () => `mock-url?w=${w}`,
            format: (f) => ({ url: () => `mock-url?w=${w}&fm=${f}` }),
        }),
    } : null));
});

afterEach(() => {
    vi.clearAllMocks();
    mockTranslations = {};
});

// Round 6 (cursor-tooltip): each skill icon's name is no longer rendered as
// permanently-visible text - it moved to an `aria-label` on the icon's
// circle div (injected by Components/CursorTooltip, see that component's
// own header comment), only surfaced visually via the hover/focus-tracking
// tooltip. `findByLabelText` (an accessible-name query) is the correct
// replacement for the old `findByText` used to wait for data here - it
// still waits for the real skill tile to mount, just via its new
// accessible-name contract instead of visible text.
async function renderSkillsAndWaitForData() {
    const view = render(<Skills />);
    await screen.findByLabelText('With Icon');
    return view;
}

describe('Skills - icon-less skill documents (crash regression guard)', () => {
    // Root cause: urlFor(source) called builder.image(source) unconditionally,
    // and the component rendered <img src={urlFor(skill.icon)} .../> without
    // ever checking whether skill.icon existed. When icon was undefined/null,
    // @sanity/image-url's .url() (invoked implicitly via React's toString()
    // coercion of the src prop) threw during React's commit phase - an error
    // that isn't locally catchable and blanks the whole page via the nearest
    // ErrorBoundary. This test reproduces the exact mixed-dataset shape (one
    // doc with an icon, one with icon: undefined, one with icon: null) that
    // triggered it live.
    test('mounts without throwing when some skill documents have no icon', async () => {
        await expect(renderSkillsAndWaitForData()).resolves.not.toThrow();
    });

    test('renders exactly one <img> per skill that actually has an icon', async () => {
        const { container } = await renderSkillsAndWaitForData();

        // Wait for all three skill tiles to be present before counting images.
        await screen.findByLabelText('Undefined Icon');
        await screen.findByLabelText('Null Icon');

        // Round 6: the rendered <img> is now `aria-hidden="true"` (the
        // circle div's aria-label is the single source of the accessible
        // name - see CursorTooltip's own comment on why), so
        // `getAllByRole('img')` would no longer find it (aria-hidden
        // elements are excluded from the accessibility tree). Query the
        // real DOM directly instead - `alt` is still asserted below since
        // it's kept intentionally, as a broken-image-fallback affordance.
        const images = container.querySelectorAll('img');
        expect(images).toHaveLength(1);
        expect(images[0].parentElement.tagName).toBe('PICTURE');
        expect(images[0]).toHaveAttribute('alt', 'With Icon');
        expect(images[0]).toHaveAttribute('aria-hidden', 'true');
    });

    test('icon-less skills still render their colored circle with an accessible name (no permanently-visible label)', async () => {
        await renderSkillsAndWaitForData();

        // The accessible name (aria-label) is present for every skill,
        // regardless of whether it has an icon image.
        expect(await screen.findByLabelText('Undefined Icon')).toBeInTheDocument();
        expect(await screen.findByLabelText('Null Icon')).toBeInTheDocument();

        // The old always-visible <p>{skill.name}</p> label is gone -
        // these must NOT be findable as plain visible text any more.
        expect(screen.queryByText('With Icon')).not.toBeInTheDocument();
        expect(screen.queryByText('Undefined Icon')).not.toBeInTheDocument();
        expect(screen.queryByText('Null Icon')).not.toBeInTheDocument();
    });

    test('skill icon circles are keyboard-focusable (tabIndex 0) so the tooltip name is discoverable without a mouse', async () => {
        await renderSkillsAndWaitForData();

        const icon = screen.getByLabelText('With Icon');
        expect(icon).toHaveAttribute('tabIndex', '0');

        icon.focus();
        expect(icon).toHaveFocus();
    });
});

// The icon <img> is aria-hidden, so it is found by its alt text (the skill
// name); a <picture>/<source> has no ARIA role, so they are reached from it.
const getIconParts = () => {
    const image = screen.getByAltText('With Icon');
    return { image, picture: image.parentElement, source: image.previousElementSibling };
};

describe('Skills - skill icon accessible name and image loading', () => {
    test('each skill icon wrapper is exposed as an image named after the skill', async () => {
        await renderSkillsAndWaitForData();

        mockSkills.forEach((skill) => {
            const icon = screen.getByRole('img', { name: skill.name });
            expect(icon).toHaveAttribute('tabIndex', '0');
        });
    });

    test('the icon is a <picture> with the webp <source> first and the <img> fallback last', async () => {
        await renderSkillsAndWaitForData();

        const { image, picture, source } = getIconParts();
        expect(picture.tagName).toBe('PICTURE');
        expect(picture.children).toHaveLength(2);
        expect(picture).toHaveClass('contents');
        expect(picture.firstElementChild).toBe(source);
        expect(source.tagName).toBe('SOURCE');
        expect(source).toHaveAttribute('type', 'image/webp');
        expect(picture.lastElementChild).toBe(image);
    });

    test('the webp source and the fallback offer the icon at 64/128/256px wide', async () => {
        await renderSkillsAndWaitForData();

        const { image, source } = getIconParts();
        expect(source).toHaveAttribute(
            'srcset',
            'mock-url?w=64&fm=webp 64w, mock-url?w=128&fm=webp 128w, mock-url?w=256&fm=webp 256w'
        );
        expect(image).toHaveAttribute('src', 'mock-url?w=128');
        expect(image).toHaveAttribute('srcset', 'mock-url?w=64 64w, mock-url?w=128 128w, mock-url?w=256 256w');
    });

    // 45px by default (w-1/2 of the 90px circle), 75px from xxxl (2000px,
    // 150px circle) and 35px below sm (576px, 70px circle).
    test('sizes describe the icon drawn at each breakpoint', async () => {
        await renderSkillsAndWaitForData();

        const expected = '(min-width: 125rem) 75px, (min-width: 36rem) 45px, 35px';
        const { image, source } = getIconParts();
        expect(source).toHaveAttribute('sizes', expected);
        expect(image).toHaveAttribute('sizes', expected);
    });

    test('the inner icon <img> is hidden from assistive tech, lazy-loaded and keeps its 45px box', async () => {
        await renderSkillsAndWaitForData();

        // alt is only a non-announced broken-image fallback: the circle's
        // aria-label (the same skill name) is the accessible name.
        const { image } = getIconParts();
        expect(image).toHaveAttribute('aria-hidden', 'true');
        expect(image).toHaveAttribute('loading', 'lazy');
        expect(image).toHaveAttribute('decoding', 'async');
        expect(image).toHaveAttribute('width', '45');
        expect(image).toHaveAttribute('height', '45');
        expect(image).toHaveClass('w-1/2', 'h-1/2');
    });
});

// Round 5: the experience list is now a real accordion (button + panel)
// instead of a hover-only react-tooltip - these tests guard the
// accessibility contract (aria-expanded/aria-controls, keyboard activation)
// and the actual visible bullet-list content, none of which the old
// tooltip-based markup exposed to assertions like these at all.
describe('Skills - experience accordion', () => {
    // Not named with a `render`-prefix on purpose - eslint-plugin-testing-library's
    // render-result-naming-convention rule pattern-matches any variable assigned
    // from a call to a function named like /^render/ and assumes it's a raw
    // render() result (which must be destructured as `{ }` or named `view`/`utils`).
    // This helper returns an array of header elements, not a render result.
    async function mountSkillsAndGetHeaders() {
        render(<Skills />);
        // Both mock roles share the "Front End Developer" job title -
        // findAllBy avoids the multiple-match error findBy would throw.
        const headers = await screen.findAllByRole('button', { name: /Front End Developer/ });
        expect(headers).toHaveLength(2);
        return headers;
    }

    test('renders each role header as a button that is closed by default', async () => {
        const headers = await mountSkillsAndGetHeaders();

        expect(headers).toHaveLength(2);
        headers.forEach((header) => {
            expect(header.tagName).toBe('BUTTON');
            expect(header).toHaveAttribute('type', 'button');
            expect(header).toHaveAttribute('aria-expanded', 'false');
        });

        // Panels aren't mounted at all while closed (conditional-mount design).
        expect(screen.queryByText('Built forms.')).not.toBeInTheDocument();
        expect(screen.queryByText('Built landing pages.')).not.toBeInTheDocument();
    });

    test('clicking a header expands its panel and shows the parsed bullet list', async () => {
        const headers = await mountSkillsAndGetHeaders();
        const [normlHeader] = headers;

        userEvent.click(normlHeader);

        expect(normlHeader).toHaveAttribute('aria-expanded', 'true');

        // The leading "- " prefix must be stripped from each rendered bullet.
        expect(await screen.findByText('Built forms.')).toBeInTheDocument();
        expect(await screen.findByText('Maintained WordPress sites.')).toBeInTheDocument();

        const panelId = normlHeader.getAttribute('aria-controls');
        expect(panelId).toBeTruthy();
        // The skills <section> is itself a named region (labelled by its
        // heading), so look for the panel region inside it.
        const panel = within(screen.getByRole('region', { name: 'Skills & Experience' })).getByRole('region');
        expect(panel).toHaveAttribute('id', panelId);
        expect(panel).toContainElement(screen.getByText('Built forms.'));

        // The other role's panel stays closed/unmounted.
        expect(screen.queryByText('Built landing pages.')).not.toBeInTheDocument();
    });

    test('activating an open header again collapses it (aria-expanded toggles back)', async () => {
        const headers = await mountSkillsAndGetHeaders();
        const [normlHeader] = headers;

        userEvent.click(normlHeader);
        expect(await screen.findByText('Built forms.')).toBeInTheDocument();
        expect(normlHeader).toHaveAttribute('aria-expanded', 'true');

        userEvent.click(normlHeader);

        expect(normlHeader).toHaveAttribute('aria-expanded', 'false');
        // AnimatePresence unmounts the exiting panel asynchronously (after
        // its exit animation resolves) - same pattern as Work.test.js's
        // filter-transition assertions.
        await waitForElementToBeRemoved(() => screen.queryByText('Built forms.'));
    });

    test('opening a second role closes the first (single-open accordion)', async () => {
        const headers = await mountSkillsAndGetHeaders();
        const [normlHeader, agencyHeader] = headers;

        userEvent.click(normlHeader);
        expect(await screen.findByText('Built forms.')).toBeInTheDocument();

        userEvent.click(agencyHeader);

        expect(await screen.findByText('Built landing pages.')).toBeInTheDocument();
        // AnimatePresence unmounts the exiting panel asynchronously - same
        // pattern as Work.test.js's filter-transition assertions.
        await waitForElementToBeRemoved(() => screen.queryByText('Built forms.'));
        expect(normlHeader).toHaveAttribute('aria-expanded', 'false');
        expect(agencyHeader).toHaveAttribute('aria-expanded', 'true');
    });

    test('header buttons are keyboard-reachable and reference their panel via aria-controls', async () => {
        const headers = await mountSkillsAndGetHeaders();

        headers.forEach((header) => {
            header.focus();
            expect(header).toHaveFocus();
            expect(header).toHaveAttribute('aria-controls', expect.any(String));
        });
    });
});

// Both columns used to be empty until Sanity answered, then grow to their full
// height, pushing every section below them down.
describe('Skills - ordering', () => {
    test('fetches the skills sorted by their Studio "order" field', async () => {
        render(<Skills />);
        await screen.findByLabelText('With Icon');

        expect(client.fetch).toHaveBeenCalledWith('*[_type == "skills"] | order(order asc, _createdAt asc)');
    });
});

describe('Skills - loading placeholders (layout-shift guard)', () => {
    const neverResolves = () => new Promise(() => {});

    test('announces the loading state via a status element, which is gone once the data arrives', async () => {
        client.fetch.mockResolvedValue([]);

        render(<Skills />);

        expect(screen.getByText('Loading skills and experience')).toHaveAttribute('role', 'status');
        await waitForElementToBeRemoved(() => screen.queryByText('Loading skills and experience'));
    });

    test('reserves the skill circles and experience rows with placeholders hidden from assistive tech', () => {
        client.fetch.mockReturnValue(neverResolves());

        render(<Skills />);

        const circles = screen.getAllByTestId('skill-placeholder');
        expect(circles).toHaveLength(13);
        circles.forEach((circle) => {
            expect(circle).toHaveAttribute('aria-hidden', 'true');
            // No per-tile margin (the grid's gap spaces the tiles, like a loaded tile)...
            expect(circle.className).not.toMatch(/(^|\s)(xxxl:)?m[xytblr]?-/);
            // ...and the same circle size at every breakpoint.
            expect(circle.firstElementChild).toHaveClass(
                'rounded-full', 'w-[90px]', 'h-[90px]', 'xxxl:w-[150px]', 'xxxl:h-[150px]', 'max-sm:w-[70px]', 'max-sm:h-[70px]',
            );
        });

        const rows = screen.getAllByTestId('experience-placeholder');
        expect(rows).toHaveLength(3);
        rows.forEach((row) => {
            expect(row).toHaveAttribute('aria-hidden', 'true');
            // Same vertical rhythm as an experience entry (my-4); a loaded role
            // is the last (only) one in its entry, so it has no bottom margin.
            expect(row).toHaveClass('w-full', 'my-4');
            expect(row.firstElementChild).toHaveClass('rounded-xl', 'h-[98px]');
            expect(row.firstElementChild).not.toHaveClass('mb-4');
        });
    });

    test('replaces both sets of placeholders once the data arrives', async () => {
        await renderSkillsAndWaitForData();
        await screen.findAllByRole('button', { name: /Front End Developer/ });

        expect(screen.queryByTestId('skill-placeholder')).not.toBeInTheDocument();
        expect(screen.queryByTestId('experience-placeholder')).not.toBeInTheDocument();
    });

    test('each column swaps its placeholders independently, as soon as its own query answers', async () => {
        client.fetch.mockImplementation((query) => (
            query.includes('skills') ? Promise.resolve(mockSkills) : neverResolves()
        ));

        await renderSkillsAndWaitForData();

        expect(screen.queryByTestId('skill-placeholder')).not.toBeInTheDocument();
        expect(screen.getAllByTestId('experience-placeholder')).toHaveLength(3);
    });

    test('shows no placeholders when the data fails to load', async () => {
        client.fetch.mockRejectedValue(new Error('network'));

        render(<Skills />);

        await screen.findByRole('alert');
        expect(screen.queryByTestId('skill-placeholder')).not.toBeInTheDocument();
        expect(screen.queryByTestId('experience-placeholder')).not.toBeInTheDocument();
    });
});

describe('Skills - translated UI strings', () => {
    test('the English heading keeps its "Skills & <span>Experience</span>" text and structure', async () => {
        await renderSkillsAndWaitForData();

        const heading = screen.getByRole('heading', { level: 2 });
        expect(heading).toHaveTextContent(/^Skills & Experience$/);
        expect(heading.querySelector('span')).toHaveTextContent(/^Experience$/);
    });

    test('the heading fragments come from translation keys, keeping the accent span', async () => {
        mockTranslations = {
            'skills_section.heading_lead': 'Навички та',
            'skills_section.heading_accent': 'досвід',
        };
        await renderSkillsAndWaitForData();

        const heading = screen.getByRole('heading', { level: 2 });
        expect(heading).toHaveTextContent(/^Навички та досвід$/);
        expect(heading.querySelector('span')).toHaveTextContent(/^досвід$/);
    });

    test('the section heading has id "skills-heading" and names the skills section landmark', async () => {
        await renderSkillsAndWaitForData();

        expect(screen.getByRole('heading', { level: 2 })).toHaveAttribute('id', 'skills-heading');
        expect(screen.getByRole('region', { name: 'Skills & Experience' })).toHaveAttribute('id', 'skills');
    });

    test('the English load-error message is unchanged and announced as an alert', async () => {
        client.fetch.mockRejectedValue(new Error('network'));
        render(<Skills />);

        expect(await screen.findByRole('alert')).toHaveTextContent(
            'Something went wrong loading skills and experience. Please try again later.'
        );
    });

    test('the load-error message is translated', async () => {
        mockTranslations = { 'skills_section.load_error': 'Не вдалося завантажити навички та досвід. Спробуйте пізніше.' };
        client.fetch.mockRejectedValue(new Error('network'));
        render(<Skills />);

        expect(await screen.findByRole('alert')).toHaveTextContent(
            'Не вдалося завантажити навички та досвід. Спробуйте пізніше.'
        );
    });
});

// Visual regressions: pale Sanity bgColors blended into the page background,
// and the left column's second icon row moved when an accordion item opened.
describe('Skills - icon disc styling and layout stability (class-level)', () => {
    test('every skill disc is a white disc with a visible ring and resting shadow, ignoring the pale Sanity bgColor', async () => {
        await renderSkillsAndWaitForData();

        mockSkills.forEach((skill) => {
            const disc = screen.getByRole('img', { name: skill.name });
            expect(disc).toHaveClass('bg-white', 'border', 'border-lightGray', 'shadow-md', 'rounded-full');
            expect(disc.style.backgroundColor).toBe('');
        });
    });

    test('keeps the 90px / xxxl 150px / max-sm 70px disc sizes', async () => {
        await renderSkillsAndWaitForData();

        const disc = screen.getByRole('img', { name: 'With Icon' });
        expect(disc).toHaveClass('w-[90px]', 'h-[90px]', 'xxxl:w-[150px]', 'max-sm:w-[70px]', 'max-sm:h-[70px]');
    });

    test('the skills column is top-aligned and its icon rows are packed, so opening an accordion cannot move them', async () => {
        await renderSkillsAndWaitForData();

        const grid = screen.getByRole('img', { name: 'With Icon' }).closest('.flex-wrap');
        expect(grid).toHaveClass('self-start', 'content-start');
        expect(grid.className).not.toMatch(/justify-between|justify-around|justify-evenly|content-between|content-around|content-evenly|content-stretch/);
        expect(grid.parentElement).toHaveClass('flex-row');
    });

    // The first column of discs must sit flush with the section's left edge: the
    // spacing between tiles comes from the grid's gap, not from a margin on every
    // tile (which pushed the first column 16px, 32px at xxxl, inward).
    test('tile spacing comes from the grid gap, so no tile carries a margin and the first column is flush left', async () => {
        await renderSkillsAndWaitForData();

        const grid = screen.getByRole('img', { name: 'With Icon' }).closest('.flex-wrap');
        expect(grid).toHaveClass('gap-8', 'xxxl:gap-x-16', 'justify-start', 'max-lg:justify-center');

        mockSkills.forEach((skill) => {
            const tile = screen.getByRole('img', { name: skill.name }).closest('.flex-col');
            expect(tile.parentElement).toBe(grid);
            expect(tile.className).not.toMatch(/(^|\s)(xxxl:)?m[xytblr]?-/);
        });
    });
});
