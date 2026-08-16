import { useEffect, useState } from 'react';
import { ErrorBoundary } from '../ErrorBoundary';

import { About } from '../../Container/About';
import { Footer} from '../../Container/Footer';
import { Header } from '../../Container/Header';
import { Skills } from '../../Container/Skills';
import { Testimonial } from '../../Container/Testimonial';
import { Work } from '../../Container/Work';
import { Navbar } from '../Navbar';
import { SocialMedia } from '../SocialMedia';
import { Navigation } from '../Navigation';
import { ScrollProgress } from '../ScrollProgress';
import { Cursor } from '../Cursor';
import { SiteFooter } from '../SiteFooter';
import { createTheme, ThemeProvider } from '@material-ui/core';
import { MotionConfig } from 'framer-motion';

// Must match the idName passed to each Container's withAppWrap(...) call, AND
// the actual JSX render order below (Header -> Work -> About -> Skills ->
// Testimonial -> Footer). Round 4b fix: this previously read
// 'home, about, work, ...', out of step with the real render order, which fed
// Navigation.jsx's scroll-spy dots a non-monotonic sequence.
const SECTION_IDS = ['home', 'work', 'about', 'skills', 'testimonial', 'footer'];

const theme = createTheme({
  typography: {
      fontFamily: ['DM Sans Variable', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'Helvetica', 'Arial', 'sans-serif'].join(','),
      fontSize: 16
  },
  overrides: {
      MuiButton: {
          root: {
              // ButtonBase.js sets `outline: 0` directly on `.MuiButtonBase-root`
              // (specificity 0,1,0). A plain `&.Mui-focusVisible` override here only
              // reaches 0,2,0 (`.MuiButton-root.Mui-focusVisible`), which in practice
              // still loses to the ButtonBase reset. Chaining `.MuiButtonBase-root`
              // into the selector pushes this to 0,3,0 so it wins on specificity
              // alone, regardless of JSS sheet injection order.
              '&.MuiButtonBase-root.Mui-focusVisible': {
                  outline: 'var(--focus-ring-width) solid var(--focus-ring-color)',
                  outlineOffset: 'var(--focus-ring-offset)',
                  boxShadow: '0 0 0 var(--focus-ring-offset) var(--focus-ring-halo)',
              },
          },
      },
      MuiListItem: {
          button: {
              '&.Mui-focusVisible': {
                  outline: 'var(--focus-ring-width) solid var(--focus-ring-color)',
                  outlineOffset: 'var(--focus-ring-offset)',
                  boxShadow: '0 0 0 var(--focus-ring-offset) var(--focus-ring-halo)',
              },
          },
      },
  },
});

function App() {
  const [activeSection, setActiveSection] = useState(SECTION_IDS[0]);

  useEffect(() => {
    const sections = SECTION_IDS
      .map((id) => document.getElementById(id))
      .filter(Boolean);

    if (sections.length === 0) {
      return undefined;
    }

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

    sections.forEach((section) => observer.observe(section));

    return () => observer.disconnect();
  }, []);

  return (
    <ErrorBoundary>
      <ThemeProvider theme={theme}>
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
            <ScrollProgress/>
            <Cursor/>
            <SocialMedia/>
            <Navigation active={activeSection}/>
            <Navbar active={activeSection}></Navbar>
            <Header></Header>
            <Work></Work>
            <About></About>
            <Skills></Skills>
            <Testimonial></Testimonial>
            <Footer></Footer>
            <SiteFooter/>
          </div>
        </MotionConfig>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
