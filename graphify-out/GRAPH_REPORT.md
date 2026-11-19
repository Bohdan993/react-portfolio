# Graph Report - portfolio 26.03.2022  (2026-11-18)

## Corpus Check
- Corpus is ~40,605 words - fits in a single context window. You may not need a graph.

## Summary
- 425 nodes · 664 edges · 54 communities (21 shown, 33 thin omitted)
- Extraction: 96% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 22 edges (avg confidence: 0.85)
- Token cost: 252,671 input · 0 output

## Community Hubs (Navigation)
- Sanity Client & UI Components
- Sanity Studio Backend Deps
- App Shell & Sections
- i18n Language Select & Tests
- Frontend Dev Tooling
- Skills & Experience Accordion
- Sanity Content Schemas
- Parallax Circles Animation
- Frontend Runtime Deps
- Contact API Endpoint
- MCP Server Config
- Vite Entry & Page Meta
- i18next Setup
- PWA Manifest
- NPM Scripts
- Vite + Vitest Config
- ESLint Config
- React Ecosystem Icons
- Brand & Legacy Logos
- Browserslist Targets
- App Icons & Monogram
- TS Config
- Section Backgrounds
- HTML/CSS Icons
- About Illustration: Play
- About Illustration: Swatches
- About Illustration: Trophy
- About Illustration: Factory
- Logo: Adidas
- Logo: Amazon
- Icon: API
- Logo: ASUS
- Logo: Bolt
- Decorative Circle
- Icon: C++
- Icon: Email
- Icon: Figma
- Icon: Flutter
- Icon: Git
- Icon: GraphQL
- Icon: JavaScript
- Logo: New Balance
- Icon: Node.js
- Profile Photo
- Icon: Python
- Icon: Sass
- Logo: Skype
- Logo: Spotify
- Icon: TypeScript

## God Nodes (most connected - your core abstractions)
1. `framer-motion` - 19 edges
2. `urlFor()` - 12 edges
3. `@testing-library/jest-dom` - 10 edges
4. `@testing-library/react` - 10 edges
5. `react-icons` - 10 edges
6. `contact.js endpoint (POST /api/contact)` - 10 edges
7. `App()` - 9 edges
8. `Skills()` - 9 edges
9. `withAppWrap()` - 9 edges
10. `@testing-library/user-event` - 8 edges

## Surprising Connections (you probably didn't know these)
- `contact.js endpoint (POST /api/contact)` --shares_data_with--> `Sanity Content Studio`  [INFERRED]
  frontend/api/README.md → backend/README.md
- `React atom logo PWA/app icon (192px, CRA default)` --semantically_similar_to--> `React atom logo PWA/app icon (512px, CRA default)`  [INFERRED] [semantically similar]
  frontend/public/logo192.png → frontend/public/logo512.png
- `Personal brand logo: 'Bt' teal-gradient monogram (site/navbar logo, SVG)` --conceptually_related_to--> `React atom logo PWA/app icon (192px, CRA default)`  [AMBIGUOUS]
  frontend/src/Assets/bt-logo.svg → frontend/public/logo192.png
- `Section background: light-blue tinted canvas with soft gradient bubbles` --semantically_similar_to--> `Section background: white canvas with soft gradient bubbles`  [INFERRED] [semantically similar]
  frontend/src/Assets/bgIMG.png → frontend/src/Assets/bgWhite.png
- `Brand logo: green 'bohdan' wordmark with split D (PNG, transparent)` --semantically_similar_to--> `Brand logo: green (#0cd448) 'bohdan' wordmark with split D (SVG, transparent)`  [INFERRED] [semantically similar]
  frontend/src/Assets/logo-no-background.png → frontend/src/Assets/logo-no-background.svg

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Contact form submission flow (validate, Sanity write, Resend notify)** — frontend_api_readme_contact_endpoint, frontend_api_readme_sanity_write_token, frontend_api_readme_resend, frontend_api_readme_notification_recipient, frontend_api_readme_best_effort_email_notification [EXTRACTED 1.00]
- **About-section service/skill card illustrations (3D renders)** — frontend_src_assets_about01_playflow_play_island_illustration, frontend_src_assets_about02_color_swatch_spiral_illustration, frontend_src_assets_about03_trophy_security_shield_illustration, frontend_src_assets_about04_isometric_design_factory_illustration [INFERRED 0.85]
- **Client/brand logos strip (testimonials/brands section)** — frontend_src_assets_adidas_adidas_logo, frontend_src_assets_amazon_amazon_logo, frontend_src_assets_asus_asus_logo, frontend_src_assets_bolt_bolt_logo [INFERRED 0.85]
- **Site identity marks (personal Bt logo and app/PWA icons)** — frontend_src_assets_bt_logo_bt_monogram_logo, frontend_public_logo192_react_logo_pwa_icon_192, frontend_public_logo512_react_logo_pwa_icon_512 [INFERRED 0.65]
- **Tech skill icons (Skills section)** — frontend_src_assets_cpp_cpp_logo, frontend_src_assets_css_css3_logo, frontend_src_assets_figma_figma_logo, frontend_src_assets_flutter_flutter_logo, frontend_src_assets_git_git_logo, frontend_src_assets_graphql_graphql_logo, frontend_src_assets_html_html5_logo, frontend_src_assets_javascript_javascript_logo [INFERRED 0.85]
- **Site logo / branding variants** — frontend_src_assets_logo_no_background_bohdan_wordmark_png, frontend_src_assets_logo_no_background_bohdan_wordmark_svg, frontend_src_assets_logo_logo_png_mark, frontend_src_assets_logo_logo_svg_mark [INFERRED 0.75]
- **Tech skill icons (Skills section)** — frontend_src_assets_node_node_js_logo, frontend_src_assets_python_python_logo, frontend_src_assets_react_react_logo, frontend_src_assets_redux_redux_logo, frontend_src_assets_sass_sass_logo, frontend_src_assets_typescript_typescript_logo, frontend_src_assets_vue_vue_logo, frontend_src_assets_mu5_material_ui_logo [INFERRED 0.85]
- **Client/brand logos (brands/testimonials strip)** — frontend_src_assets_nb_new_balance_logo, frontend_src_assets_skype_skype_logo, frontend_src_assets_spotify_spotify_logo [INFERRED 0.75]

## Communities (54 total, 33 thin omitted)

### Community 0 - "Sanity Client & UI Components"
Cohesion: 0.09
Nodes (28): framer-motion@^6.2.8, builder, client, urlFor(), AnimatedTabs(), FlipCards(), Masonry(), TestimonialCard() (+20 more)

### Community 1 - "Sanity Studio Backend Deps"
Cohesion: 0.06
Nodes (41): author, dependencies, eslint@^8.6.0, prop-types@^15.7, react@^17.0, react-dom@^17.0, @sanity/base@^2.29.2, @sanity/core@^2.28.1 (+33 more)

### Community 2 - "App Shell & Sections"
Cohesion: 0.09
Nodes (12): App(), SECTION_IDS, theme, Cursor(), prefersFinePointer(), ErrorBoundary, ErrorIndicator(), Navigation() (+4 more)

### Community 3 - "i18n Language Select & Tests"
Cohesion: 0.08
Nodes (20): NOTIFICATION_RECIPIENT constant, react-i18next@^11.18.6, react-icons@^4.3.1, @testing-library/jest-dom@^5.16.3, @testing-library/react@^12.1.4, @testing-library/user-event@^13.5.0, languageMap, LanguageSelect() (+12 more)

### Community 5 - "Frontend Dev Tooling"
Cohesion: 0.11
Nodes (24): devDependencies, eslint@8.12.0, eslint-config-react-app@7.0.0, jest@^27.5.1, jsdom@^25.0.1, postcss@^8.5.26, tailwindcss@^4.3.3, @tailwindcss/postcss@^4.3.3 (+16 more)

### Community 6 - "Skills & Experience Accordion"
Cohesion: 0.14
Nodes (14): CursorTooltip(), prefersFinePointer(), ExperienceAccordion(), defaultWork, renderAccordion(), classNames, getRevealItemVariants(), getStaggerContainerVariants() (+6 more)

### Community 7 - "Sanity Content Schemas"
Cohesion: 0.10
Nodes (8): Backend README (Sanity Clean Content Studio), Sanity Content Studio, /api README (Vercel Serverless Functions), contact.js endpoint (POST /api/contact), Resend email API, RESEND_API_KEY env var, SANITY_WRITE_TOKEN env var, Vercel Serverless Functions

### Community 8 - "Parallax Circles Animation"
Cohesion: 0.17
Nodes (17): buildParallaxSpringConfig(), Circle(), CIRCLE_CLASS_MAP, CIRCLE_TYPE_MAP, Circles(), flushScrollFrame(), getCircleSize(), getDocumentTop() (+9 more)

### Community 9 - "Frontend Runtime Deps"
Cohesion: 0.11
Nodes (18): dependencies, @fontsource-variable/dm-sans@^5.3.0, @material-ui/core@^4.12.4, @material-ui/icons@^4.11.3, react@^17.0.2, react-dom@^17.0.2, react-tooltip@^4.2.21, @sanity/image-url@^1.0.1 (+10 more)

### Community 10 - "Contact API Endpoint"
Cohesion: 0.20
Nodes (6): sanityClient, saveContactToSanity(), sanityClient, VALID_PAYLOAD, @sanity/client@^3.3.0, @sanity/client

### Community 11 - "MCP Server Config"
Cohesion: 0.25
Nodes (8): GITHUB_PERSONAL_ACCESS_TOKEN, docker, npx, context7, figma, github, figma-developer-mcp, @upstash/context7-mcp

### Community 12 - "Vite Entry & Page Meta"
Cohesion: 0.28
Nodes (8): frontend/index.html (Vite entry HTML), #root mount point, Page meta (title, description, theme-color #14ae5c), Web app manifest link (manifest.json), robots.txt (allow all crawlers), Frontend README (Create React App boilerplate), Create React App, CRA npm scripts (start, test, build, eject)

### Community 13 - "i18next Setup"
Cohesion: 0.22
Nodes (8): i18next@^21.9.2, i18next-browser-languagedetector@^6.1.5, i18next-http-backend@^1.4.4, availableLanguages, fallbackLng, i18next, i18next-browser-languagedetector, i18next-http-backend

### Community 14 - "PWA Manifest"
Cohesion: 0.25
Nodes (7): background_color, display, icons, name, short_name, start_url, theme_color

### Community 15 - "NPM Scripts"
Cohesion: 0.33
Nodes (6): scripts, build, start, test, test:api, test:watch

### Community 16 - "Vite + Vitest Config"
Cohesion: 0.40
Nodes (4): @vitejs/plugin-react@^4.3.4, vitest@^2.1.9, @vitejs/plugin-react, vitest

### Community 17 - "ESLint Config"
Cohesion: 0.40
Nodes (5): eslintConfig, extends, overrides, react-app, react-app/jest

### Community 18 - "React Ecosystem Icons"
Cohesion: 0.40
Nodes (5): Mobile app icon (flat smartphone with app tiles), Tech skill icon: Material UI (MUI v5) logo, Tech skill icon: React logo, Tech skill icon: Redux logo, Tech skill icon: Vue.js logo

### Community 19 - "Brand & Legacy Logos"
Cohesion: 0.50
Nodes (4): Legacy template logo: 'MICAEL' wordmark (PNG), Legacy template logo: 'MIC'+'AEL' wordmark (SVG, dark + white halves), Brand logo: green 'bohdan' wordmark with split D (PNG, transparent), Brand logo: green (#0cd448) 'bohdan' wordmark with split D (SVG, transparent)

### Community 20 - "Browserslist Targets"
Cohesion: 0.67
Nodes (3): browserslist, development, production

### Community 21 - "App Icons & Monogram"
Cohesion: 0.67
Nodes (3): React atom logo PWA/app icon (192px, CRA default), React atom logo PWA/app icon (512px, CRA default), Personal brand logo: 'Bt' teal-gradient monogram (site/navbar logo, SVG)

## Ambiguous Edges - Review These
- `React atom logo PWA/app icon (192px, CRA default)` → `Personal brand logo: 'Bt' teal-gradient monogram (site/navbar logo, SVG)`  [AMBIGUOUS]
  frontend/src/Assets/bt-logo.svg · relation: conceptually_related_to
- `Brand logo: green (#0cd448) 'bohdan' wordmark with split D (SVG, transparent)` → `Legacy template logo: 'MIC'+'AEL' wordmark (SVG, dark + white halves)`  [AMBIGUOUS]
  frontend/src/Assets/logo.svg · relation: conceptually_related_to
- `Mobile app icon (flat smartphone with app tiles)` → `Tech skill icon: React logo`  [AMBIGUOUS]
  frontend/src/Assets/mobile.png · relation: conceptually_related_to

## Knowledge Gaps
- **47 isolated node(s):** `@upstash/context7-mcp`, `figma-developer-mcp`, `docker`, `GITHUB_PERSONAL_ACCESS_TOKEN`, `react-app` (+42 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 176 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **33 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `framer-motion` connect `Sanity Client & UI Components` to `App Shell & Sections`, `i18n Language Select & Tests`, `Frontend Dev Tooling`, `Skills & Experience Accordion`, `Parallax Circles Animation`?**
  _High betweenness centrality (0.109) - this node is a cross-community bridge._
- **What connects `@upstash/context7-mcp`, `figma-developer-mcp`, `docker` to the rest of the system?**
  _47 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Sanity Client & UI Components` be split into smaller, more focused modules?**
  _Cohesion score 0.08503401360544217 - nodes in this community are weakly interconnected._
- **Why does `contact.js endpoint (POST /api/contact)` connect `Sanity Content Schemas` to `Contact API Endpoint`, `i18n Language Select & Tests`?**
  _High betweenness centrality (0.072) - this node is a cross-community bridge._
- **Should `Sanity Studio Backend Deps` be split into smaller, more focused modules?**
  _Cohesion score 0.0627177700348432 - nodes in this community are weakly interconnected._

### Low-confidence Hints
_AMBIGUOUS edges — the extractor was unsure. Verify before acting on these._

- **What is the exact relationship between `React atom logo PWA/app icon (192px, CRA default)` and `Personal brand logo: 'Bt' teal-gradient monogram (site/navbar logo, SVG)`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._
- **What is the exact relationship between `Brand logo: green (#0cd448) 'bohdan' wordmark with split D (SVG, transparent)` and `Legacy template logo: 'MIC'+'AEL' wordmark (SVG, dark + white halves)`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._