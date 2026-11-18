# Portfolio frontend

Single-page portfolio site: React 17, Vite 5, Tailwind CSS v4, framer-motion and
react-i18next. Content (works, skills, testimonials, ...) is fetched from Sanity; the
contact form posts to a Vercel serverless function.

## Scripts

| Command | What it does |
|---|---|
| `npm start` | Vite dev server |
| `npm run build` | Production build into `dist/` |
| `npm test` | Vitest, single run (`npm run test:watch` for watch mode) |
| `npm run test:api` | Jest tests for the `api/` serverless function |

## Environment variables

Copy `.env.example` to `.env` and fill in:

- `VITE_PROJECT_ID` - Sanity project ID (read by `src/Api/sanity.js`).

Server-only secrets (`SANITY_WRITE_TOKEN`, `RESEND_API_KEY`) are used by the contact
function and must be set in Vercel, never in `.env` with a `VITE_` prefix. See
`api/README.md`.

## Folder overview

- `src/Components/` - reusable UI (Navbar, Circles, FlipCards, ErrorBoundary, ...)
- `src/Container/` - page sections (Header, About, Work, Skills, Testimonial, Footer)
- `src/Api/` - Sanity client
- `src/Constants/` - image map and motion presets
- `src/HOC/` - section wrappers (`withAppWrap`, `withMotionWrap`)
- `src/locales/`, `src/i18nextInit.js` - translations
- `src/Assets/` - bundled images; `public/` - static files served as-is
- `api/` - Vercel serverless functions (`POST /api/contact`)
