import React from 'react';
import {Circles} from '../Components/Circles';

// Full-bleed background / constrained content split (Round 6 follow-up to the
// 1440px content cap). Before this, `.app__container` alone carried BOTH the
// section's id/background-color className AND the max-w-[1440px] mx-auto cap,
// so a colored section's background (e.g. Footer's old `bg-secondary`) was
// clipped to the same 1440px box as its content instead of spanning the full
// viewport edge-to-edge. Now split into two nested elements:
// - OUTER (`.app__section`): carries the section's id (anchor-scroll target,
//   e.g. Header.scss's `#home`) and any background-color classNames passed
//   into withAppWrap. Every section (Header/About/Skills/Work/Testimonial/
//   Footer) currently passes only its own scoped SCSS hook class (e.g.
//   `home-container`/`work-container`/`footer-container`), none of which set
//   a background - Footer's contact section reverted from a `bg-secondary`
//   background-color className back to this same hook-class convention once
//   its background became transparent (see Footer.jsx/Footer.scss). `w-full`
//   with no max-width so a background (if a future section passes one) would
//   still fill the full viewport width regardless of the 1440px cap below.
// - INNER (`.app__container`): keeps the pre-existing max-w-[1440px] mx-auto
//   cap + `relative` (Circles' positioning root) + the new responsive
//   horizontal padding, and is what actually renders Circles + the section's
//   content. Applying this split uniformly to every section (not just
//   Footer) keeps withAppWrap's behavior consistent - sections with no
//   background color simply show no visible change from the outer element,
//   but now uniformly get the same responsive content padding/gutter.
// The outer element is a <section> (not a <div>) so each page section is a
// real document-structure element inside App.jsx's <main>. When a section
// passes `headingId` (the id its SectionTitle puts on the <h2>), the
// <section> gets aria-labelledby pointing at it, which names it and makes it
// a "region" landmark. Without one (Header/hero) it stays unnamed.
const withAppWrap = (Component, idName, classNames, circlesClassNames, headingId) => function HOC(props) {
    return (
        <section id={idName} aria-labelledby={headingId} className={`app__section w-full ${classNames ? classNames: ''}`}>
            <div className="app__container">
                <Circles classNames={circlesClassNames}/>
                <div className="app__wrapper app__flex">
                    <Component {...props}/>
                    {/* <div className="copyright"
                    >
                        <p className="p-text">
                            {new Date().getFullYear()} Bohdan
                        </p>
                    </div> */}
                </div>
            </div>
        </section>
    );
}

export default withAppWrap;