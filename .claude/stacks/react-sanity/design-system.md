# Design System Reference

*CRA/Sanity stack profile — design tokens, typography, components, and compliance notes.*

## Source

Cataloged from Figma: "Simple Design System (Community)" (fileKey `xlFBaVjRNxhYz9UOvexEHp`), via the `figma-bridge` MCP server. This is a reference system for this project — not necessarily the exact system the current app was originally built from. The compliance audit in this session found meaningful divergence; see section 7 below.

## Design Tokens (Variables)

Two-tier Primitive → Semantic structure, 6 variable collections:

### Color Primitives (mode: Value)

Ramps 100–1000 for Brand, Black, White, Green, Gray, Pink, Red, Slate, Yellow, Blue.

| Scale | Gray | Red | Blue | Black | White |
|-------|------|-----|------|-------|-------|
| 100 | #f5f5f5 | #fee9e7 | — | rgba(0,0,0,0.05) | rgba(255,255,255,1.0) |
| 200 | #e6e6e6 | #fdd3d0 | — | rgba(0,0,0,0.10) | — |
| 300 | #d9d9d9 | — | — | rgba(0,0,0,0.15) | — |
| 400 | #b3b3b3 | — | — | rgba(0,0,0,0.20) | — |
| 500 | #757575 | #ec221f | #3f81ea | rgba(0,0,0,0.50) | — |
| 600 | — | #c00f0c | — | — | — |
| 700 | — | #900b09 | — | — | — |
| 800 | #2c2c2c | #690807 | — | rgba(0,0,0,0.80) | — |
| 900 | #1e1e1e | — | — | rgba(0,0,0,0.90) | — |
| 1000 | #111111 | — | — | rgba(0,0,0,1.0) | — |

Note: Black/White ramps are alpha-only overlays (same RGB, increasing opacity).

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

## Effect Styles

Drop Shadow 100–600 and Inner Shadow 100–600: layered, built from Depth-scale variables. e.g. 100/200 are single-layer subtle, 300/400/500 add a second larger-radius layer, 600 is a single strong shadow.

Blur: Overlay, Layer, Glass (all 4px background/layer blur).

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

*Audit date: commit `7c3e1c7`, 2026-08-01. Will go stale.*

The app has its own thin token layer (7 CSS custom properties in `frontend/src/index.css`, plus a mostly-empty MUI v4 theme) that does NOT match this reference system:

| Dimension | App | Reference | Impact |
|-----------|-----|-----------|--------|
| Accent color | Green `#0cd448` | Blue `#3f81ea` | Button/interactive states, focus rings |
| Font family | Futura PT | Inter/Noto Serif/Roboto Mono | Typography scale and weight variants |
| Spacing scale | None | Space/0–4000 (2px increments) | No unified token reuse |
| Radius scale | None | Radius/100–Full (4, 8, 16, 9999px) | Custom per-component radius values |
| Shadow scale | None | Depth/0–1200 + effects | One-off shadow values per component |

**Component-pattern divergences:**
- Cards are shadow-driven; reference is flat/bordered.
- Nav is text-link based; reference is pill-shaped.
- Tags aren't pill-shaped in app.

**Compliance rounds completed:**
- **Round 1 (commit `7c3e1c7`):** Focus-visible states + button/nav state matrix (Default/Hover/Pressed/Focus/Disabled) implemented. Uses repurposed existing app token (`#46364a`) for focus ring rather than adopting reference's blue. All Round 1 work verified intact post-Round 2 via full keyboard sweep.
- **Round 2 (commit `8ad3e37`):** Card/radius/shadow consistency + typography scale/tracking/line-height, using new token layer (`--radius-sm/md/lg/full`, `--shadow-hover`/`--shadow-overlay`, font-size/line-height/tracking tokens) in `index.css`. Card elevation model = **Hybrid** (thin `--lightGray-color` border at rest + neutral `--shadow-hover` lift on hover — not full-flat, not shadow-only). Typography: **kept Futura PT**, fixed scale/tracking/line-height only, no font-family swap. Two dead CSS blocks (`.app__header-badge`, `.app__header-circles`) deleted after JSX inspection confirmed no live consumers. Also fixed unrelated production bug: Futura PT `@import` was over plain `http://`, blocked as mixed content on deployed HTTPS site — likely silently falling back to system font in production; fixed to `https://` with fuller fallback stack and preconnect hint. MUI theme font-family synced.

**Remaining gaps (deferred, not compliance scope):**
- **Color/hue rebrand** (green `#0cd448` vs. reference's blue `#3f81ea`) — explicitly deferred, needs dedicated conversation; distinct from token work.
- **Nav visual pattern** (pill-shaped nav items) — structural redesign deferred; determined during Round 2 scoping that it orphans existing hover-dot indicator and implies unbuilt active-nav-section feature; not a token-layer fix.
- **Semantic tag color variants** — deferred; tag content from free-text Sanity CMS data would require either frontend string-mapping or new schema field (content-model work, not CSS).
- **Hardcoded non-token colors** (`#2430af` stray blue on Footer submit hover, `#cbcbcb`, navbar glass-effect rgba values) — logged for future "color token hygiene" pass, kept distinct from rebrand question.
- **Minor: two un-narrowed `transition: all`** (`Testimonial.scss`, `Skills.scss`'s `.app__skills-item`) — harmless today (no current animations on those elements) but inconsistent with narrowing pattern applied everywhere else; small cleanup candidate.
