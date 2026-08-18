# Sanity Content Seed Sheet — Skills / Experience / About

Copy-paste reference for entering real content into Sanity Studio (`cd backend && npm run start` → http://localhost:3333).
Confirmed: Studio boots fine on this machine (Node 22.16.0). No write API token exists on disk — this must be entered
by hand through Studio's own UI, under your own authenticated Sanity account.

Source: your Upwork profile + Enhancv resume, transcribed 2026-08-13.

---

## 1. Skills (`skills` document — fields: `name`, `bgColor`, `icon`)

**Already live, keep as-is:** CSS 3, API, HTML 5, Redux, Git, React (6 existing documents — no change needed).

**Add these 13 new documents.** Suggested `bgColor` for all: `#f5f5f5` (matches the neutral `--surface-secondary`
token established in the site's design-system work — keeps every tile visually consistent instead of random pastels).

| # | `name` | Icon source |
|---|---|---|
| 1 | JavaScript (ES6+) | **Already in repo**, unused: `frontend/src/Assets/javascript.png` — upload directly |
| 2 | Node.js | **Already in repo**, unused: `frontend/src/Assets/node.png` — upload directly |
| 3 | Sass | **Already in repo**, unused: `frontend/src/Assets/sass.png` — upload directly |
| 4 | jQuery | Not in repo — source an icon (e.g. simpleicons.org/devicon "jquery") |
| 5 | LESS | Not in repo — source an icon ("less" / "lessjs") |
| 6 | GSAP | Not in repo — source an icon ("greensock" / "gsap") |
| 7 | Express.js | Not in repo — source an icon ("express") |
| 8 | WordPress | Not in repo — source an icon ("wordpress") |
| 9 | Joomla | Not in repo — source an icon ("joomla") |
| 10 | OpenCart | Not in repo — source an icon ("opencart") |
| 11 | Webpack | Not in repo — source an icon ("webpack") |
| 12 | Gulp | Not in repo — source an icon ("gulp") |
| 13 | NPM | Not in repo — source an icon ("npm") |

3 of 13 can be uploaded right now with zero sourcing effort. The other 10 need an icon pulled from somewhere
(devicon.dev / simpleicons.org are good matches for the existing icon style).

*Not included* (per your Upwork "currently expanding into" language — not yet a proficiency to list as a core skill):
GraphQL, Docker, Next.js. Add these later once you'd actually call them a skill rather than "learning."

---

## 2. Experience (`experiences` documents — fields: `year`, `works: [{ name, company, description }]`)

**Replace the single placeholder document** (`year: "2019 - current time"`, one generic "Freelance" entry) **with 3
separate documents** — one per real role, so each gets its own accurate date range instead of being grouped under
one umbrella `year` string.

> **Note for Phase 3 (code, not content):** these `description` fields are currently rendered only inside a
> hover-triggered tooltip — a real accessibility gap (invisible on touch/keyboard). You already confirmed you want
> this restructured to a visible bullet list instead. Paste the description below with each bullet on its own line,
> prefixed with `- ` — a Phase 3 code change (not a schema change) will make `Skills.jsx` split on newlines and
> render each line as a real list item, rather than a wall of prose. Also: once there are 3 documents, the frontend
> query needs an `order(year desc)` clause added (Phase 3) or the 3 roles will render in an arbitrary order.

**Document 1**
- `year`: `2025 - Present`
- `works[0].name`: `Front End Developer`
- `works[0].company`: `Norml Studio`
- `works[0].description`:
  ```
  - Developed and customized Formstack forms, optimizing data collection and user experience.
  - Built and maintained WordPress websites, ensuring responsive design and seamless performance.
  - Designed and implemented RESTful APIs using Express.js to facilitate efficient data exchange.
  - Created engaging and high-performance animations using GSAP, enhancing user interactions.
  ```

**Document 2**
- `year`: `2020 - 2025`
- `works[0].name`: `Freelance Front-End Developer`
- `works[0].company`: `Freelance / Remote`
- `works[0].description`:
  ```
  - Worked on full-cycle "turnkey" projects and enhanced existing ones, ensuring seamless development and optimization.
  - Developed and customized websites using WordPress and OpenCart, ensuring functionality and responsiveness.
  - Built dynamic web applications using React and Redux, improving scalability and maintainability.
  - Delivered high-precision, pixel-perfect responsive layouts; integrated third-party APIs; managed the full development process end-to-end.
  ```

**Document 3**
- `year`: `2017 - 2020`
- `works[0].name`: `Front End Developer`
- `works[0].company`: `Agency Dimbrovskyi, Zhytomyr, Ukraine`
- `works[0].description`:
  ```
  - Developed landing pages and full-scale websites from design mockups, ensuring pixel-perfect implementation and responsive layouts.
  - Optimized website performance for Google PageSpeed, improving loading times and overall user experience.
  - Built and maintained websites using WordPress, Joomla, and OpenCart, customizing themes and plugins for client needs.
  - Collaborated with designers and backend developers; ensured cross-browser compatibility and mobile-first design.
  ```

---

## 3. About (`abouts` documents — fields: `title`, `description`, `image`)

**Rewrite the existing 4 documents in place** (keep the 4-card grid structure — the Upwork overview paragraph is
prose and doesn't fit this card format directly, so it's split into 4 positioning angles instead). Replace the
current placeholder text (including the "3+ years of experiance" typo, which also contradicts the Header's "over a
decade" line — both are being fixed to the real, consistent "7+ years" figure in Phase 1 code).

| Card | `title` | `description` |
|---|---|---|
| 1 | Frontend Developer | 7+ years building high-performance, pixel-perfect React applications across e-commerce, SaaS, fintech, and corporate web for clients across Europe and beyond. |
| 2 | Full-Stack Node.js | Designing and building RESTful APIs with Node.js and Express.js, integrating third-party services end-to-end. |
| 3 | CMS & Performance | Deep WordPress, OpenCart, and Joomla expertise, with a track record of 90+ Google Lighthouse scores and page loads cut by up to 60%. |
| 4 | Full Ownership | 20+ delivered projects, 100% Job Success Rate, and 50+ five-star client reviews — from initial scoping to post-launch optimization. |

Existing card images can stay as-is (or be swapped for something more literal later — not required for this pass).

---

## Two ways to get this into Sanity

**Option A — you enter it yourself in Studio** (no credentials needed from you to me): open
`http://localhost:3333` in your own logged-in browser, and paste the values above into the corresponding document
types. ~15-20 minutes of data entry, plus sourcing the 10 missing skill icons.

**Option B — I script it** (faster, but needs a token): generate a **write-scoped API token** in
sanity.io/manage → your project → API → Tokens (Editor role is enough), and store it the normal way for this
project (never paste it directly in chat — save it via Windows Credential Manager per this machine's
`norml-security` convention, or hand it to a dispatched `dba` agent through an environment variable at the shell
level). With a token, a one-off Node script using `@sanity/client` can create all ~16 documents (13 skills + 3
experiences) plus update the 4 about docs in a few seconds — you'd still need to upload the 3 available icon files
and source/upload the 10 missing ones yourself, since Studio's asset upload isn't easily scriptable without
juggling binary uploads, but the text/field content would be instant.
