import React from 'react';
import '@testing-library/jest-dom';
import { render, screen, fireEvent, waitFor, waitForElementToBeRemoved } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import CursorTooltip from './CursorTooltip';

// jsdom has no matchMedia at all - CursorTooltip reads `pointer: fine` once
// at mount, so hover tests must stub it before rendering. framer-motion's
// useReducedMotion also queries matchMedia (legacy addListener API), so the
// stub answers `prefers-reduced-motion` with `false` and supports both APIs.
function stubFinePointer(matches) {
    window.matchMedia = vi.fn().mockImplementation((query) => ({
        matches: query.includes('pointer: fine') ? matches : false,
        media: query,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
    }));
}

function renderTooltip() {
    render(
        <>
            <CursorTooltip label="React">
                <div data-testid="trigger" />
            </CursorTooltip>
            <button type="button">Elsewhere</button>
        </>,
    );
    return screen.getByTestId('trigger');
}

afterEach(() => {
    delete window.matchMedia;
});

describe('CursorTooltip - showing', () => {
    test('shows the label on hover with a fine pointer', () => {
        stubFinePointer(true);
        const trigger = renderTooltip();

        fireEvent.mouseEnter(trigger, { clientX: 100, clientY: 100 });

        expect(screen.getByText('React')).toBeInTheDocument();
    });

    test('does not show on hover without a fine pointer (touch)', () => {
        stubFinePointer(false);
        const trigger = renderTooltip();

        fireEvent.mouseEnter(trigger, { clientX: 100, clientY: 100 });

        expect(screen.queryByText('React')).not.toBeInTheDocument();
    });

    test('shows the label on keyboard focus', () => {
        const trigger = renderTooltip();

        userEvent.tab();

        expect(trigger).toHaveFocus();
        expect(screen.getByText('React')).toBeInTheDocument();
    });

    test('follows the pointer on mousemove', async () => {
        stubFinePointer(true);
        const trigger = renderTooltip();

        fireEvent.mouseEnter(trigger, { clientX: 100, clientY: 100 });
        fireEvent.mouseMove(trigger, { clientX: 200, clientY: 150 });

        const tooltip = screen.getByText('React');
        // OFFSET_X = 18, OFFSET_Y = 22. Written on the next animation frame
        // (motion values, no React re-render), hence waitFor.
        await waitFor(() => expect(tooltip.style.left).toBe('218px'));
        expect(tooltip.style.top).toBe('172px');
    });
});

describe('CursorTooltip - Escape to dismiss (WCAG 1.4.13)', () => {
    test('Escape hides a focus-triggered tooltip and keeps focus on the trigger', async () => {
        const trigger = renderTooltip();
        userEvent.tab();
        expect(screen.getByText('React')).toBeInTheDocument();

        userEvent.keyboard('{Escape}');

        await waitForElementToBeRemoved(() => screen.queryByText('React'));
        expect(trigger).toHaveFocus();
    });

    test('Escape hides a hover-triggered tooltip even when focus is elsewhere', async () => {
        stubFinePointer(true);
        const trigger = renderTooltip();
        fireEvent.mouseEnter(trigger, { clientX: 100, clientY: 100 });
        expect(screen.getByText('React')).toBeInTheDocument();

        fireEvent.keyDown(document.body, { key: 'Escape' });

        await waitForElementToBeRemoved(() => screen.queryByText('React'));
    });

    test('a dismissed hover tooltip stays hidden on mousemove and reappears on re-hover', async () => {
        stubFinePointer(true);
        const trigger = renderTooltip();
        fireEvent.mouseEnter(trigger, { clientX: 100, clientY: 100 });
        fireEvent.keyDown(document.body, { key: 'Escape' });
        await waitForElementToBeRemoved(() => screen.queryByText('React'));

        fireEvent.mouseMove(trigger, { clientX: 120, clientY: 120 });
        expect(screen.queryByText('React')).not.toBeInTheDocument();

        fireEvent.mouseLeave(trigger);
        fireEvent.mouseEnter(trigger, { clientX: 120, clientY: 120 });
        expect(screen.getByText('React')).toBeInTheDocument();
    });

    test('a dismissed focus tooltip reappears when focus leaves and returns', async () => {
        const trigger = renderTooltip();
        userEvent.tab();
        userEvent.keyboard('{Escape}');
        await waitForElementToBeRemoved(() => screen.queryByText('React'));

        userEvent.tab();
        expect(screen.getByRole('button', { name: 'Elsewhere' })).toHaveFocus();
        userEvent.tab({ shift: true });

        expect(trigger).toHaveFocus();
        expect(screen.getByText('React')).toBeInTheDocument();
    });

    test('other keys do not dismiss the tooltip', () => {
        renderTooltip();
        userEvent.tab();

        userEvent.keyboard('a');

        expect(screen.getByText('React')).toBeInTheDocument();
    });
});

describe('CursorTooltip - viewport clamping', () => {
    // jsdom has no layout (offsetWidth/offsetHeight are always 0), so the
    // tooltip's size is faked through the prototype getters.
    function stubTooltipSize(width, height) {
        return {
            widthGetter: vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(width),
            heightGetter: vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(height),
        };
    }

    afterEach(() => {
        vi.restoreAllMocks();
    });

    test('keeps the tooltip inside the viewport near the right/bottom edge', async () => {
        stubFinePointer(true);
        stubTooltipSize(120, 30);
        const trigger = renderTooltip();

        fireEvent.mouseEnter(trigger, { clientX: 100, clientY: 100 });
        fireEvent.mouseMove(trigger, { clientX: window.innerWidth - 10, clientY: window.innerHeight - 10 });

        const tooltip = screen.getByText('React');
        // EDGE_MARGIN = 8: right/bottom edge minus the tooltip size minus the margin.
        await waitFor(() => expect(tooltip.style.left).toBe(`${window.innerWidth - 120 - 8}px`));
        expect(tooltip.style.top).toBe(`${window.innerHeight - 30 - 8}px`);
    });

    test('mousemove does not read the tooltip size (no forced layout) once it is measured', () => {
        stubFinePointer(true);
        const { widthGetter, heightGetter } = stubTooltipSize(120, 30);
        const trigger = renderTooltip();
        fireEvent.mouseEnter(trigger, { clientX: 100, clientY: 100 });
        const widthReads = widthGetter.mock.calls.length;
        const heightReads = heightGetter.mock.calls.length;

        fireEvent.mouseMove(trigger, { clientX: 150, clientY: 150 });
        fireEvent.mouseMove(trigger, { clientX: 200, clientY: 200 });
        fireEvent.mouseMove(trigger, { clientX: 250, clientY: 250 });

        expect(widthGetter.mock.calls.length).toBe(widthReads);
        expect(heightGetter.mock.calls.length).toBe(heightReads);
        // ...and not because it was never measured at all.
        expect(widthReads).toBeGreaterThan(0);
    });
});
