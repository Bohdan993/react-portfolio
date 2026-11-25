import React from 'react';
import '@testing-library/jest-dom';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('react-i18next', () => ({
    useTranslation: () => ({
        // Echo the key, or the i18next defaultValue (2nd arg) when one is given.
        t: (key, defaultValue) => (typeof defaultValue === 'string' ? defaultValue : key),
        i18n: { language: 'en', resolvedLanguage: 'en', changeLanguage: vi.fn() },
    }),
}));

// Plain passthrough elements instead of real framer-motion animation
// lifecycles - only the page structure is under test here.
vi.mock('framer-motion', () => {
    const ReactLib = require('react');

    const FRAMER_ONLY_PROPS = [
        'initial', 'animate', 'exit', 'transition', 'variants',
        'custom', 'whileHover', 'whileInView', 'whileTap', 'layout', 'layoutId',
    ];

    const passthrough = ReactLib.forwardRef(({ children, ...props }, ref) => {
        const rest = {};
        Object.keys(props).forEach((key) => {
            if (!FRAMER_ONLY_PROPS.includes(key)) {
                rest[key] = props[key];
            }
        });
        return <div ref={ref} {...rest}>{children}</div>;
    });

    return {
        motion: new Proxy({}, { get: () => passthrough }),
        AnimatePresence: ({ children }) => <>{children}</>,
        MotionConfig: ({ children }) => <>{children}</>,
    };
});

// Each section is a stub run through the REAL withAppWrap HOC (same idName
// as the real Container's call), so the page structure under test is the
// real one without pulling in Sanity fetches / animations. vi.hoisted because
// vi.mock() calls are hoisted above every other statement in this file.
// `loadDelayMs` stands in for a lazy chunk's network fetch, so lazily-loaded
// sections mount only after App's first commit and effects, as in a browser.
const { mockSection } = vi.hoisted(() => ({
    mockSection: (exportName, idName, { hasLink = false, loadDelayMs = 0 } = {}) => async () => {
        await new Promise((resolve) => setTimeout(resolve, loadDelayMs));
        const { createElement } = await import('react');
        const { withAppWrap } = await import('../../HOC');
        const Content = () => createElement(
            'div',
            null,
            createElement('h2', null, `${exportName} heading`),
            hasLink ? createElement('a', { href: `#${idName}-link` }, `${exportName} link`) : null
        );
        return { [exportName]: withAppWrap(Content, idName, `${idName}-container`) };
    },
}));

vi.mock('../../Container/Header', mockSection('Header', 'home', { hasLink: true }));
vi.mock('../../Container/Work', mockSection('Work', 'work', { loadDelayMs: 30 }));
vi.mock('../../Container/Numbers', mockSection('Numbers', 'numbers', { loadDelayMs: 30 }));
vi.mock('../../Container/About', mockSection('About', 'about', { loadDelayMs: 30 }));
vi.mock('../../Container/Skills', mockSection('Skills', 'skills', { loadDelayMs: 30 }));
vi.mock('../../Container/Testimonial', mockSection('Testimonial', 'testimonial', { loadDelayMs: 30 }));
vi.mock('../../Container/Footer', mockSection('Footer', 'footer', { loadDelayMs: 30 }));

vi.mock('../Circles', () => ({ Circles: () => null }));
vi.mock('../LanguageSelect', () => ({ LanguageSelect: () => null }));
vi.mock('../ScrollProgress', () => ({ ScrollProgress: () => null }));
vi.mock('../Cursor', () => ({ Cursor: () => null }));
vi.mock('../Navigation', () => ({
    Navigation: () => <nav aria-label="Section navigation"><a href="#home">home</a></nav>,
}));

const SECTION_IDS = ['home', 'work', 'numbers', 'about', 'skills', 'testimonial', 'footer'];

let observedElements;
let App;

beforeEach(async () => {
    // Fresh App module (and fresh React.lazy wrappers) per test, so every
    // test sees the lazy sections load after first render - not a cached,
    // already-resolved module from an earlier test.
    vi.resetModules();
    ({ default: App } = await import('./App'));
    observedElements = [];
    window.IntersectionObserver = class {
        observe(element) {
            observedElements.push(element);
        }

        disconnect() {}
    };
    Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
    delete window.IntersectionObserver;
    delete Element.prototype.scrollIntoView;
    window.history.replaceState(null, '', '/');
});

// Below-the-fold sections are React.lazy-loaded; resolves once the last one
// (the contact section) has mounted.
const renderApp = async () => {
    const utils = render(<App />);
    await screen.findByRole('heading', { name: 'Footer heading' });
    return utils;
};

describe('App landmarks and skip link', () => {
    test('the first Tab stop is a "Skip to content" link pointing at #main', async () => {
        await renderApp();

        userEvent.tab();

        const skipLink = screen.getByRole('link', { name: 'Skip to content' });
        expect(skipLink).toHaveFocus();
        expect(skipLink).toHaveAttribute('href', '#main');
    });

    test('renders exactly one main landmark with id "main" that can receive focus', async () => {
        await renderApp();

        const mains = screen.getAllByRole('main');
        expect(mains).toHaveLength(1);
        expect(mains[0].tagName).toBe('MAIN');
        expect(mains[0]).toHaveAttribute('id', 'main');
        expect(mains[0]).toHaveAttribute('tabindex', '-1');
    });

    test('every page section renders as a <section> with its id, in order, inside main', async () => {
        const { container } = await renderApp();
        const main = screen.getByRole('main');

        const sections = Array.from(main.querySelectorAll('section'));
        expect(sections.map((section) => section.id)).toEqual(SECTION_IDS);
        SECTION_IDS.forEach((id) => {
            expect(container.querySelector(`#${id}`).tagName).toBe('SECTION');
        });
    });

    test('navigation and contentinfo landmarks sit outside main', async () => {
        await renderApp();
        const main = screen.getByRole('main');

        const navs = screen.getAllByRole('navigation');
        expect(navs.length).toBeGreaterThan(0);
        navs.forEach((nav) => expect(main).not.toContainElement(nav));

        expect(main).not.toContainElement(screen.getByRole('contentinfo'));
    });

    test('the skip link sits outside main', async () => {
        await renderApp();

        expect(screen.getByRole('main')).not.toContainElement(
            screen.getByRole('link', { name: 'Skip to content' })
        );
    });

    test('Tab order: skip link, then the navbar, then the section dot rail, then main content', async () => {
        await renderApp();
        const navbar = screen.getByRole('navigation', { name: 'Main navigation' });
        const dotRail = screen.getByRole('navigation', { name: 'Section navigation' });
        const main = screen.getByRole('main');

        userEvent.tab();
        expect(screen.getByRole('link', { name: 'Skip to content' })).toHaveFocus();

        userEvent.tab();
        expect(navbar.querySelector('a[href="#home"]')).toHaveFocus();

        // Walk through the rest of the navbar's Tab stops.
        const MAX_TAB_STOPS = 20;
        for (let i = 0; i < MAX_TAB_STOPS && navbar.contains(document.activeElement); i += 1) {
            userEvent.tab();
        }
        expect(dotRail).toContainElement(document.activeElement);

        userEvent.tab();
        expect(main).toContainElement(document.activeElement);
    });
});

describe('App lazy-loaded sections', () => {
    test('the hero renders immediately and the below-the-fold sections render once loaded', async () => {
        render(<App />);

        expect(screen.getByRole('heading', { name: 'Header heading' })).toBeInTheDocument();
        for (const name of ['Work', 'Numbers', 'About', 'Skills', 'Testimonial', 'Footer']) {
            // eslint-disable-next-line no-await-in-loop
            expect(await screen.findByRole('heading', { name: `${name} heading` })).toBeInTheDocument();
        }
    });

    test('the scroll-spy observes every section by id, including the lazily-mounted ones', async () => {
        await renderApp();

        await waitFor(() => {
            expect(observedElements.map((element) => element.id)).toEqual(SECTION_IDS);
        });
        observedElements.forEach((element) => expect(element.tagName).toBe('SECTION'));
    });

    test('a #section URL hash scrolls to that section once it has mounted', async () => {
        window.history.replaceState(null, '', '/#skills');

        await renderApp();

        await waitFor(() => {
            expect(Element.prototype.scrollIntoView).toHaveBeenCalledTimes(1);
        });
        expect(Element.prototype.scrollIntoView.mock.instances[0]).toBe(document.getElementById('skills'));
    });

    test('no hash means no programmatic scroll', async () => {
        await renderApp();

        await waitFor(() => {
            expect(observedElements).toHaveLength(SECTION_IDS.length);
        });
        expect(Element.prototype.scrollIntoView).not.toHaveBeenCalled();
    });
});
