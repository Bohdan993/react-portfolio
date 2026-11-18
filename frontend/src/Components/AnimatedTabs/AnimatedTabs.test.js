import React from 'react';
import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';

// Plain span stand-in for the sliding bubble - these tests only check the
// chip's own classes, not framer-motion's shared-layout animation.
vi.mock('framer-motion', () => {
    const ReactLib = require('react');
    return {
        motion: {
            span: ({ layoutId, transition, ...rest }) => ReactLib.createElement('span', rest),
        },
        useReducedMotion: () => false,
    };
});

// eslint-disable-next-line import/first
import AnimatedTabs from './AnimatedTabs';

const TABS = ['HTML/CSS', 'React JS', 'All'];

const renderTabs = (activeTab = 'All') => render(
    <AnimatedTabs tabs={TABS} activeTab={activeTab} onChange={() => {}} />,
);

const getChip = (name) => screen.getByRole('button', { name });

describe('AnimatedTabs chip classes', () => {
    test('chips do not use the unlayered .p-text class, whose gray color would override the state colors', () => {
        renderTabs();

        TABS.forEach((tab) => {
            expect(getChip(tab)).not.toHaveClass('p-text');
        });
    });

    test('chips keep the .p-text typography via utilities (16px / body line-height, 20px at xxxl)', () => {
        renderTabs();

        TABS.forEach((tab) => {
            expect(getChip(tab)).toHaveClass('text-base', 'leading-body', 'xxxl:text-lg');
        });
    });

    test('active chip uses the on-accent text color', () => {
        renderTabs('React JS');

        expect(getChip('React JS')).toHaveClass('text-text-on-accent');
        expect(getChip('React JS')).toHaveAttribute('aria-pressed', 'true');
    });

    test('inactive chip hover uses secondary-dark with white text (passes 4.5:1)', () => {
        renderTabs('React JS');

        const chip = getChip('All');
        expect(chip).toHaveClass('bg-white', 'text-black', 'hover:bg-secondary-dark', 'hover:text-white');
        expect(chip).not.toHaveClass('hover:bg-secondary-hover');
        expect(chip).not.toHaveClass('hover:text-text-on-accent');
    });
});
