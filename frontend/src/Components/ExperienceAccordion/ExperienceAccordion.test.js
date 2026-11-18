import React from 'react';
import '@testing-library/jest-dom';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import ExperienceAccordion from './ExperienceAccordion';

// Skills.test.js already covers ExperienceAccordion's accessibility contract
// end-to-end through Skills.jsx (button role/type, aria-expanded,
// aria-controls, region id, single-open behavior, bullet rendering). This
// file covers the component in isolation - props/behaviors that are either
// this component's own responsibility (not Skills.jsx's data mapping) or
// that are impractical to exercise meaningfully through the full Skills
// tree (mouse-glow custom properties, reduced-motion branching, the exact
// shape of the onToggle call).

// Same shapes Skills.jsx passes in: `work` is one entry of a Sanity
// `experiences` document's `works` array, `experience` is that parent
// document itself (the pill shows its `year`).
const defaultWork = {
    _key: 'work-1',
    name: 'Front End Developer',
    company: 'Norml Studio',
    description: 'Built forms.\nMaintained WordPress sites.',
};

const defaultExperience = {
    _id: 'experience-1',
    year: '2025 - Present',
    works: [defaultWork],
};

function renderAccordion(overrides = {}) {
    const props = {
        work: defaultWork,
        experience: defaultExperience,
        panelId: 'panel-1',
        isOpen: false,
        onToggle: vi.fn(),
        bullets: ['Built forms.', 'Maintained WordPress sites.'],
        shouldReduceMotion: false,
        ...overrides,
    };

    const view = render(<ExperienceAccordion {...props} />);
    return { ...view, props };
}

describe('ExperienceAccordion - trigger button', () => {
    test('renders the role name and the experience year as an uppercase pill', () => {
        renderAccordion();

        expect(screen.getByRole('button', { name: /Front End Developer/ })).toBeInTheDocument();
        expect(screen.getByText('2025 - Present')).toBeInTheDocument();
    });

    test('renders no pill at all when experience.year is missing', () => {
        renderAccordion({ work: { name: 'Freelancer' }, experience: { _id: 'experience-2', works: [] } });

        expect(screen.getByRole('button', { name: 'Freelancer' })).toBeInTheDocument();
        expect(screen.queryByText('2025 - Present')).not.toBeInTheDocument();
    });

    // The wide-tracked pill is a flex child next to the title; without
    // nowrap/shrink-0 it squeezed onto two lines ("2020 -" / "2025") beside a
    // long title at 1280px. jsdom does not compute Tailwind CSS, so the
    // utilities are asserted on the class list.
    test('keeps the year pill on one line instead of letting it shrink and wrap', () => {
        renderAccordion();

        expect(screen.getByText('2025 - Present')).toHaveClass('whitespace-nowrap', 'shrink-0');
    });

    test('the trigger is a real <button type="button"> wired to panelId via aria-controls', () => {
        renderAccordion({ panelId: 'my-panel' });

        const button = screen.getByRole('button', { name: /Front End Developer/ });
        expect(button.tagName).toBe('BUTTON');
        expect(button).toHaveAttribute('type', 'button');
        expect(button).toHaveAttribute('aria-controls', 'my-panel');
    });

    test('aria-expanded reflects the isOpen prop in both directions', () => {
        const { unmount } = renderAccordion({ isOpen: false });
        expect(screen.getByRole('button', { name: /Front End Developer/ })).toHaveAttribute('aria-expanded', 'false');
        unmount();

        renderAccordion({ isOpen: true });
        expect(screen.getByRole('button', { name: /Front End Developer/ })).toHaveAttribute('aria-expanded', 'true');
    });

    test('clicking the trigger calls onToggle exactly once (component does not own open state itself)', () => {
        const onToggle = vi.fn();
        renderAccordion({ onToggle });

        userEvent.click(screen.getByRole('button', { name: /Front End Developer/ }));

        expect(onToggle).toHaveBeenCalledTimes(1);
    });

    // The component wires `onClick={onToggle}` directly (no wrapping
    // closure) - Skills.jsx is the one that supplies an
    // `() => toggleWorkPanel(panelId)` closure to give onToggle an
    // identifier. In isolation, onToggle receives the raw click SyntheticEvent
    // as its only argument, not a panel id - documenting that contract here
    // so a future refactor that starts relying on onToggle's argument
    // shape doesn't silently break Skills.jsx's own closure-based usage.
    test('onToggle is invoked with the click event, not with panelId or any identifier', () => {
        const onToggle = vi.fn();
        renderAccordion({ onToggle, panelId: 'panel-42' });

        userEvent.click(screen.getByRole('button', { name: /Front End Developer/ }));

        expect(onToggle).toHaveBeenCalledWith(expect.objectContaining({ type: 'click' }));
    });

    // No custom onKeyDown handler exists on this button, so Enter/Space
    // activation is provided for free by native <button> semantics: a
    // focused <button> fires a "click" event in response to Enter/Space in
    // every real browser. userEvent.click below exercises exactly that
    // resulting click - same idiom as Testimonial.test.js's own
    // "Enter/Space activation" tests for its native <button> controls.
    test('is keyboard-activatable: a focused trigger responds to the click a native Enter/Space would fire', () => {
        const onToggle = vi.fn();
        renderAccordion({ onToggle });

        const button = screen.getByRole('button', { name: /Front End Developer/ });
        button.focus();
        expect(button).toHaveFocus();

        userEvent.click(button);

        expect(onToggle).toHaveBeenCalledTimes(1);
    });

    // WAI-ARIA APG accordion pattern: the heading wraps the button (a heading
    // inside a <button> is invalid - buttons only allow phrasing content and
    // flatten their children's roles). h3 because the Skills section title
    // is the h2 above it.
    test('the trigger button sits inside an h3 heading that is named by the role title', () => {
        renderAccordion();

        const heading = screen.getByRole('heading', { level: 3, name: /Front End Developer/ });
        const button = screen.getByRole('button', { name: /Front End Developer/ });
        expect(heading).toContainElement(button);
    });

    test('no heading element is nested inside the trigger button', () => {
        renderAccordion();

        const button = screen.getByRole('button', { name: /Front End Developer/ });
        expect(button.querySelector('h1, h2, h3, h4, h5, h6')).toBeNull();
    });
});

describe('ExperienceAccordion - panel mount/unmount', () => {
    test('when closed, the region is not mounted in the DOM at all (not just visually hidden)', () => {
        renderAccordion({ isOpen: false });

        expect(screen.queryByRole('region')).not.toBeInTheDocument();
        expect(screen.queryByText('Built forms.')).not.toBeInTheDocument();
    });

    test('when open, the region is mounted with role=region, the right id, and aria-labelledby pointing at the trigger', () => {
        renderAccordion({ isOpen: true, panelId: 'panel-9' });

        const region = screen.getByRole('region');
        expect(region).toHaveAttribute('id', 'panel-9');
        expect(region).toHaveAttribute('aria-labelledby', 'panel-9-trigger');
        expect(screen.getByRole('button', { name: /Front End Developer/ })).toHaveAttribute('id', 'panel-9-trigger');
    });

    test('renders every bullet passed in, in order, inside the region', () => {
        renderAccordion({ isOpen: true, bullets: ['First bullet.', 'Second bullet.', 'Third bullet.'] });

        const region = screen.getByRole('region');
        const items = region.querySelectorAll('li');
        expect(items).toHaveLength(3);
        expect(items[0]).toHaveTextContent('First bullet.');
        expect(items[1]).toHaveTextContent('Second bullet.');
        expect(items[2]).toHaveTextContent('Third bullet.');
    });

    test('renders an empty bullet list without crashing when bullets is an empty array', () => {
        expect(() => renderAccordion({ isOpen: true, bullets: [] })).not.toThrow();

        const region = screen.getByRole('region');
        expect(region.querySelectorAll('li')).toHaveLength(0);
    });
});

describe('ExperienceAccordion - reduced motion', () => {
    test('renders without crashing under shouldReduceMotion, open or closed', () => {
        expect(() => renderAccordion({ shouldReduceMotion: true, isOpen: false })).not.toThrow();
        expect(() => renderAccordion({ shouldReduceMotion: true, isOpen: true })).not.toThrow();
    });

    // The glow layer's own class list (`transition-opacity duration-slow`)
    // is unique to it in this component's markup (the ping-pulse ring below
    // uses a different transition/duration pairing) - selecting on that
    // combination rather than the inline `radial-gradient(...)` style value
    // itself, since jsdom's CSSOM (cssstyle) silently drops that
    // custom-property-driven background value, leaving `style=""` empty in
    // tests even though real browsers render it fine.
    const GLOW_LAYER_SELECTOR = '.transition-opacity.duration-slow';

    test('does not render the mouse-follow glow layer at all when shouldReduceMotion is true', () => {
        const { container } = renderAccordion({ shouldReduceMotion: true, isOpen: true });

        expect(container.querySelector(GLOW_LAYER_SELECTOR)).not.toBeInTheDocument();
    });

    test('renders the mouse-follow glow layer when shouldReduceMotion is false', () => {
        const { container } = renderAccordion({ shouldReduceMotion: false });

        expect(container.querySelector(GLOW_LAYER_SELECTOR)).toBeInTheDocument();
    });

    test('does not render the open-state ping-pulse ring when shouldReduceMotion is true, even while open', () => {
        const { container } = renderAccordion({ shouldReduceMotion: true, isOpen: true });

        expect(container.querySelector('.animate-ping')).not.toBeInTheDocument();
    });

    test('renders the open-state ping-pulse ring when open and motion is not reduced', () => {
        const { container } = renderAccordion({ shouldReduceMotion: false, isOpen: true });

        expect(container.querySelector('.animate-ping')).toBeInTheDocument();
    });

    // WCAG 2.2.2 (Pause, Stop, Hide): the decorative ping must stop on its
    // own instead of looping for as long as the item stays open. jsdom does
    // not compute Tailwind CSS, so the iteration-count utility is asserted
    // on the class list (verified as `animation-iteration-count: 3` in a
    // real browser).
    test('limits the open-state ping-pulse ring to 3 iterations instead of looping forever', () => {
        const { container } = renderAccordion({ shouldReduceMotion: false, isOpen: true });

        const ping = container.querySelector('.animate-ping');
        expect(ping).toHaveClass('[animation-iteration-count:3]');
    });
});

describe('ExperienceAccordion - surface', () => {
    // Owner decision: backdrop-blur is reserved for the navbar; this row
    // uses a more opaque white surface instead.
    test('the row uses no backdrop-blur utility', () => {
        const { container } = renderAccordion();

        expect(container.firstChild.className).not.toMatch(/backdrop-blur/);
    });
});

describe('ExperienceAccordion - mouse-follow glow custom properties', () => {
    // The glow layer reads back --glow-x/--glow-y from the row element via
    // an inline radial-gradient background - handleMouseMove/handleMouseLeave
    // set/clear those two custom properties directly on the row's own style,
    // so they're assertable without needing real layout/paint.
    function getRow(container) {
        // The row is the outermost element rendered by this component -
        // the one carrying onMouseMove/onMouseLeave.
        return container.firstChild;
    }

    // Skipped, not deleted: handleMouseMove/handleMouseLeave (and the row's
    // onMouseMove/onMouseLeave wiring) are currently commented out in
    // ExperienceAccordion.jsx by the owner's choice, so the glow is disabled
    // and these two assertions describe behaviour that is switched off. Turn
    // them back into `test(...)` when the handlers are uncommented.
    test.skip('moving the mouse over the row sets --glow-x/--glow-y based on cursor position', () => {
        const { container } = renderAccordion({ shouldReduceMotion: false });
        const row = getRow(container);

        fireEvent.mouseMove(row, { clientX: 40, clientY: 15 });

        // jsdom's getBoundingClientRect() defaults to an all-zero rect, so
        // rect.left/rect.top are 0 and the stored value is the raw
        // clientX/clientY.
        expect(row.style.getPropertyValue('--glow-x')).toBe('40px');
        expect(row.style.getPropertyValue('--glow-y')).toBe('15px');
    });

    test.skip('the mouse leaving the row clears --glow-x/--glow-y', () => {
        const { container } = renderAccordion({ shouldReduceMotion: false });
        const row = getRow(container);

        fireEvent.mouseMove(row, { clientX: 40, clientY: 15 });
        expect(row.style.getPropertyValue('--glow-x')).toBe('40px');

        fireEvent.mouseLeave(row);

        expect(row.style.getPropertyValue('--glow-x')).toBe('');
        expect(row.style.getPropertyValue('--glow-y')).toBe('');
    });

    test('mouse-move/mouse-leave are no-ops (do not throw, do not set properties) when shouldReduceMotion is true', () => {
        const { container } = renderAccordion({ shouldReduceMotion: true });
        const row = getRow(container);

        expect(() => {
            fireEvent.mouseMove(row, { clientX: 40, clientY: 15 });
            fireEvent.mouseLeave(row);
        }).not.toThrow();

        expect(row.style.getPropertyValue('--glow-x')).toBe('');
        expect(row.style.getPropertyValue('--glow-y')).toBe('');
    });
});
