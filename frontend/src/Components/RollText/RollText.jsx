import React from "react";

// Button label that rolls on hover: the label slides up and out while an
// identical copy slides in from below (styles: `.roll-text` in index.css,
// triggered by a `.btn-roll` ancestor). The copy is a real, aria-hidden span
// rather than a `content: attr(...)` pseudo-element, because generated
// content is part of a button's accessible name and would repeat the label.
const RollText = ({ children }) => (
  <span className="roll-text">
    <span className="roll-text__line">{children}</span>
    <span className="roll-text__line roll-text__line--next" aria-hidden="true">
      {children}
    </span>
  </span>
);

export default RollText;
