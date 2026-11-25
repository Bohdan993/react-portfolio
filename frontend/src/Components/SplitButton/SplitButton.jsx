import React, { forwardRef } from "react";
import { HiArrowRight } from "react-icons/hi";

import { RollText } from "../RollText";

// The site's split CTA: green label segment + dark-green icon segment, with
// the rolling-label hover (.btn-roll in index.css), a hover shadow, a 1px
// press, and no effect while `aria-disabled`. Same look as the hero's
// "Let's talk".
//
// `as` renders a link instead (`as="a" href=...`); other props are forwarded.
// The icon is decorative, so the accessible name is the label.
const BASE_CLASSES =
  "btn-roll inline-flex justify-center text-center cursor-pointer no-underline font-bold transition-shadow duration-base ease-standard hover:shadow-hover active:translate-y-px aria-disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:hover:shadow-none aria-disabled:active:translate-y-0";

const SplitButton = forwardRef(
  ({ as: Component = "button", icon: Icon = HiArrowRight, className = "", children, ...rest }, ref) => {
    const typeProps = Component === "button" && !rest.type ? { type: "button" } : {};

    return (
      <Component ref={ref} {...typeProps} {...rest} className={`${BASE_CLASSES} ${className}`.trim()}>
        <span className="inline-flex flex-1 items-center justify-center text-base py-[0.9rem] px-7 bg-secondary text-text-on-accent rounded-tl-md rounded-bl-md">
          <RollText>{children}</RollText>
        </span>
        <span
          className="btn-roll__icon inline-flex items-center justify-center text-base py-[0.9rem] px-4 bg-secondary-dark text-white rounded-tr-md rounded-br-md [&>svg]:w-[1em] [&>svg]:h-[1em]"
          aria-hidden="true"
        >
          <Icon />
        </span>
      </Component>
    );
  },
);

export default SplitButton;
