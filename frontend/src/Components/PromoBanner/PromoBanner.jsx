import React from "react";

// Offer banner in the site's card style: light surface with a
// secondary-light border, the round icon badge the contact links use, an
// eyebrow + heading with a green accent, a short text and one call to action.
// Used by FreeCheckOffer (free audit) and AiOffer (AI for an existing site).
// Full width of its parent: render it inside a section (e.g. Work.jsx), whose
// container already sets the page width and gutters.
//
// The <aside> is named by its heading (`titleId`). Texts are already
// translated; `action` is the button/link element.
const PromoBanner = ({ titleId, Icon, eyebrow, lead, accent, text, action }) => (
  <aside
    aria-labelledby={titleId}
    className="flex w-full items-center gap-8 rounded-xl border border-secondary-light bg-white/80 px-10 py-8 shadow-[0_8px_24px_rgba(3,3,3,0.06)] max-lg:flex-col max-lg:items-start max-lg:gap-6 max-md:px-6 max-md:py-6"
  >
    <span
      className="flex h-[75px] w-[75px] shrink-0 items-center justify-center rounded-full bg-secondary-light max-md:hidden"
      aria-hidden="true"
    >
      <Icon className="h-8 w-8 text-secondary-dark" />
    </span>
    <div className="min-w-0 flex-1 text-left">
      <p className="mb-2 text-sm font-bold uppercase tracking-title text-black">{eyebrow}</p>
      <p id={titleId} className="text-3xl font-bold leading-tight tracking-title text-black max-md:text-2xl">
        {lead} <span className="text-secondary-dark">{accent}</span>
      </p>
      <p className="p-text mt-3 max-w-2xl">{text}</p>
    </div>
    {action}
  </aside>
);

export default PromoBanner;
