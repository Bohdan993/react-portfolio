import React from 'react';
import { HiChevronLeft, HiChevronRight } from 'react-icons/hi';
import { useTranslation } from 'react-i18next';
import { RoundIconButton } from '../RoundIconButton';

// Extracted verbatim out of TestimonialCarousel.jsx (same classNames, icons,
// aria-labels, and `.app__testimonial-nav-btn` focus-ring convention) so it
// can be rendered next to Testimonial.jsx's own <h2> heading instead of below
// the card row - purely a change of position, not appearance. Reuses
// Testimonial.jsx's own `.app__testimonial-nav-btn` class (defined in
// Testimonial.scss, imported globally by Testimonial.jsx) so the focus-ring
// treatment stays byte-for-byte identical to the rest of the app's shared
// `_focus.scss` mixin convention rather than introducing a third focus style.
//
// Button-theme audit (live user feedback pass): deliberately NOT given
// Header.jsx CTA's hover-lift+shadow+active-press treatment. These circular
// prev/next controls belong to this app's OWN established "icon-button"
// family (same circular shape + fill-color-swap-on-hover convention as
// Navbar.jsx's hamburger open/close buttons) - a consistent secondary
// pattern used identically everywhere a small icon-only control appears,
// distinct from the pill/rectangular CTA-button pattern (Header CTA, Footer
// submit). Slapping a lift+shadow onto only this one icon-button instance
// (and not Navbar's) would break that existing family's consistency rather
// than serve it - if this pattern ever gets a press/lift treatment, it should
// land on the whole icon-button family at once, not piecemeal here.
//
// `total`/`handlePrev`/`handleNext` come from `useTestimonialCarousel` -
// callers render this only when `total > 1` (mirrors the previous inline
// guard in TestimonialCarousel.jsx and the sparse-dataset handling documented
// there), so this component itself renders unconditionally once mounted.
// `controls` is the id of the carousel region the buttons operate (rendered
// elsewhere in the tree), exposed to assistive tech via aria-controls.
const TestimonialNavButtons = ({ handlePrev, handleNext, controls }) => {
    const { t } = useTranslation();

    return (
        <div className="app__flex flex-row">
            <RoundIconButton
                size="lg"
                className="app__testimonial-nav-btn m-4 sm:my-0"
                label={t('a11y.previous_testimonial', 'Previous testimonial')}
                aria-controls={controls}
                onClick={handlePrev}
            >
                <HiChevronLeft aria-hidden="true" />
            </RoundIconButton>
            <RoundIconButton
                size="lg"
                className="app__testimonial-nav-btn m-4 sm:my-0"
                label={t('a11y.next_testimonial', 'Next testimonial')}
                aria-controls={controls}
                onClick={handleNext}
            >
                <HiChevronRight aria-hidden="true" />
            </RoundIconButton>
        </div>
    );
};

export default TestimonialNavButtons;
