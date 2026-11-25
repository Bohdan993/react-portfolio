import { urlFor } from "../../Api/sanity";

// One sized URL for a Sanity image. `format` is optional: omitted, the URL
// keeps urlFor's `auto=format` default (the CDN picks the best format for the
// requesting browser); passed (e.g. 'webp'), it pins that format.
export const buildUrl = (image, width, format) => {
    const sized = urlFor(image).width(width);
    return (format ? sized.format(format) : sized).url();
};

// Builds a `srcset` string ("<url> 400w, <url> 800w") for one Sanity image.
const buildSrcSet = (image, widths, format) =>
    widths.map((width) => `${buildUrl(image, width, format)} ${width}w`).join(", ");

export default buildSrcSet;
