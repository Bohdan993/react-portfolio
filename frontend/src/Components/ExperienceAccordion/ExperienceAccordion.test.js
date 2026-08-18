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

const defaultWork = {
    name: 'Front End Developer',
    company: 'Norml Studio',
};

function renderAccordion(overrides = {}) {
    const props = {
        work: defaultWork,
        panelId: 'panel-1',
        isOpen: false,
        onToggle: jest.fn(),
        bullets: ['Built forms.', 'Maintained WordPress sites.'],
        shouldReduceMotion: false,
        ...overrides,
    };

    const view = render(<ExperienceAccordion {...props} />);
    return { ...view, props };
}

describe('ExperienceAccordion - trigger button', () => {
    test('renders the role name and the company as an uppercase pill', () => {
        renderAccordion();

        expect(screen.getByRole('button', { name: /Front End Developer/ })).toBeInTheDocument();
        expect(screen.getByText('Norml Studio')).toBeInTheDocument();
    });

    test('renders no pill at all when work.company is missing', () => {
        renderAccordion({ work: { name: 'Freelancer' } });

        expect(screen.getByRole('button', { name: 'Freelancer' })).toBeInTheDocument();
        expect(screen.queryByText('Norml Studio')).not.toBeInTheDocument();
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
        const onToggle = jest.fn();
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
        const onToggle = jest.fn();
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
        const onToggle = jest.fn();
        renderAccordion({ onToggle });

        const button = screen.getByRole('button', { name: /Front End Developer/ });
        button.focus();
        expect(button).toHaveFocus();

        userEvent.click(button);

        expect(onToggle).toHaveBeenCalledTimes(1);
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

    test('moving the mouse over the row sets --glow-x/--glow-y based on cursor position', () => {
        const { container } = renderAccordion({ shouldReduceMotion: false });
        const row = getRow(container);

        fireEvent.mouseMove(row, { clientX: 40, clientY: 15 });

        // jsdom's getBoundingClientRect() defaults to an all-zero rect, so
        // rect.left/rect.top are 0 and the stored value is the raw
        // clientX/clientY.
        expect(row.style.getPropertyValue('--glow-x')).toBe('40px');
        expect(row.style.getPropertyValue('--glow-y')).toBe('15px');
    });

    test('the mouse leaving the row clears --glow-x/--glow-y', () => {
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
