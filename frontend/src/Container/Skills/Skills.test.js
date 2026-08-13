import React from 'react';
import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';

// Skills.jsx renders react-tooltip via ReactTooltip - no special mocking
// needed for this component (unlike Work.jsx, which mocks react-i18next).

const mockSkills = [
    { _id: 's1', name: 'With Icon', bgColor: '#fff', icon: 'icon-ref-1' },
    { _id: 's2', name: 'Undefined Icon', bgColor: '#eee', icon: undefined },
    { _id: 's3', name: 'Null Icon', bgColor: '#ddd', icon: null },
];

jest.mock('../../Api/sanity', () => ({
    client: { fetch: jest.fn() },
    // Mirrors the real (fixed) urlFor contract: a falsy source resolves to
    // null instead of a builder object, and a real source resolves to an
    // object exposing .url() (never an implicit toString()).
    urlFor: jest.fn((source) => (source ? { url: () => 'mock-icon-url' } : null)),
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

async function renderSkillsAndWaitForData() {
    render(<Skills />);
    await screen.findByText('With Icon');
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
        await renderSkillsAndWaitForData();

        // Wait for all three skill tiles to be present before counting images.
        await screen.findByText('Undefined Icon');
        await screen.findByText('Null Icon');

        const images = screen.getAllByRole('img');
        expect(images).toHaveLength(1);
        expect(images[0]).toHaveAttribute('alt', 'With Icon');
    });

    test('icon-less skills still render their colored circle and name label', async () => {
        await renderSkillsAndWaitForData();

        expect(await screen.findByText('Undefined Icon')).toBeInTheDocument();
        expect(await screen.findByText('Null Icon')).toBeInTheDocument();
    });
});
