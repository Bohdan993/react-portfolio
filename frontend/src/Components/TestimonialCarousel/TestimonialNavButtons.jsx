import React from 'react';
import { HiChevronLeft, HiChevronRight } from 'react-icons/hi';

// Extracted verbatim out of TestimonialCarousel.jsx (same classNames, icons,
// aria-labels, and `.app__testimonial-nav-btn` focus-ring convention) so it
// can be rendered next to Testimonial.jsx's own <h2> heading instead of below
// the card row - purely a change of position, not appearance. Reuses
// Testimonial.jsx's own `.app__testimonial-nav-btn` class (defined in
// Testimonial.scss, imported globally by Testimonial.jsx) so the focus-ring
// treatment stays byte-for-byte identical to the rest of the app's shared
// `_focus.scss` mixin convention rather than introducing a third focus style.
//
// `total`/`handlePrev`/`handleNext` come from `useTestimonialCarousel` -
// callers render this only when `total > 1` (mirrors the previous inline
// guard in TestimonialCarousel.jsx and the sparse-dataset handling documented
// there), so this component itself renders unconditionally once mounted.
const TestimonialNavButtons = ({ handlePrev, handleNext }) => (
    <div className="app__flex flex-row">
        <button
            type="button"
            className="app__testimonial-nav-btn app__flex w-[50px] h-[50px] rounded-full bg-white border-none cursor-pointer m-4 transition-[background-color] duration-base ease-standard hover:bg-secondary [&>svg]:w-6 [&>svg]:h-6 [&>svg]:text-secondary hover:[&>svg]:text-text-on-accent min-[2000px]:w-[100px] min-[2000px]:h-[100px] min-[2000px]:[&>svg]:w-10 min-[2000px]:[&>svg]:h-10"
            aria-label="Previous testimonial"
            onClick={handlePrev}
        >
            <HiChevronLeft />
        </button>
        <button
            type="button"
            className="app__testimonial-nav-btn app__flex w-[50px] h-[50px] rounded-full bg-white border-none cursor-pointer m-4 transition-[background-color] duration-base ease-standard hover:bg-secondary [&>svg]:w-6 [&>svg]:h-6 [&>svg]:text-secondary hover:[&>svg]:text-text-on-accent min-[2000px]:w-[100px] min-[2000px]:h-[100px] min-[2000px]:[&>svg]:w-10 min-[2000px]:[&>svg]:h-10"
            aria-label="Next testimonial"
            onClick={handleNext}
        >
            <HiChevronRight />
        </button>
    </div>
);

export default TestimonialNavButtons;
