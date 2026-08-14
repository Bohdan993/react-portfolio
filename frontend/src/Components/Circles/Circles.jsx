import React from 'react';

// Tailwind migration (step 8a) - every Container (Header/Work/About/Skills/
// Testimonial) is OUT OF SCOPE for this pass and keeps passing the same
// semantic string triples it always has (e.g. ['circle-1', 'circle-position-3',
// 'circle-type-1']) into this component's `classNames` prop - that call-site
// contract can't change here. So instead of a shared Circles.scss the
// Container strings used to resolve against, each semantic token is now
// looked up in this map and resolved to the equivalent Tailwind utility
// string, entirely inside this component. Keys are unique across all three
// token families (size/position/gradient-type), so one flat map covers all
// of them regardless of a token's position within a given triple.
const CIRCLE_CLASS_MAP = {
    // Size (was .circle-N width/height)
    'circle-1': 'w-[300px] h-[300px]',
    'circle-2': 'w-[175px] h-[175px]',
    'circle-3': 'w-[80px] h-[80px]',
    'circle-4': 'w-[40px] h-[40px]',
    'circle-5': 'w-[245px] h-[245px]',

    // Gradient + opacity (was .circle-type-N). Figma Green ramp (600 -> 200,
    // saturated -> light), replacing the old unverified #0cd448-based stops.
    // #009951/#14ae5c match --secondary-color-hover/--secondary-color in
    // index.css; the remaining 3 lighter stops (#85e0a3, #aff4c6, #cff7d3)
    // are decorative-only blur-shape gradient stops with no UI/text usage
    // elsewhere, so - consistent with that earlier design-audit decision -
    // they stay inline hex via Tailwind's arbitrary-value gradient syntax
    // rather than being forced into new index.css tokens for a single
    // decorative consumer.
    'circle-type-1': 'bg-[linear-gradient(to_right_top,#009951,#14ae5c,#85e0a3,#aff4c6,#cff7d3)] opacity-[0.53]',
    'circle-type-2': 'bg-[linear-gradient(to_left,#009951,#14ae5c,#85e0a3,#aff4c6,#cff7d3)] opacity-[0.28]',
    'circle-type-3': 'bg-[linear-gradient(to_right_bottom,#009951,#14ae5c,#85e0a3,#aff4c6,#cff7d3)] opacity-[0.35]',
    'circle-type-4': 'bg-[linear-gradient(to_bottom,#009951,#14ae5c,#85e0a3,#aff4c6,#cff7d3)] opacity-[0.53]',
    'circle-type-5': 'bg-[linear-gradient(to_top,#009951,#14ae5c,#85e0a3,#aff4c6,#cff7d3)] opacity-[0.84]',

    // Position (was .circle-position-N left/top)
    'circle-position-1': 'left-[10%] top-[15%]',
    'circle-position-2': 'left-[22%] top-[68%]',
    'circle-position-3': 'left-[84%] top-[35%]',
    'circle-position-4': 'left-[54%] top-[52%]',
    'circle-position-5': 'left-[57%] top-[19%]',
    'circle-position-6': 'left-[12%] top-[75%]',
    'circle-position-7': 'left-[88%] top-[82%]',
    'circle-position-8': 'left-[33%] top-[41%]',
    'circle-position-9': 'left-[57%] top-[19%]',
    'circle-position-10': 'left-[81%] top-[7%]',
};

const Circles = ({classNames = []}) => {
    return (
        <div className="circles absolute w-full h-full z-0">
            {
                classNames.map(c=> {
                    const resolvedClasses = c.map(token => CIRCLE_CLASS_MAP[token] || '').join(' ');
                    return (
                        <div key={c.join(' ')} className={`circle absolute rounded-full ${resolvedClasses}`}></div>
                    )
                })
            }

        </div>
    );
};

export default Circles;
