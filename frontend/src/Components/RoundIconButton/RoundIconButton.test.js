import React from 'react';
import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import RoundIconButton from './RoundIconButton';

const Icon = () => <svg data-testid="icon" aria-hidden="true" />;

describe('RoundIconButton', () => {
    test('renders a <button type="button"> named by `label` by default', () => {
        render(<RoundIconButton label="Next"><Icon /></RoundIconButton>);

        const button = screen.getByRole('button', { name: 'Next' });
        expect(button.tagName).toBe('BUTTON');
        expect(button).toHaveAttribute('type', 'button');
    });

    test('renders an anchor, forwarding href/target/rel, when `as="a"`', () => {
        render(
            <RoundIconButton as="a" label="GitHub" href="https://example.com" target="_blank" rel="noreferrer">
                <Icon />
            </RoundIconButton>,
        );

        const link = screen.getByRole('link', { name: 'GitHub' });
        expect(link).toHaveAttribute('href', 'https://example.com');
        expect(link).toHaveAttribute('target', '_blank');
        expect(link).not.toHaveAttribute('type');
    });

    test('forwards onClick and extra className (focus-ring marker) to the element', () => {
        const onClick = vi.fn();
        render(<RoundIconButton label="Go" className="app__marker" onClick={onClick}><Icon /></RoundIconButton>);

        const button = screen.getByRole('button', { name: 'Go' });
        userEvent.click(button);

        expect(onClick).toHaveBeenCalledTimes(1);
        expect(button).toHaveClass('app__marker');
    });

    test('shares one look: white disc, secondary-dark icon, secondary hover with on-accent icon', () => {
        render(<RoundIconButton label="Look"><Icon /></RoundIconButton>);

        expect(screen.getByRole('button', { name: 'Look' })).toHaveClass(
            'rounded-full', 'bg-white', 'text-secondary-dark', 'hover:bg-secondary', 'hover:text-text-on-accent',
        );
    });

    // Measured in Chromium (Work card eye/GitHub buttons): the svg's box centre
    // equals the button's centre on both axes. That holds because the button is
    // a flex-centering box with no padding and the svg has an explicit size.
    test('centres its icon: flex-centered, no padding, explicit svg size at every size', () => {
        render(
            <>
                <RoundIconButton label="Medium"><Icon /></RoundIconButton>
                <RoundIconButton label="Large" size="lg"><Icon /></RoundIconButton>
            </>,
        );

        expect(screen.getByRole('button', { name: 'Medium' })).toHaveClass('app__flex', 'p-0', '[&>svg]:w-6', '[&>svg]:h-6');
        expect(screen.getByRole('button', { name: 'Large' })).toHaveClass('app__flex', 'p-0', '[&>svg]:w-7', '[&>svg]:h-7');
    });

    test('md is a 44px target and lg is 56px', () => {
        render(
            <>
                <RoundIconButton label="Medium"><Icon /></RoundIconButton>
                <RoundIconButton label="Large" size="lg"><Icon /></RoundIconButton>
            </>,
        );

        expect(screen.getByRole('button', { name: 'Medium' })).toHaveClass('w-11', 'h-11');
        expect(screen.getByRole('button', { name: 'Large' })).toHaveClass('w-14', 'h-14');
    });
});
