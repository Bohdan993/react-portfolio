# Design System Reference

*CRA/Sanity stack profile — design tokens, typography, components, and compliance notes.*

## Source

Cataloged from Figma: "Simple Design System (Community)" (fileKey `xlFBaVjRNxhYz9UOvexEHp`), via the `figma-bridge` MCP server. This is a reference system for this project — not necessarily the exact system the current app was originally built from. The compliance audit in this session found meaningful divergence; see section 7 below.

## Design Tokens (Variables)

Two-tier Primitive → Semantic structure, 6 variable collections:

### Color Primitives (mode: Value)

Ramps 100–1000 for Brand, Blue, Gray, Green, Pink, Red, Slate, Yellow, Black, White.

#### Key Finding: Brand ≠ Distinctive Accent

**The "Brand" color primitive is byte-identical to "Gray"** — it is a neutral placeholder slot in this Figma community template, NOT a distinctive accent hue. Resolved via semantic aliases: `Background/Brand/Default` → `Brand/800 #2c2c2c` (light mode, near-black), `Background/Brand/Hover` → `Brand/900 #1e1e1e` (darker neutral). The template's default "brand button" is a neutral near-black button, not colorful. Anyone using this file should NOT assume "Brand" means "the site's accent color."

**Accent Color Decision:** This project adopted **Green** as the site's accent family (because it's a genuine saturated token family in the system, and closely matches the pre-existing site accent `#0cd448`, preserving brand identity while gaining exact token values). Mapping: accent default = `Green/500 #14ae5c`, hover = `Green/600 #009951`, active/pressed = `Green/700 #008043`.

#### Full Primitive Ramps

| Scale | Brand | Blue | Gray | Green | Pink | Red | Slate | Yellow | Black | White |
|-------|-------|------|------|-------|------|-----|-------|--------|-------|-------|
| 100 | #f5f5f5 | #f1f6fd | #f5f5f5 | #ebffee | #fcf1fd | #fee9e7 | #f3f3f3 | #fffbeb | rgba(12,12,13,0.05) | rgba(255,255,255,1.0) |
| 200 | #e6e6e6 | #e1ebfa | #e6e6e6 | #cff7d3 | #fae1fa | #fdd3d0 | #e3e3e3 | #fff1c2 | rgba(12,12,13,0.10) | — |
| 300 | #d9d9d9 | #c0d4f5 | #d9d9d9 | #aff4c6 | #f5c0ef | — | #cdcdcd | #ffe8a3 | rgba(12,12,13,0.20) | — |
| 400 | #b3b3b3 | #9ebef1 | #b3b3b3 | #85e0a3 | #f19edc | — | #b2b2b2 | #e8b931 | rgba(12,12,13,0.40) | — |
| 500 | #757575 | #3f81ea | #757575 | #14ae5c | #ea3fb8 | #ec221f | #949494 | #e5a000 | rgba(12,12,13,0.70) | — |
| 600 | #444444 | #3271d7 | — | #009951 | #d732a8 | #c00f0c | #767676 | #bf6a02 | rgba(12,12,13,0.80) | — |
| 700 | #383838 | #2a61ba | — | #008043 | #ba2a92 | #900b09 | #5a5a5a | #975102 | rgba(12,12,13,0.85) | — |
| 800 | #2c2c2c | #224a8a | #2c2c2c | #02542d | #8a226f | #690807 | #434343 | #682d03 | rgba(12,12,13,0.90) | — |
| 900 | #1e1e1e | #183057 | #1e1e1e | #024023 | #57184a | — | #303030 | #522504 | rgba(12,12,13,0.95) | — |
| 1000 | #111111 | #15253f | #111111 | #062d1b | #3f1536 | — | #242424 | #401b01 | rgba(12,12,13,1.0) | — |

**Note:** Black/White ramps are alpha-only overlays (base RGB 12,12,13 and 255,255,255 respectively, increasing opacity across the scale).

#### Resolved Semantic Tokens (Light Mode)

Extracted from the `Color` collection's semantic aliases — the actual values to apply in light-mode interfaces:

| Token | Value | Purpose |
|-------|-------|---------|
| `Background/Default/Default` | #ffffff | Page base background |
| `Background/Default/Secondary` | #f5f5f5 (Gray/100) | Card/secondary surface tint |
| `Background/Default/Tertiary` | #d9d9d9 (Gray/300) | Tertiary surface |
| `Text/Default/Default` | #1e1e1e (Gray/900) | Primary text color |
| `Text/Neutral/Secondary` | #5a5a5a (Slate/700) | Secondary text, reduced prominence |
| `Border/Default/Default` | #d9d9d9 (Gray/300) | Default borders |
| `Border/Neutral/Default` | #303030 (Slate/900) | Neutral/emphasis borders |

**Correction:** Page background is pure white (`#ffffff`), not Gray/100. Gray/100 is reserved for card/secondary surfaces.

### Color (semantic; modes: SDS Light / SDS Dark)

Namespaces: `Background/*`, `Text/*`, `Border/*`, `Icon/*` × intents (Default, Neutral, Brand, Positive, Warning, Danger, Disabled) × states (Default/Hover/Secondary/Tertiary).

Nearly all values are `VARIABLE_ALIAS` references into Color Primitives (full chains, no hardcoded hex) except utility overlays (`Background/Utilities/Scrim`, `Blanket`, `Overlay`) which hardcode raw rgba for both modes.

### Typography Primitives (mode: Default)

| Primitive | Value |
|-----------|-------|
| Family Sans | Inter |
| Family Serif | Noto Serif |
| Family Mono | Roboto Mono |
| Scale 01–10 (px) | 12, 14, 16, 20, 24, 32, 40, 48, 64, 72 |
| Weight Thin–Black | 100, 200, 300, 400, 500, 600, 700, 800, 900 |

Includes italic label variants.

### Responsive (modes: Desktop/Mobile/Tablet)

| Metric | Desktop | Mobile | Tablet |
|--------|---------|--------|--------|
| Device Width | 1200 | 375 | 768 |
| Root Font Size | Scale 03 (16) | Scale 03 (16) | Scale 03 (16) |
| Scale multiplier | 1 | 1.25 | 1 |

### Size (mode: Default)

| Category | Values |
|----------|--------|
| Space/0–4000 | 0, 2, 4, 6, 8, 12, 16, 24, 32, 48, 64, 96, 160 (+ negatives) |
| Radius | 100: 4px, 200: 8px, 400: 16px, Full: 9999px |
| Blur/100 | 4px |
| Depth/0–1200 | Shadow/elevation scale (+ negatives) |
| Stroke/Border | 1px |
| Stroke/Focus Ring | 2px |
| Icon/Small, Medium, Large | 24, 32, 40px |

### Typography (semantic; mode: Mode 1)

Named styles below. Every Font Family/Size/Weight field is a `VARIABLE_ALIAS` into Typography Primitives.

## Named Text Styles

| Style | Scale | Weight | Line Height | Tracking | Variants |
|-------|-------|--------|-------------|----------|----------|
| Title Hero | 72 | Bold | ~120% | -3% | — |
| Title Page | 48 | Bold | ~120% | -2% | Small, Base, Large |
| Subtitle | 32 | Regular | ~120% | — | — |
| Heading | 24 | Semibold | ~120% | -2% | — |
| Subheading | 20 | Regular | ~120% | — | — |
| Body Base | 16 | Regular | ~140% | — | Base, Strong, Emphasis (italic), Link (underline), Small, Small Strong |
| Body Code | 16 | Regular | ~130% | — | Roboto Mono |
| Body Single Line | 16 / 14 | Various | 100% | — | Base, Strong |

#### Typography System Confirmation

All named text styles use **Inter** font family exclusively (Bold for Title Hero/Title Page, Semibold for Heading, Regular for Subtitle/Subheading/Body Base/Small, Italic for Body Emphasis, underline for Body Link). The system contains no `font-weight: 800` anywhere — only Regular (400), Semibold (600), and Bold (700) weights are active across all type styles. This matches the Round 3a fix that corrected app-level stray `font-weight: 800` instances to `700`.

## Effect Styles

Drop Shadow 100–600 and Inner Shadow 100–600: layered, built from Depth-scale variables. e.g. 100/200 are single-layer subtle, 300/400/500 add a second larger-radius layer, 600 is a single strong shadow.

### Drop Shadow Values

Base shadow color is `rgb(12,12,13)` / `#0c0c0d` at varying alpha levels. Six shadow tiers:

| Tier | CSS Value |
|------|-----------|
| Drop Shadow/100 | `0 1px 4px rgba(12,12,13,0.05)` |
| Drop Shadow/200 | `0 1px 4px rgba(12,12,13,0.05), 0 1px 4px rgba(12,12,13,0.10)` |
| Drop Shadow/300 | `0 4px 4px -1px rgba(12,12,13,0.05), 0 4px 4px -1px rgba(12,12,13,0.10)` |
| Drop Shadow/400 | `0 4px 4px -4px rgba(12,12,13,0.05), 0 16px 32px -4px rgba(12,12,13,0.10)` |
| Drop Shadow/500 | `0 4px 4px -4px rgba(12,12,13,0.05), 0 16px 16px -8px rgba(12,12,13,0.10)` |
| Drop Shadow/600 | `0 16px 32px -8px rgba(12,12,13,0.40)` |

Blur: Overlay, Layer, Glass (all 4px background/layer blur).

## Motion & Micro-interactions

Established conventions for animation + reduced-motion accessibility pattern, developed across Rounds 4a–4b:

### Duration Tokens

| Token | Value | Use |
|-------|-------|-----|
| `--duration-fast` | 0.2s | Rapid feedback (micro-interactions, quick state changes) |
| `--duration-base` | 0.3s | Default transition (primary pattern across hover/focus/reveal) |
| `--duration-slow` | 0.5s | Emphasis animations (section reveals, major transitions) |

### Easing Tokens

| Token | Value | Use |
|-------|-------|-----|
| `--ease-standard` | `ease-in-out` | Dominant easing for most transitions (button hover, card elevation, general UI motion) |
| `--ease-emphasis` | `cubic-bezier(0.22, 1, 0.36, 1)` | Decelerate curve for scroll-reveal animations and entrance effects (natural, polished feel) |

### Elevation & Lift Tokens

| Token | Value | Use |
|-------|-------|-----|
| `--lift-sm` | `-2px` | Card/button hover (standard raise on hover) |
| `--lift-md` | `-4px` | Medium emphasis lift (used sparingly, e.g., About section framer-motion hover) |

### Reduced-Motion Accessibility Pattern

**Established convention (required for new work):**

The app uses a **two-layer approach** to support `prefers-reduced-motion`:

1. **framer-motion layer:** `MotionConfig reducedMotion="user"` at the app root neutralizes all transform-based motion in framer-motion animations when the OS preference is set
2. **Explicit opacity-fade layer:** Each reveal/fade animation that uses opacity (not transforms) must include an explicit `useReducedMotion()` check, since framer-motion's built-in `reducedMotion` behavior only covers transform props, not opacity

**Implementation rule:** Any new framer-motion reveal/fade animation added to this codebase must follow this two-layer pattern or it will silently reintroduce the WCAG 2.3.3 accessibility gap. See `frontend/src/components/withMotionWrap.js` and individual opacity-fade patterns in Header, Skills, and Testimonial for reference.

### AnimatePresence Exit Behavior (v6.5.1 API)

When using framer-motion's `AnimatePresence` component to coordinate exit animations before entrance animations (e.g., fading out old items before fading in new ones), use the **v6-correct prop name `exitBeforeEnter`**, not `mode="wait"`. The `mode="wait"` API was introduced in later framer-motion versions and does not exist in this project's pinned v6.5.1 — if used, it will be silently ignored as an unrecognized prop, breaking the intended sequencing. Example: `<AnimatePresence exitBeforeEnter>` (correct for v6.5.1); `<AnimatePresence mode="wait">` (will not work). See Work.jsx and Testimonial.jsx carousel implementations for current reference patterns.

### Standard Card Hover Convention

All card-family surfaces (Work, Testimonial, Footer, About) now use a unified treatment:

```css
box-shadow: var(--shadow-hover);
transform: translateY(var(--lift-sm));
transition: all var(--duration-base) var(--ease-standard);
```

This is the canonical pattern for any card-like surface in this codebase.

### Additional Conventions

- **Scroll behavior:** `scroll-behavior: smooth` is applied to `html` only (not universal selector), with `scroll-margin-top: var(--navbar-height, 90px)` compensation on section headings to prevent clipping under the fixed navbar
- **Section reveals:** Fire once per page load (not re-trigger on every scroll pass); use restrained travel distance (24px, down from pre-Round 4a 100px) for subtle, professional appearance
- **Grid animations:** Staggered cascades (e.g., Skills tiles) are dynamically capped per dataset size to avoid excessive animation time on large lists
- **Scroll progress indicator:** The fixed top scroll-progress bar (`ScrollProgress` component) tracks absolute scroll position via framer-motion's `useScroll()` hook and is exempt from reduced-motion duration collapse (it's a direct readout, not timed animation)

## Component Inventory

Present as variant axes × total count. Based on this file's component library pages:

| Family | Variant axes | Total variants |
|--------|--------------|-----------------|
| Buttons (Button, Icon Button, Button Danger, Button Group) | Variant × State × Size | 53 (18+18+12+5) |
| Inputs (Checkbox/Date Picker/Date Input/Input/Radio/Select/Search/Slider/Switch/Textarea Field) | State × Value Type | 50 |
| Tags (Tag, Tag Toggle) | Scheme × State × Variant | 23 |
| Cards (Card, Pricing Card + 5 standalone) | Asset Type × Variant × Direction | 12 + 5 |
| Dialog (Dialog Body + wrapper) | Type (Card/Sheet) | 2 + 1 |
| Tooltip | Placement (4-way) | 4 |
| Navigation (Nav Button, Nav Pill + lists) | State × Direction/Type | ~19 |
| Menu (Menu Item + 5 standalone) | State | 3 |
| Tabs (Tab + container) | State × Active | 4 |
| Accordion (Item + wrapper) | State | 2 |
| Avatars (Avatar, Avatar Group) | Type × Size × Shape / Spacing | 12 + 2 |
| Notification | Variant (Message/Alert only) | 2 |
| Pagination (Next, Previous, Page) | State | 10 |
| Text (Content Heading/Title, Link List, List, Price) | Align/Density/Size | 8 |
| Sections (Card Grid ×6, Hero ×6, Panel ×4, Page ×4, Header/Footer/AI) | Platform Desktop/Mobile | 48 |
| Calendar (Calendar Button + 4 standalone) | State (7 values) | 7 |
| AI Chat (AI Chat Box + 5 standalone) | State (Default/Active) | 2 |
| Icons | Size (16/20/24/32/40/48) | ~287 unique icons × 6 sizes = 1722 |

### Standard Interactive-State Pattern

Established for this system (confirmed/implemented directly on Button/Icon Button/Button Danger this session):

**Default → Hover → Pressed → Focus → Disabled**

- **Focus:** 2px ring in Blue/500 `#3f81ea`, applied identically regardless of the component's own semantic color/variant.
- **Pressed:** continues one step further in whatever direction Hover already moved from Default.

## System Limitation

Every component in this Figma file has **zero Figma Variable/Style bindings** — all colors/text styles/effects are hardcoded per-instance even though the token layer above is well-structured. Treat the token values above as the source of truth for *what values to use*, not as something literally bound in the source file.

## Current App Compliance Status

*Audit date: post-Round 4c, commit `08dcaf9`, 2026-08-13. Will go stale.*

The app now has a substantially complete token layer (`frontend/src/index.css` + MUI v4 theme) that aligns with this reference system across accent color, typography family, and key component patterns:

| Dimension | App | Reference | Alignment | Status |
|-----------|-----|-----------|-----------|--------|
| Accent color | Green ramp (`#14ae5c` / `#009951` / `#008043`) | Green/500–700 | Exact match | ✓ Completed (Round 3b-color) |
| Font family | Inter (self-hosted via @fontsource/inter) | Inter/Noto Serif/Roboto Mono | Matches primary | ✓ Completed (Round 3b-font) |
| Page background | Pure white `#ffffff` | Background/Default/Default | Exact match | ✓ Completed (Round 3b-color) |
| Card secondary surface | Gray/100 `#f5f5f5` | Background/Default/Secondary | Exact match | ✓ Completed (Round 3b-color) |
| Focus ring | Blue `#3f81ea` (reference) | Blue/500 | Exact match | ✓ Completed (Round 1) |
| Nav component | Pill-shaped active indicator + scroll-spy state | Pill variant | Pattern match | ✓ Completed (Round 3c) |
| Radius scale | `--radius-sm/md/lg/full` (4, 8, 16, 9999px) | Radius/100–Full | Complete | ✓ Completed (Round 2) |
| Shadow scale | `--shadow-hover`/`--shadow-overlay` (hybrid model) | Depth/0–1200 | Partial (core patterns only) | ✓ Completed (Round 2) |
| Spacing scale | Ad-hoc margin/padding values | Space/0–4000 | Not integrated | Deferred |

**Compliance rounds completed:**
- **Round 1 (commit `7c3e1c7`):** Focus-visible states + button/nav state matrix (Default/Hover/Pressed/Focus/Disabled) implemented. Uses reference's Blue/500 `#3f81ea` for focus ring. All Round 1 work verified intact post-Round 2 via full keyboard sweep.
- **Round 2 (commit `8ad3e37`):** Card/radius/shadow consistency + typography scale/tracking/line-height, using new token layer (`--radius-sm/md/lg/full`, `--shadow-hover`/`--shadow-overlay`, font-size/line-height/tracking tokens) in `index.css`. Card elevation model = **Hybrid** (thin `--lightGray-color` border at rest + neutral `--shadow-hover` lift on hover). Typography: **kept Futura PT**, fixed scale/tracking/line-height only, no font-family swap. Fixed unrelated production bug: Futura PT `@import` was over plain `http://`, blocked as mixed content on deployed HTTPS site; fixed to `https://` with fuller fallback stack and preconnect hint.
- **Round 3a (commit `5fdf0cd`):** Token hygiene and color de-literalization pass. Removed stray hardcoded colors, confirmed all literal font-sizes and font-weight values converted to tokens. Fixed WCAG AA contrast regression on Footer form input text. Fixed Testimonial carousel keyboard-accessibility miss (arrow keys now properly cycle slides). Icon size normalization to reference scale (24/32/40 per Size primitives). Typography cleanup: confirmed no `font-weight: 800` exists anywhere in live CSS.
- **Round 3b-color (commit `fa71f6d`):** Rebranded site accent color from ad-hoc green `#0cd448` to true reference Green ramp (`--secondary-color: #14ae5c` / `--secondary-color-hover: #009951` / `--secondary-color-dark: #008043`). Changed page background from green-tinted off-white to pure white `#ffffff` (exact `Background/Default/Default` value). Introduced `--surface-secondary: #f5f5f5` token for card tints (Gray/100). Resolved a cluster of WCAG AA contrast failures the more-saturated new accent exposed: buttons, filter chips, headline accent text, hover states, and scroll-spy nav dots (including a case where the active dot was identical in color to the section background, making it fully invisible). Two review-driven fix cycles completed.
- **Round 3b-font (commit `16c0e01`):** Swapped typeface from Futura PT (third-party CDN via `fonts.cdnfonts.com`) to self-hosted Inter via `@fontsource/inter` (weights 400/500/600/700), matching Figma design-system's specified typeface. This permanently closes the mixed-content bug class (no external font request). Verified with full 6-section × 3-breakpoint responsive sweep — no structural layout breaks.
- **Round 3c (commit `e1af925`):** Replaced navbar's small hover-dot indicator with proper pill-shaped active-section highlight, integrating the app's existing scroll-spy state into the navbar for the first time. Wired `aria-current="page"` accessibility signal. Navbar now reflects the active scroll position with a real visual component pattern matching the reference design.
- **Round 4a — Motion foundation & reveal system (commit `902096a`):** Added the site's first `prefers-reduced-motion` accessibility support (previously entirely absent, a real WCAG 2.3.3 gap) via a two-layer approach — framer-motion's `MotionConfig reducedMotion="user"` at the app root (neutralizes transform-based motion) plus a supplementary `useReducedMotion()` check in each reveal-animation component (since framer-motion's built-in behavior only covers transform props, not opacity fades). Added motion duration/easing design tokens (`--duration-fast/base/slow`, `--ease-standard`, `--ease-emphasis`). Fixed a long-standing bug — independently confirmed 3 separate times across earlier QA passes — where anchor-scrolling to a section clipped its heading under the fixed navbar: added `--navbar-height: 90px` token + `scroll-margin-top` compensation on all section headings, moved `scroll-behavior: smooth` off the universal selector onto `html` only. Fixed an invalid CSS `transition` declaration in the Footer. Rewrote the section-reveal animation to fire once per page load instead of re-triggering on every scroll pass, with more restrained travel distance (100px → 24px). Converted the Skills grid's simultaneous tile fade-ins into a staggered cascade, dynamically capped regardless of dataset size.
- **Round 4b — Surface interactions & scroll orientation (commit `84a36ad`):** Unified the hover-lift treatment (shadow + subtle upward translate, ~0.3s) across all four card-family surfaces (Work, Testimonial, Footer, About) — previously inconsistent (Testimonial had no hover treatment at all; About used an overly aggressive `scale(1.1)` framer-motion-only effect with different timing). Added the same elevation treatment to the primary CTA button, layered on top of its existing color-inversion hover from Round 3b-color. Fixed two real defects in the scroll-spy side-rail: the active-section dot was previously visually IDENTICAL to inactive dots (both resolved to the same color, a side effect of Round 3b-color's contrast fix) — now the active dot gets a distinct fill (`--secondary-color-dark`) plus a `--black-color` ring (needed because the accent color alone measures only ~1.74:1 against the site's own green Footer background, failing 3:1 — the ring carries the accessible boundary) plus a `scale(1.3)` size increase; and the dot order didn't match the actual top-to-bottom section render order (was `home, about, work, ...`, corrected to `home, work, about, skills, testimonial, footer`). Added a new fixed top scroll-progress bar (`ScrollProgress` component) tracking read position via framer-motion's `useScroll()` hook, exempt from reduced-motion duration collapse since it's a direct scroll-position readout, not a timed animation.
- **Round 4c — Content transitions (commit `08dcaf9`):** **Prerequisites fixed:** Work.jsx's filtered project list previously used an unstable array-index React key (`key={i}`), breaking animation reconciliation when the filter changed — corrected to use the Sanity document's stable `_id` as the key. Testimonial.jsx's empty-array guard (`{testimonials.length && (...)}`), due to JS's `&&` short-circuit behavior, was rendering a literal `"0"` character in the DOM when the testimonials array was empty — fixed to `{testimonials.length > 0 && (...)}`. **Content transitions implemented:** Replaced Work's hand-rolled `setTimeout(500)` filter-crossfade (which produced a ~500ms fully-blank grid on every filter change) with `AnimatePresence`-driven per-item fade in/out, so only entering/exiting items transition and unrelated items remain stable. Added a proper crossfade to the Testimonial carousel's slide changes using framer-motion's `exitBeforeEnter` prop (note: `mode="wait"` is a later-version API and will silently fail in v6.5.1). Both new animations follow the two-layer reduced-motion pattern established in Round 4a (`useReducedMotion()` collapses initial/exit states AND transition duration). **Quality gate:** full 58-element keyboard focus-ring sweep with zero console/key warnings, confirmed reduced-motion genuinely prevents any fade (content opacity never dips below full visibility) across both components. **Round 4 complete** — closes out the "modernize + add micro-interactions" effort (4a `902096a` → 4b `84a36ad` → 4c `08dcaf9`).

**Remaining gaps (deferred, not compliance scope):**
- **Semantic tag color variants** — deferred; tag content from free-text Sanity CMS data would require either frontend string-mapping or new schema field (content-model work, not CSS).
- **Skill tile CMS-driven colors** — deferred; skill tile background colors are currently hardcoded per skill in Sanity, no token mapping; requires content model audit.
- **Figma Section template variants** — deferred; the Figma component library contains Section templates (Card Grid, Hero, Panel, Page) with desktop/mobile platform variants but no Figma-to-CSS binding rules yet.
- **Spacing token layer integration** — deferred; reference system has a complete Space/0–4000 scale, but app CSS uses ad-hoc margin/padding values; full refactor to token-based spacing is out of scope for compliance rounds.
- **Mobile viewport scroll-margin-top compensation** — Pre-existing bug (independently confirmed 3 separate times across QA passes for Rounds 3a, 3b-color, and 3b-font): scrolling to the Footer or About section on a narrow viewport leaves the section heading partially clipped under the fixed/glass navbar, due to no `scroll-margin-top` compensation for the sticky nav. Worth a dedicated fix, out of scope for design-system compliance work.
- **Navbar/Work component CSS pattern inconsistency** — Flagged during Round 3c review: both `Work.scss` and `Navbar.scss` correctly prevent hover/active-state CSS collision for their respective pill/chip components, but via two different mechanisms (`:not(.item-active)` exclusion vs. higher-specificity override). Both are correct; worth unifying convention in a future pass for maintainability.
- **Green/100 primitive not ported** — The Figma file's `Green/100 #ebffee` primitive was never ported into `index.css` as a CSS custom property. Flagged during Round 3c when a lighter accent tint was considered but not needed. Note as a gap for future use if a lighter accent-tint token is ever needed (e.g., `--secondary-color-light`).
- **Navbar menu coverage gap** — The navbar has 5 navigation links for 6 page sections (Home, Work, Skills, About, Contact, Testimonials). There is no nav-link for the Testimonial section, so no pill ever highlights while a visitor is scrolled through it. Pre-existing menu design, not a Round 3 regression, but now more visible since Round 3c made "active" a persistent visual state rather than an invisible dot.
- **Section ID duplication & sync risk** — `SECTION_IDS` currently exists as two independent literal arrays (in `App.jsx` and `Navigation.jsx`) that must be kept manually in sync. This is exactly the failure mode that caused the nav-rail section ordering bug Round 4b just fixed (dots were `home, about, work, ...` while sections were `home, work, about, ...`). A future round should extract this to a single shared source (e.g. `frontend/src/constants` or a dedicated `sectionConfig.js`) to prevent recurrence and make the active-section mapping transparent and maintainable.
