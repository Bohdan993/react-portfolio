// framer-motion transitions take a JS easing array, not a CSS custom property,
// so this mirrors `--ease-emphasis` (cubic-bezier(0.22, 1, 0.36, 1)) from
// src/index.css. Keep the two in sync; motion.test.js enforces it.
export const EASE_EMPHASIS = [0.22, 1, 0.36, 1];
