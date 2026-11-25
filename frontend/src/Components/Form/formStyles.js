// One look for every form on the site (the contact form in Footer.jsx and the
// site audit dialog in Components/SiteCheck): a visible label above each
// field, the same bordered field, the same error chip.

export const LABEL_CLASS = "text-base font-bold text-black";

// Label above its field.
export const FIELD_GROUP_CLASS = "flex flex-col gap-2";

// Gray placeholder, secondary-dark border and focus ring all clear AA
// contrast on the white field (see Footer.test.js).
export const FIELD_CLASS =
  "p-text w-full p-[0.95rem] border rounded-md font-base text-black outline-hidden focus:border-focus-ring focus:ring-2 focus:ring-focus-ring transition-shadow border-secondary-dark bg-white/90 placeholder:text-gray aria-invalid:border-danger";

// Large bold red on a white chip: the red only needs 3:1 at this size and
// measures ~3.8:1 on white, whatever is behind the form.
export const ERROR_CLASS =
  "inline-block bg-white text-danger font-bold text-lg leading-tight rounded-md px-3 py-2";
