import React from "react";

import buildSrcSet, { buildUrl } from "./buildSrcSet";

// Responsive Sanity image: a WebP <source> first, then an <img> that falls
// back to the original/auto format.
//
//   - The <source type="image/webp"> comes first and carries a `type` so a
//     browser that can't decode WebP skips it without downloading anything
//     and moves on to the <img>, which every browser understands.
//   - `pictureClassName` defaults to "contents" (display: contents) so the
//     <picture> wrapper generates no box of its own. Callers size the <img>
//     with percentages / h-full / object-cover relative to the <img>'s
//     grandparent, exactly as they did with a bare <img>; an unstyled
//     <picture> is an inline box and would break that.
//   - `loading` has no default on purpose: callers decide. Below-the-fold
//     images should pass loading="lazy"; above-the-fold / LCP images must
//     NOT (lazy-loading the LCP image delays it) and may add
//     fetchPriority="high". `fetchPriority` is written as the lowercase
//     `fetchpriority` attribute because React 17 doesn't know the camelCase
//     prop (same reason Header.jsx writes it lowercase).
//   - `alt` is required by convention: content images need a meaningful
//     description; pass alt="" only for purely decorative images.
//   - The plain `src` is the middle width, a sensible pick for the (rare)
//     browser that ignores srcset.
//
// Renders nothing without an `image`, so call sites keep their own
// "no image" fallbacks.
const DEFAULT_WIDTHS = [400, 800, 1200];

const Picture = ({
  image,
  alt,
  widths = DEFAULT_WIDTHS,
  sizes,
  className,
  pictureClassName = "contents",
  decoding = "async",
  fetchPriority,
  ...imgProps
}) => {
  if (!image) return null;

  const fallbackWidth = widths[Math.floor(widths.length / 2)];
  const priorityProps = fetchPriority ? { fetchpriority: fetchPriority } : {};

  return (
    <picture className={pictureClassName}>
      <source type="image/webp" srcSet={buildSrcSet(image, widths, "webp")} sizes={sizes} />
      <img
        src={buildUrl(image, fallbackWidth)}
        srcSet={buildSrcSet(image, widths)}
        sizes={sizes}
        alt={alt}
        className={className}
        decoding={decoding}
        {...priorityProps}
        {...imgProps}
      />
    </picture>
  );
};

export default Picture;
