import React from 'react';

// The app's one round icon-button look (testimonial prev/next, Work card
// Live/Code links, navbar hamburger/close, footer socials). A component
// rather than a shared class constant so the shape, colors and sizes cannot
// drift per call site, and so the aria-label is a required, named prop.
//
// Colors: a white disc with a secondary-dark icon (~5.06:1), swapping to the
// accent fill with the on-accent icon on hover (~4.52:1); both clear the 3:1
// floor for graphical objects (WCAG 1.4.11). The faint secondary-light ring
// keeps the disc visible on white surfaces.
//
// Sizes: md = 44px (xxxl 56px), lg = 56px (xxxl 100px) - both above the 44px
// touch target. Each caller passes its own focus-ring marker class (the
// `.app__...` hooks in the SCSS files) through `className`.
//
// `as` is a tag name or a component (e.g. framer-motion's `motion.a`); any
// other prop (href, target, onClick, aria-*, motion props) is forwarded.
const BASE_CLASSES = 'app__flex shrink-0 rounded-full border border-secondary-light bg-white p-0 text-secondary-dark cursor-pointer transition-[background-color,color] duration-base ease-standard hover:bg-secondary hover:text-text-on-accent';

const SIZE_CLASSES = {
    md: 'w-11 h-11 [&>svg]:w-6 [&>svg]:h-6 xxxl:w-14 xxxl:h-14 xxxl:[&>svg]:w-7 xxxl:[&>svg]:h-7',
    lg: 'w-14 h-14 [&>svg]:w-7 [&>svg]:h-7 xxxl:w-[100px] xxxl:h-[100px] xxxl:[&>svg]:w-10 xxxl:[&>svg]:h-10',
};

const RoundIconButton = React.forwardRef(({ as: Component = 'button', label, size = 'md', className = '', children, ...rest }, ref) => {
    const typeProps = Component === 'button' ? { type: 'button' } : {};

    return (
        <Component
            {...typeProps}
            {...rest}
            ref={ref}
            aria-label={label}
            className={`${BASE_CLASSES} ${SIZE_CLASSES[size]} ${className}`.trim()}
        >
            {children}
        </Component>
    );
});

export default RoundIconButton;
