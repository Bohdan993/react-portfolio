/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}', './public/index.html'],
  theme: {
    extend: {
      // Every value below references the CSS custom property defined in
      // src/index.css's :root block (never a hardcoded hex/px/ms value) so
      // Tailwind utility classes stay in sync automatically if a token's
      // value changes in index.css. See index.css for the source of truth
      // + Figma-alignment provenance comments on each token.
      colors: {
        primary: 'var(--primary-color)',
        'surface-secondary': 'var(--surface-secondary)',
        secondary: 'var(--secondary-color)',
        'secondary-light': 'var(--secondary-color-light)',
        'secondary-dark': 'var(--secondary-color-dark)',
        'secondary-hover': 'var(--secondary-color-hover)',
        black: 'var(--black-color)',
        'black-500': 'var(--black-500-color)',
        lightGray: 'var(--lightGray-color)',
        gray: 'var(--gray-color)',
        brown: 'var(--brown-color)',
        white: 'var(--white-color)',
        danger: 'var(--color-danger)',
        'focus-ring': 'var(--focus-ring-color)',
        'focus-ring-halo': 'var(--focus-ring-halo)',
        'surface-glass': 'var(--surface-glass)',
        'border-glass': 'var(--border-glass)',
        'text-on-accent': 'var(--text-on-accent)',
      },
      borderRadius: {
        sm: 'var(--radius-sm)',
        md: 'var(--radius-md)',
        lg: 'var(--radius-lg)',
        xl: 'var(--radius-xl)',
        full: 'var(--radius-full)',
      },
      boxShadow: {
        hover: 'var(--shadow-hover)',
        overlay: 'var(--shadow-overlay)',
      },
      // No established fontSize<->lineHeight pairing exists in index.css --
      // the two line-height tokens (tight/body) are applied contextually
      // per-element, not tied to a specific font-size step. Kept as
      // independent scales rather than forcing fontSize/lineHeight tuples.
      fontSize: {
        xs: 'var(--font-size-xs)',
        sm: 'var(--font-size-sm)',
        base: 'var(--font-size-base)',
        md: 'var(--font-size-md)',
        lg: 'var(--font-size-lg)',
        xl: 'var(--font-size-xl)',
        xxl: 'var(--font-size-xxl)',
        '2xl': 'var(--font-size-2xl)',
        '3xl': 'var(--font-size-3xl)',
        hero: 'var(--font-size-hero)',
      },
      lineHeight: {
        tight: 'var(--line-height-tight)',
        body: 'var(--line-height-body)',
      },
      letterSpacing: {
        hero: 'var(--tracking-hero)',
        title: 'var(--tracking-title)',
        none: 'var(--tracking-none)',
      },
      // Custom named keys (not Tailwind's numeric duration-* scale) since
      // these reference CSS time values (e.g. 0.3s) via var(), not the
      // unitless-ms convention Tailwind's own scale expects.
      transitionDuration: {
        fast: 'var(--duration-fast)',
        base: 'var(--duration-base)',
        slow: 'var(--duration-slow)',
        'cursor-lag': 'var(--duration-cursor-lag)',
      },
      transitionTimingFunction: {
        standard: 'var(--ease-standard)',
        emphasis: 'var(--ease-emphasis)',
      },
      // Card/button hover lift distances (translateY use, e.g.
      // hover:-translate-y-lift-sm) - not a native Tailwind category, mapped
      // under spacing so it's usable in translate/inset/margin utilities.
      spacing: {
        'lift-sm': 'var(--lift-sm)',
        'lift-md': 'var(--lift-md)',
        navbar: 'var(--navbar-height)',
      },
      fontFamily: {
        base: 'var(--font-base)',
      },
    },
  },
  plugins: [],
}
