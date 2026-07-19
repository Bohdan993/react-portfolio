import { useEffect, useState } from 'react';
import { ErrorBoundary } from '../ErrorBoundary';
import './App.scss';

import { About } from '../../Container/About';
import { Footer} from '../../Container/Footer';
import { Header } from '../../Container/Header';
import { Skills } from '../../Container/Skills';
import { Testimonial } from '../../Container/Testimonial';
import { Work } from '../../Container/Work';
import { Navbar } from '../Navbar';
import { SocialMedia } from '../SocialMedia';
import { Navigation } from '../Navigation';
import { createTheme, ThemeProvider } from '@material-ui/core';

// Must match the idName passed to each Container's withAppWrap(...) call.
const SECTION_IDS = ['home', 'about', 'work', 'skills', 'testimonial', 'footer'];

const theme = createTheme({
  typography: {
      fontFamily: ['Futura PT', 'sans-serif'].join(','),
      fontSize: 16
  }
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
        <div className="app">
          <SocialMedia/>
          <Navigation active={activeSection}/>
          <Navbar></Navbar>
          <Header></Header>
          <Work></Work>
          <About></About>
          <Skills></Skills>
          <Testimonial></Testimonial>
          <Footer></Footer>
        </div>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
