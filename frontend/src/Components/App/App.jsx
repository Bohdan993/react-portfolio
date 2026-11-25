import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ErrorBoundary } from '../ErrorBoundary';

import { Header } from '../../Container/Header';
import { Navbar } from '../Navbar';
import { Navigation } from '../Navigation';
import { ScrollProgress } from '../ScrollProgress';
import { Cursor } from '../Cursor';
import { SiteFooter } from '../SiteFooter';
import { SiteCheckProvider } from '../SiteCheck';
import { MotionConfig } from 'framer-motion';

// Must match the idName passed to each Container's withAppWrap(...) call, AND
// the actual JSX render order below (Header -> Work -> Numbers -> About -> Skills ->
// Testimonial -> Footer). Round 4b fix: this previously read
// 'home, about, work, ...', out of step with the real render order, which fed
// Navigation.jsx's scroll-spy dots a non-monotonic sequence.
const SECTION_IDS = ['home', 'work', 'numbers', 'about', 'skills', 'testimonial', 'footer'];

// Below-the-fold sections are code-split out of the initial bundle (the hero,
// Header, stays eager): they - and the Sanity client only they use - load
// right after first render instead of blocking it. Each Container exports a
// named component, so map it onto the `default` React.lazy expects.
const lazySection = (load, exportName) => lazy(() => load().then((module) => ({ default: module[exportName] })));
const Work = lazySection(() => import('../../Container/Work'), 'Work');
const FreeCheckOffer = lazySection(() => import('../FreeCheckOffer'), 'FreeCheckOffer');
const AiOffer = lazySection(() => import('../AiOffer'), 'AiOffer');
const Numbers = lazySection(() => import('../../Container/Numbers'), 'Numbers');
const About = lazySection(() => import('../../Container/About'), 'About');
const Skills = lazySection(() => import('../../Container/Skills'), 'Skills');
const Testimonial = lazySection(() => import('../../Container/Testimonial'), 'Testimonial');
const Footer = lazySection(() => import('../../Container/Footer'), 'Footer');

function App() {
  const { t } = useTranslation();
  const [activeSection, setActiveSection] = useState(SECTION_IDS[0]);
  const mainRef = useRef(null);

  useEffect(() => {
    // rootMargin collapses the observed viewport to a thin horizontal line
    // through its vertical center, so exactly one section is "intersecting"
    // at any scroll position - avoids flicker at section boundaries.
    const observer = new IntersectionObserver(
      (entries) => {
        const mostVisible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];

        if (mostVisible) {
          setActiveSection(mostVisible.target.id);
        }
      },
      {
        threshold: [0, 0.25, 0.5, 0.75, 1],
        rootMargin: '-50% 0px -50% 0px',
      }
    );

    // The below-the-fold sections are lazy-loaded (see lazySection above), so
    // they mount after this effect first runs: observe each section as it
    // appears. A #section URL hash can't be honoured by the browser before
    // its target exists, so scroll to it once, when it mounts - unless the
    // browser already moved the page (e.g. restored a scroll position).
    const observedSections = new Set();
    const hashTargetId = window.location.hash.slice(1);
    let isHashTargetPending = SECTION_IDS.includes(hashTargetId) && !document.getElementById(hashTargetId);

    const observeMountedSections = () => {
      SECTION_IDS
        .map((id) => document.getElementById(id))
        .filter((section) => section && !observedSections.has(section))
        .forEach((section) => {
          observedSections.add(section);
          observer.observe(section);
        });

      const hashTarget = isHashTargetPending && document.getElementById(hashTargetId);
      if (hashTarget) {
        isHashTargetPending = false;
        if (window.scrollY === 0) {
          hashTarget.scrollIntoView();
        }
      }
    };

    observeMountedSections();
    const mutationObserver = new MutationObserver(observeMountedSections);
    mutationObserver.observe(mainRef.current, { childList: true });

    return () => {
      observer.disconnect();
      mutationObserver.disconnect();
    };
  }, []);

  return (
    <ErrorBoundary>
      {/* Round 4a: framer-motion v6 (v6.2.8+) ships MotionConfig's
          `reducedMotion="user"` - it reads prefers-reduced-motion itself via
          useReducedMotion(), so every motion/whileInView prop below is
          automatically neutralized for users who request reduced motion,
          with no per-component matchMedia plumbing needed. */}
      <MotionConfig reducedMotion="user">
        {/* Tailwind migration (final step) - was the App.scss `.app` class
            (background-color/font-family/overflow), this file's only
            consumer of it. */}
        <div className="bg-primary font-base overflow-hidden">
          {/* Renders the one "Order a site audit" dialog (after the page
              content) and lets the hero button and the free-check banner
              open it. */}
          <SiteCheckProvider>
          {/* Skip link (WCAG 2.4.1): first focusable element, hidden until
              focused, then pinned above the fixed Navbar/dot-rail/Cursor
              (z-20). Its focus ring mirrors styles/_focus.scss's mixin via
              the same tokens. */}
          <a
            href="#main"
            className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-30 focus:px-4 focus:py-2 focus:rounded-md focus:bg-white focus:text-black focus:text-base focus:font-bold focus:outline-(length:--focus-ring-width) focus:outline-focus-ring focus:outline-offset-(--focus-ring-offset) focus:shadow-[0_0_0_var(--focus-ring-offset)_var(--focus-ring-halo)]"
          >
            {t('a11y.skip_to_content', 'Skip to content')}
          </a>
          <ScrollProgress/>
          <Cursor/>
          <Navbar active={activeSection}></Navbar>
          {/* The section dot rail is a secondary navigation, so it follows
              the Navbar in Tab order; before main, so the skip link bypasses
              it too. Both are position: fixed with their own z-index, so
              DOM order doesn't change the layout. */}
          <Navigation active={activeSection}/>
          {/* tabIndex -1 lets the skip link move focus here in every
              browser; main is not a control, so no focus ring around the
              whole page. */}
          <main id="main" ref={mainRef} tabIndex={-1} className="focus:outline-none">
            <Header></Header>
            <Suspense fallback={<div className="min-h-screen"/>}>
              <Work></Work>
              {/* Free site check offer: a banner between sections, not a
                  section itself (no id, not in SECTION_IDS). */}
              <FreeCheckOffer/>
              <Numbers></Numbers>
              <About></About>
              <Skills></Skills>
              {/* AI offer banner, like the free check one above. */}
              <AiOffer/>
              <Testimonial></Testimonial>
              <Footer></Footer>
            </Suspense>
          </main>
          <SiteFooter/>
          </SiteCheckProvider>
        </div>
      </MotionConfig>
    </ErrorBoundary>
  );
}

export default App;
