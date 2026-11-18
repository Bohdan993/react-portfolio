# Frontend audit checklist: performance, visual consistency, readability, accessibility

## Scope
The user asked for the portfolio frontend (`frontend/`, React 17, Vite 5, Tailwind v4, SCSS, Sanity CMS) to be checked against standards for performance, visual consistency, readability and accessibility (WCAG 2.2 AA). The output is a checklist of problem areas grouped by how critical they are. This is an audit only. Fixes are follow-up work, done one checklist item at a time.

**How the audit was done.** Three read-only passes over the source code and the existing `frontend/dist` build, one per area. I re-checked the most important findings myself:
- `alt={work.name}` against the schema, which only has `title`
- the i18n `Suspense` plus HTTP backend
- `amount: 0.2` in `withMotionWrap`
- the contact fields that only have placeholders
- `.p-text` overriding the tab colors

Contrast ratios were calculated from the `oklch` tokens. No live Lighthouse or axe run has been done yet; see Verification.

Tags: **[Perf]** performance · **[A11y]** accessibility · **[Visual]** visual consistency · **[Read]** readability / content. Paths are relative to `frontend/`.

_Audited 2026-11-18 by reading the code only (no Lighthouse or axe run yet). Line numbers are as of commit c58b509._

---

## 🔴 Critical: blocks users, fails WCAG level A, or blocks the first render

- [x] **[Perf] Nothing renders until the translation file arrives.** `src/index.js:12-18` wraps the app in `<Suspense>`, and `src/i18nextInit.js` fetches `/locales/{lng}/translation.json` over HTTP. So the order is: HTML → 562 KB JS → JSON → first paint → hero image and Sanity queries.
  - Fix: bundle `en`/`uk` (about 2.7 KB) into `resources` and drop `i18next-http-backend`.
- [x] **[Perf] One 562 KB JS bundle (177 KB gzipped) with no code splitting** (`dist/assets/index-*.js`). `vite.config.js` has no `build` options.
  - Fix: `React.lazy` the sections below the first screen.
  - Fix: add `manualChunks` (react / framer / mui / sanity).
  - Fix: MUI v4 is only used by `LanguageSelect.jsx`; replacing that one component removes MUI and JSS.
- [x] **[A11y] No `<main>`/`<header>` landmarks and no skip link.** `src/Components/App/App.jsx:106-117` and `src/HOC/withAppWrap.js:29` render sections as plain `<div>`s. Fails 2.4.1.
- [x] **[A11y] The section-dot links have no accessible name.** `src/Components/Navigation/Navigation.jsx:35-41` renders empty `<a>` elements. Needs `aria-label` on each dot and a `<nav aria-label>` around them.
- [x] **[A11y] The Work card Live and Code links are icons with no name.** `src/Container/Work/Work.jsx:172,183`.
- [x] **[A11y] Project images never get alt text.** `Work.jsx:166` uses `alt={work.name}`, but the works schema only has `title`, so the alt is always missing.
- [x] **[A11y] Contact form fields only have placeholders, no labels.**
  - `src/Container/Footer/Footer.jsx:307-334` has no `<label>`, no `<form>` element and no `type="submit"` (the button is at `:385`).
- [x] **[A11y] Mobile menu doesn't manage focus.** `src/Components/Navbar/Navbar.jsx:103-224`:
  - no `aria-expanded` on the toggle
  - no `role="dialog"`
  - focus isn't moved into the menu or trapped there
  - Escape doesn't close it
  - focus doesn't return to the toggle on close
- [x] **[A11y] Sections can stay invisible.**
  - `src/HOC/withMotionWrap.js:27-29` starts each section at `opacity:0` and waits for `amount: 0.2` of it to be on screen.
  - A section taller than 5× the viewport (Work on mobile, any section at 400% zoom) never reaches that.
  - It stays transparent but focusable. The same pattern is in `About.jsx:134` and `Header.jsx:47,173`.

## 🟠 High: fails WCAG AA, costs a lot of performance, or is a visible bug

- [x] **[Perf] The hero `profile.png` is 351 KB.** `src/Container/Header/Header.jsx:186-190`:
  - It has no width/height, so the page shifts when it loads, and no `fetchpriority`.
  - It fades in from `opacity:0`.
  - Fix: convert to WebP/AVIF, add `width`/`height`, and preload it.
- [x] **[Perf] Sanity images download at full size.**
  - `urlFor(x).url()` is called with no `.width()` or `.auto('format')` in `Work.jsx:166`, `Skills.jsx:193`, `Testimonial.jsx:58` and `About.jsx:143`.
  - Fix: set defaults in `src/Api/sanity.js:15`, size each call, and lazy-load the Work and Skills images.
- [x] **[Perf] 24 circles animate forever on the main thread.**
  - `src/Components/Circles/Circles.jsx:721,741` uses `repeat: Infinity`, and they keep running while off-screen. They also repaint under the Navbar's `backdrop-blur`.
  - Fix: switch to CSS keyframes, or pause each circle when it's off-screen.
- [x] **[A11y] Contact form errors and success aren't announced.** `Footer.jsx:350-354,401-404`:
  - no `role="alert"`, `aria-invalid` or `aria-describedby`
  - on success the focused button disappears, so focus is lost
  - no `autoComplete="name"`/`"email"` (fails 1.3.5)
- [x] **[A11y][Visual] Colors that fail contrast** (calculated from the tokens):

  | What | Where | Ratio |
  |---|---|---|
  | Placeholder text | Contact form fields | 1.64:1 |
  | Input border | `Footer.jsx:308/318/329` | 2.16:1 |
  | Focus ring on fields | `Footer.jsx` fields | 2.92:1 |
  | Testimonial arrows | `TestimonialNavButtons.jsx:33,41` | 2.28:1 |
  | Mobile menu link on hover | `Navbar.jsx:209` | 1.73:1 |
  | Filter tab on hover | `AnimatedTabs.jsx:134` | 3.30:1 |
  | Hamburger button | `Navbar.jsx:105,109` | about 2.9:1 |

  - Fix: use `secondary-dark` for borders, icons and focus rings, and white text on hover.
- [x] **[Visual][A11y] Shared text classes override the colors set next to them.**
  - `.p-text`/`.bold-text` sit outside Tailwind's cascade layers on purpose (`src/index.css:427-447`), so they beat utility classes.
  - Result: the active Work filter chip shows gray text on green instead of `text-text-on-accent` (`AnimatedTabs.jsx:131`).
  - The Work title hover color `group-hover:text-secondary-dark` never applies (`Work.jsx:198`).
  - Fix: remove the class at these call sites. Don't move the classes into a layer: per the comment, that would change Footer and Skills colors.
- [x] **[A11y] The language switcher disappears below `lg`.** `Navbar.jsx:97` hides it, and it isn't in the mobile drawer (fails 1.4.10).
- [x] **[A11y][Read] A lot of text is hardcoded in English, so the Ukrainian version is half English** (fails 3.1.2 and mixes languages):
  - `Header.jsx:88,92,120`
  - `About.jsx:82,88,96-100` ("Something gone wrong" also has a grammar error)
  - `Skills.jsx:135,145`
  - `Testimonial.jsx:99,110`
  - `Footer.jsx:219-227,278,310,320,330,391,403`
  - `Work.jsx:96,123`
  - `ErrorIndicator.js:7-12`
- [x] **[A11y] The skill tooltip can't be dismissed and the icon may have no name.**
  - `CursorTooltip.jsx:148-158` has no Escape handler (fails 1.4.13).
  - It puts `aria-label` on a `<div>` with no role (`Skills.jsx:179`), which screen readers often ignore.
- [x] **[Visual] The site uses several greens and teals as its main color.**
  - token ≈ #22c55e (`index.css:176`)
  - `#14ae5c` (`index.html:7`)
  - `#000000` (`manifest.json:22`)
  - teal `bt-logo.svg`
  - raw hex gradients duplicated in `Circles.jsx:146-150` and `Navbar.jsx:167-175`
  - a purple-brown focus ring (`index.css:185,188`)
  - Fix: pick one accent and turn the gradient colors into `--accent-*` tokens.
- [x] **[Visual] Default Create React App branding still ships.**
  - `public/manifest.json:2-3` says "React App".
  - `favicon.ico`, `logo192.png` and `logo512.png` are the CRA defaults; `logo192` is also the Apple touch icon (`index.html:11`).
  - Fix: generate the icons from `bt-logo.svg`.

## 🟡 Medium

- [x] **[Perf] Five separate Sanity queries** (About, Work, Skills×2, Testimonial). Combine them into one GROQ query that starts early.
- [x] **[Perf] Content pops in after loading and shifts the layout.** About renders a "Loading" div, and Work, Skills and Testimonial start empty. Add skeletons or a `min-height`.
- [x] **[Perf] Missing preconnect and font preload.**
  - No `preconnect` to `cdn.sanity.io` / `apicdn.sanity.io` in `index.html`.
  - DM Sans (37 KB woff2) isn't preloaded.
- [x] **[Perf] Heavy `backdrop-blur` use.** It's on the Footer inputs, the accordion items and the FlipCard backs. Keep it on the navbar only.
- [x] **[Perf] `CursorTooltip.jsx:123-136` calls `setState` and reads the layout on every mousemove.** Write the position through a ref or a motion value instead.
- [x] **[A11y] Testimonial carousel takes over arrow keys page-wide.**
  - `useTestimonialCarousel.js:49-64` listens on `window`, so ←/→ still moves the carousel while typing in the form.
  - Slide changes aren't announced.
  - The blurred side cards are read aloud a second time; add `aria-hidden` + `inert` to them.
- [x] **[A11y] Heading levels jump from h2 to h4.**
  - `Work.jsx:198`, `FlipCards.jsx:166,201` and `ExperienceAccordion.jsx:141`.
  - At `ExperienceAccordion.jsx:141` there's also an `<h4>` inside a `<button>`, which is invalid.
- [x] **[A11y] The language button doesn't say what it does.**
  - `LanguageSelect.jsx:49` has no `aria-haspopup` or `aria-expanded`, and its name is just "EN".
  - The options have no `lang`, and the current language isn't marked.
- [x] **[A11y] Project links are hover-only on touch.** The Work card overlay (`Work.jsx:170`) only shows the Live/Code links on hover. Always show them below `lg`.
- [x] **[A11y] FlipCards are odd keyboard stops.** `FlipCards.jsx:142-143` puts `tabIndex` and `aria-label` on a `div` with no role.
- [x] **[A11y] Endless motion with no pause control** for anyone who hasn't turned on reduced motion (fails 2.2.2): the floating circles and the accordion "ping". Reduced-motion users are already covered.
- [x] **[A11y] The fixed navbar can cover the focused element.** Add `scroll-padding-top` (2.4.11).
- [x] **[Read] Small text.**
  - `text-sm` is 12.8px. It's used for the uppercase pill with wide letter-spacing, the Footer eyebrow, the Work tag, the testimonial role and the tooltip.
  - Fix: raise `--font-size-sm` to 0.875rem.
- [x] **[Read] Text over images is hard to read.**
  - White FlipCard titles sit on only a 50% gradient over photos (`FlipCards.jsx:164-166,198-201`).
  - Gray text sits on a 25%-white glass panel over green circles.
- [x] **[Read] `.head-text` uses `capitalize`** (`index.css:449`), which wrongly Title-Cases Ukrainian headings.
- [x] **[Read] Leftover template translation keys** in `public/locales/*/translation.json:3-5` (`hello_welcome_to_react`, …), plus unused `hero_bullet_*` keys.
- [x] **[Visual] Section headings are inconsistent.**
  - Testimonial is left-aligned with no accent span; Footer adds an eyebrow and forces left alignment.
  - The thank-you `h3` reuses the 48px heading size.
  - Fix: one `SectionTitle` component.
- [x] **[Visual] Footer intro text is `text-black`** while body copy everywhere else is gray (`Footer.jsx:225`).
- [x] **[Visual] Navbar height doesn't match its token.** The bar is `h-20`/`h-16` (80/64px), but `--navbar-height` is 90px (`index.css:303`), so anchor links scroll to the wrong offset.
- [x] **[Visual] The language switcher looks different from the rest of the nav.** MUI's 14px uppercase `Button` sits next to the Tailwind nav links (`LanguageSelect.jsx:50,68`).
- [x] **[Visual] Breakpoints drift from the shared scale.**
  - `max-[450px]`/`min-[2000px]` in `ExperienceAccordion.jsx:120,184-185` instead of the scale breakpoints.
  - Stale comments about 900px/1024px (`About.jsx:13`, `Footer.jsx:108`, `index.css:413-417`).
  - `xl:columns-5` makes 220px columns (`Masonry.jsx:45`).
- [x] **[Visual] One section has different spacing.** `Work.scss:18` uses `padding-top: 8rem`; every other section uses `py-16`.

## ⚪ Low

- [ ] **[Perf] 33 image imports in `src/Constants/images.js`, only 2 used.** That's about 3.3 MB of unused PNGs in `dist`.
- [ ] **[Perf] Stale CRA `build/` folder** (614 KB JS + 5 MB `.map`). Confirm the deploy serves `dist/`.
- [ ] **[Perf] Unused dependencies.** `react-tooltip` and `web-vitals` are unused, and the testing libraries are listed under `dependencies`.
- [ ] **[Perf] `transition-all` on the Work cards** (`Work.jsx:148`).
- [ ] **[A11y] Weak `alt` text.** `alt="logo"` (`Navbar.jsx:58`), `alt="Profile"` (`Header.jsx:189`). Avatars and skill icons should use `alt=""`.
- [ ] **[A11y] New-tab links don't say they open a new tab** (`Work.jsx`, `SiteFooter.jsx:87,96`).
- [ ] **[A11y] Wrong `aria-current` value.** It uses `"page"`; in-page sections should use `"location"` (`Navbar.jsx:85`, `Navigation.jsx:39`).
- [ ] **[A11y] Status changes aren't announced.**
  - Loading and error messages have no `role="status"`/`"alert"` (About, Work, Skills).
  - The Work filter result count isn't announced.
- [ ] **[Visual] Leftover files.**
  - Unused logos (`logo.png`/`logo.svg` "MICAEL" template, `logo-no-background.*`) and backgrounds (`bgIMG`, `bgWhite`).
  - `about01-04` and the brand logos sit behind commented-out code.
  - CRA `README.md`, an empty `ErrorBoundary.css`, and the CRA comment in `index.html`.
- [ ] **[Visual] Animation values aren't from tokens.** The easing `[0.22,1,0.36,1]` is repeated in `Header.jsx`, `About.jsx` and `Skills.jsx` instead of using `--ease-emphasis`, and durations are written two different ways.
- [ ] **[Visual] Round icon buttons don't match.** There are four size/color variants (`TestimonialNavButtons`, `Work`, `Navbar`, `SiteFooter`).
- [ ] **[Visual] One radius is off the scale.** `xxxl:rounded-2xl` (`Work.jsx:148`). `--font-size-xs` and `--radius-sm` are defined but unused.
- [ ] **[Visual] Menu order doesn't match the page.** The nav goes Home → About → Portfolio, but the page shows Work before About, and there's no Testimonial link (`Navbar.jsx:41-47`).
- [ ] **[Read] Accordion comment doesn't match the code.** It says the pill shows the company, but it renders the year, and the company is never shown (`ExperienceAccordion.jsx:33,143`).

## Already in good shape
- `lang` updates when the language changes.
- There's a single `h1`, and the viewport doesn't block zoom.
- Focus styles only hide the outline for mouse users.
- Reduced motion is respected (`MotionConfig` plus CSS).
- The native cursor stays visible.
- The carousel doesn't auto-advance, and its buttons are labelled 50×50.
- Accordions use correct ARIA, and social links are labelled 40×40.
- Font sizes are in rem, and the parallax uses one shared rAF loop with passive listeners.
- Icons are tree-shaken, and the CSS is 10 KB gzipped.

---

## Verification (to confirm the static findings with live data)
1. Measure the real site:
   - Serve the production build with `npm run build && npx vite preview` in `frontend/`.
   - Run Lighthouse (mobile) for LCP, CLS, TBT and bundle size. This confirms the i18n blocker and the hero image numbers.
2. Run an axe scan with Playwright (`@axe-core/playwright`) at 1280px and 320px, in EN and UK. Expect the missing labels, link names, contrast and landmark failures above.
3. Do manual keyboard checks:
   - Tab through the page and the mobile menu (focus trap, Escape).
   - Type in the contact form and press ←/→ (the carousel shouldn't move).
   - Check at 400% zoom (sections shouldn't stay invisible).
4. Run a screen-reader pass with NVDA: section dots, Work links, form errors and success, and switching the language.
5. Re-run Lighthouse and axe after each group of fixes, and keep `npm test` (Vitest) green.
