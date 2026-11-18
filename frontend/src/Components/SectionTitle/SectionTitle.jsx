import React from "react";

// Shared section heading (About/Work/Skills/Testimonial/Footer). Renders the
// exact markup each section used to inline, so the look is unchanged:
// `.head-text` (index.css) styles the <h2>, and `.head-text span` colors the
// accent. `lead`/`accent`/`eyebrow` are already-translated strings - each
// section keeps its own t() calls. `children` replaces lead/accent for a
// heading that doesn't fit "lead + accent" (About's two-line heading).
// `id` lets the section landmark point aria-labelledby at the heading (see
// HOC/withAppWrap.js).
const ALIGN_CLASSES = {
  center: "head-text",
  left: "head-text !text-left",
};

const SectionTitle = ({ id, lead, accent, eyebrow, align = "center", children }) => (
  <>
    {eyebrow && (
      <p className="text-sm font-bold uppercase tracking-title text-black mb-3">
        {eyebrow}
      </p>
    )}
    <h2 id={id} className={ALIGN_CLASSES[align]}>
      {children ?? (
        <>
          {lead}
          {accent && (
            <>
              {" "}
              <span>{accent}</span>
            </>
          )}
        </>
      )}
    </h2>
  </>
);

export default SectionTitle;
