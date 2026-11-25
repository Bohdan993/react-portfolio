import React from 'react';
import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';

// Records every t() call as [key, defaultValue] and echoes the key, so a
// rendered key proves the text went through t() (plain array, not vi.fn,
// because the Vitest config's `mockReset: true` wipes vi.fn history).
const { tCalls } = vi.hoisted(() => ({ tCalls: [] }));

vi.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: (key, defaultValue) => {
            tCalls.push([key, defaultValue]);
            return key === 'bohdan' ? 'Bohdan Trush' : key;
        },
        i18n: { language: 'en', resolvedLanguage: 'en', changeLanguage: vi.fn() },
    }),
}));

// Decorative background bubbles (rendered by withAppWrap) are unrelated to
// the hero's own reveal and drive several extra framer-motion hooks.
const { circlesProps } = vi.hoisted(() => ({ circlesProps: [] }));

vi.mock('../../Components/Circles', () => ({
    Circles: (props) => {
        circlesProps.push(props);
        return null;
    },
}));

// Records the props each motion.div receives, so the tests can check the
// reveal configuration handed to framer-motion without running real
// IntersectionObserver / animation timing in jsdom.
const { motionDivProps } = vi.hoisted(() => ({ motionDivProps: [] }));

vi.mock('framer-motion', () => {
    const ReactLib = require('react');
    return {
        motion: {
            div: ({ children, initial, whileInView, viewport, transition, ...rest }) => {
                motionDivProps.push({ initial, whileInView, viewport, className: rest.className });
                return ReactLib.createElement('div', rest, children);
            },
        },
        useReducedMotion: vi.fn(),
    };
});

// eslint-disable-next-line import/first
import { useReducedMotion } from 'framer-motion';
// eslint-disable-next-line import/first
import Header from './Header';
// eslint-disable-next-line import/first
import { SiteCheckProvider } from '../../Components/SiteCheck';

// jsdom has no showModal().
beforeAll(() => {
    HTMLDialogElement.prototype.showModal = function showModal() {
        this.setAttribute('open', '');
    };
});

// Share of the element's own area that must be on screen before framer-motion
// fires `whileInView` (its `amount` option; "some" - the default - means any
// part, "all" means the whole element).
const requiredVisibleShare = ({ amount = 'some' }) => {
    if (typeof amount === 'number') return amount;
    return amount === 'all' ? 1 : 0;
};

beforeEach(() => {
    motionDivProps.length = 0;
    tCalls.length = 0;
    useReducedMotion.mockReturnValue(false);
});

describe('Header hero reveal', () => {
    test('reveals every hero block as soon as any part of it is on screen (e.g. at 400% zoom)', () => {
        render(<Header />);

        // name block, role/CTA/paragraph block, portrait column
        expect(motionDivProps).toHaveLength(3);
        motionDivProps.forEach(({ viewport }) => {
            expect(requiredVisibleShare(viewport)).toBe(0);
            expect(viewport.once).toBe(true);
        });
    });

    test('keeps the same slide-in text and fade-in portrait animations', () => {
        render(<Header />);

        const [nameBlock, bodyBlock, portraitColumn] = motionDivProps;
        [nameBlock, bodyBlock].forEach((textBlock) => {
            expect(textBlock.initial).toEqual({ x: -24, opacity: 0 });
            expect(textBlock.whileInView).toEqual({ x: 0, opacity: 1 });
        });
        expect(portraitColumn.initial).toEqual({ opacity: 0 });
        expect(portraitColumn.whileInView).toEqual({ opacity: 1 });
    });
});

describe('Header hero portrait (LCP image)', () => {
    test('serves the WebP from a stable, preloadable URL', () => {
        const { getByAltText } = render(<Header />);

        expect(getByAltText('header.portrait_alt')).toHaveAttribute('src', '/images/profile.webp');
    });

    test('reserves its intrinsic size so it causes no layout shift', () => {
        const { getByAltText } = render(<Header />);

        const portrait = getByAltText('header.portrait_alt');
        expect(portrait).toHaveAttribute('width', '528');
        expect(portrait).toHaveAttribute('height', '658');
    });

    test('is fetched with high priority, decoded off the main thread and never lazy-loaded', () => {
        const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
        const { getByAltText } = render(<Header />);

        const portrait = getByAltText('header.portrait_alt');
        expect(portrait).toHaveAttribute('fetchpriority', 'high');
        expect(portrait).toHaveAttribute('decoding', 'async');
        expect(portrait).not.toHaveAttribute('loading');
        expect(consoleError).not.toHaveBeenCalled();
        consoleError.mockRestore();
    });
});

describe('Header hero copy translation', () => {
    test('routes the English role line connectors through t() with the current text as default', () => {
        const { container } = render(<Header />);

        const roleLine = container.querySelector('p.text-2xl');
        expect(roleLine).toHaveTextContent(
            'header.role_prefix hero_headline_line1 hero_headline_line2 header.role_from hero_location'
        );
        expect(tCalls).toContainEqual(['header.role_prefix', 'A']);
        expect(tCalls).toContainEqual(['header.role_from', 'from']);
    });

    test('routes the CTA label through t() with the current text as default', () => {
        const { getByRole } = render(<Header />);

        expect(getByRole('link', { name: 'header.cta' })).toHaveAttribute('href', '#footer');
        expect(tCalls).toContainEqual(['header.cta', "Let's talk"]);
    });

    test('has a secondary "Order a site audit" button that opens the site audit dialog', () => {
        const { getByRole } = render(<SiteCheckProvider><Header /></SiteCheckProvider>);

        const button = getByRole('button', { name: 'header.audit_cta' });
        expect(button).toHaveAttribute('aria-haspopup', 'dialog');
        expect(tCalls).toContainEqual(['header.audit_cta', 'Order a site audit']);

        fireEvent.click(button);

        expect(document.querySelector('dialog')).toHaveAttribute('open');
    });

    test('gives the portrait a translated, descriptive alt text', () => {
        const { getByAltText } = render(<Header />);

        expect(getByAltText('header.portrait_alt')).toBeInTheDocument();
        expect(tCalls).toContainEqual(['header.portrait_alt', 'Portrait of Bohdan Trush']);
    });
});

describe('Header hero mobile layout', () => {
    const tokens = (className) => className.split(/\s+/);
    const LANDSCAPE = '[@media(orientation:landscape)_and_(max-height:500px)]:max-md:';

    test('stacks name, round photo, then role/CTA/paragraph below md via order classes', () => {
        render(<Header />);

        const [nameBlock, bodyBlock, portraitColumn] = motionDivProps;
        expect(tokens(nameBlock.className)).toContain('max-md:order-1');
        expect(tokens(portraitColumn.className)).toContain('max-md:order-2');
        expect(tokens(bodyBlock.className)).toContain('max-md:order-3');
    });

    test('puts the call to action before the descriptive paragraph on phones', () => {
        const { container } = render(<Header />);

        const cta = container.querySelector('a[href="#footer"]').parentElement;
        const paragraph = container.querySelector('p.text-lg');
        expect(tokens(cta.className)).toContain('max-md:order-2');
        expect(tokens(paragraph.className)).toContain('max-md:order-3');
        expect(tokens(container.querySelector('p.text-2xl').className)).toContain('max-md:order-1');
    });

    test('keeps the text before the portrait in the DOM, so desktop order is unchanged', () => {
        const { container, getByAltText } = render(<Header />);

        const heading = container.querySelector('h1');
        const portrait = getByAltText('header.portrait_alt');
        expect(heading.compareDocumentPosition(portrait) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    test('keeps the name as one h1 whose accessible name is the full name', () => {
        render(<Header />);

        expect(screen.getByRole('heading', { level: 1, name: 'Bohdan Trush' })).toBeInTheDocument();
    });

    test('puts first and last name on stacked lines below md, with a real space between them', () => {
        const { container } = render(<Header />);

        const spans = container.querySelectorAll('h1 > span');
        expect(Array.from(spans).map((span) => span.textContent)).toEqual(['Bohdan', 'Trush']);
        spans.forEach((span) => expect(tokens(span.className)).toContain('max-md:block'));
        expect(container.querySelector('h1').textContent).toBe('Bohdan Trush');
    });

    test('sizes the name as big fluid display type below md only', () => {
        const { container } = render(<Header />);

        const classes = tokens(container.querySelector('h1').className);
        expect(classes).toContain('max-md:text-[clamp(2.5rem,13vw,4rem)]');
        expect(classes).toContain('text-5xl');
        expect(classes).not.toContain('max-sm:text-4xl');
    });

    test('crops the portrait to a round photo below md and leaves the desktop image alone', () => {
        const { getByAltText } = render(<Header />);

        const portrait = getByAltText('header.portrait_alt');
        const wrapperClasses = tokens(portrait.parentElement.className);
        ['max-md:rounded-full', 'max-md:aspect-square', 'max-md:overflow-hidden'].forEach((c) =>
            expect(wrapperClasses).toContain(c)
        );
        // From xl up the wrapper generates no box, so the image is laid out as before.
        expect(wrapperClasses).toContain('md:contents');
        const imgClasses = tokens(portrait.className);
        expect(imgClasses).toContain('max-md:object-cover');
        expect(imgClasses).toContain('max-md:object-top');
        expect(imgClasses).toContain('w-full');
        expect(imgClasses).toContain('object-contain');
        // No height cap except the md..xl one (keeps the portrait inside short tablet/laptop viewports; xl+ stays uncapped).
        expect(imgClasses.filter((c) => c.includes('max-h-'))).toEqual(['md:max-xl:max-h-full']);
    });

    test('shrinks the round photo on short phones so the call to action stays on screen', () => {
        const { getByAltText } = render(<Header />);

        const wrapperClasses = tokens(getByAltText('header.portrait_alt').parentElement.className);
        expect(wrapperClasses.some((c) => c.includes('max-height:700px') && c.includes('max-md:w-['))).toBe(true);
        expect(wrapperClasses.some((c) => c.includes('max-height:600px') && c.includes('max-md:w-['))).toBe(true);
    });

    test('goes side by side again on short landscape phones, with the photo on the right', () => {
        const { container, getByAltText } = render(<Header />);

        const root = container.querySelector('h1').closest('div.flex-row');
        expect(root.className).toContain('max-md:flex-col');
        expect(root.className).toContain('max-md:flex-row');
        // The display:contents text column becomes a real column again in landscape.
        const textColumn = container.querySelector('h1').closest('article');
        expect(tokens(textColumn.className)).toContain('max-md:contents');
        expect(tokens(textColumn.className)).toContain(LANDSCAPE + 'flex');
        const portraitWrapper = getByAltText('header.portrait_alt').parentElement;
        expect(tokens(portraitWrapper.className)).toContain(LANDSCAPE + 'w-[min(60vh,300px)]');
    });

    test('switches the hero layout at md (768px), not xl: no class switches the hero layout at xl', () => {
        const { container, getByAltText } = render(<Header />);

        // Only a switch AT xl (leading xl:/max-xl:) is banned; md:max-xl: is the md..xl tablet tuning.
        const layoutClasses = tokens(container.innerHTML.replace(/class="([^"]*)"/g, ' $1 ')).filter(Boolean);
        expect(layoutClasses.filter((c) => /^([.*]:)?(max-)?xl:/.test(c))).toEqual([]);
        // The photo wrapper only drops its box (desktop two-column) from md up.
        const wrapperClasses = tokens(getByAltText('header.portrait_alt').parentElement.className);
        expect(wrapperClasses).toContain('md:contents');
        expect(wrapperClasses).not.toContain('xl:contents');
    });

    test('scales the hero down between md and xl so the two-column layout fits tablets', () => {
        const { container, getByAltText } = render(<Header />);

        expect(tokens(container.querySelector('h1').className)).toContain('md:max-lg:text-[2.75rem]');
        expect(tokens(getByAltText('header.portrait_alt').className)).toContain('md:max-xl:max-h-full');
    });

    test('keeps only 2-3 decorative circles below md, and all 5 from md up', () => {
        circlesProps.length = 0;
        render(<Header />);

        const { classNames } = circlesProps[circlesProps.length - 1];
        const hiddenBelowMd = classNames.filter((circle) => circle.includes('circle-mobile-hidden'));
        const visibleBelowMd = classNames.length - hiddenBelowMd.length;
        expect(classNames).toHaveLength(5);
        expect(visibleBelowMd).toBeGreaterThanOrEqual(2);
        expect(visibleBelowMd).toBeLessThanOrEqual(3);
    });
});
