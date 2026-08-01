@.claude/stacks/react-sanity/code-style.md
@.claude/stacks/react-sanity/architecture.md
@.claude/stacks/react-sanity/commands.md
@.claude/stacks/react-sanity/data-layer.md
@.claude/stacks/react-sanity/frontend.md
@.claude/stacks/react-sanity/testing.md
@.claude/stacks/react-sanity/mcp-stack.md

# Stack Profile: Create React App / Sanity Studio

**Identity:** Node.js · Create React App (`react-scripts` 5) · React 17 · plain JavaScript (no
TypeScript) · Material-UI v4 · Sanity Studio v2 as the headless CMS/backend · `@sanity/client` for
content fetching · i18next for localization · framer-motion for animation · SCSS + CSS Modules-ish
per-component stylesheets · npm (see `frontend/package-lock.json`). Single-page, single-route
portfolio site — no client-side router, no application backend/API of its own, no auth layer.

## Source Paths

Directories the orchestrator must never read directly (dispatch instead):
`frontend/src/Components/`, `frontend/src/Container/`, `frontend/src/HOC/`, `frontend/src/Api/`,
`frontend/src/Constants/`, `frontend/src/Utils/`, `backend/schemas/`, `backend/plugins/`

Test directory: none exists yet. CRA convention is co-located `*.test.js` next to the component
under test (Jest + `@testing-library/react`, both already present via `react-scripts`).

## Pipeline Trigger Mapping

Concrete instances of the generic categories in `@.claude/core/workflow.md`:

| Generic category | This stack's instance |
|---|---|
| New unit of business logic | New/changed Sanity query helper in `frontend/src/Api/sanity.js`, or new HOC in `frontend/src/HOC/` |
| Data-layer/schema change | New/changed Sanity schema in `backend/schemas/*.js`, registered in `backend/schemas/schema.js` |
| New endpoint/route | N/A — no router (no `react-router-dom` dependency). Closest instance: a new page section added to `frontend/src/Container/` and composed into `App.jsx` |
| New UI component | Adds/changes a component under `frontend/src/Components/` or a section under `frontend/src/Container/` |
| Authorization logic | N/A — public content site, no auth/session/policy layer exists |
| >2 files touched | unchanged |

## Commands

See `@.claude/stacks/react-sanity/commands.md` for the full npm/Sanity CLI reference.

## Conventions

- Code style → `@.claude/stacks/react-sanity/code-style.md`
- Architecture → `@.claude/stacks/react-sanity/architecture.md`
- Data layer (Sanity schemas/content model) → `@.claude/stacks/react-sanity/data-layer.md`
- Frontend (CRA + React + MUI) → `@.claude/stacks/react-sanity/frontend.md`
- Design system (tokens, typography, components) → `@.claude/stacks/react-sanity/design-system.md`
- Testing → `@.claude/stacks/react-sanity/testing.md`
- MCP tooling → `@.claude/stacks/react-sanity/mcp-stack.md`

## MCP Servers

`context7`, `figma`, and `github` cover this stack — no dedicated MCP server exists for Sanity or
CRA (unlike Laravel Boost). Remove `laravel-boost` from `enabledMcpjsonServers` in
`.claude/settings.json` — it does not apply to this project.

## Stack-Only Agents

None required beyond the agnostic core roster. Route Sanity schema/content-model changes to `dba`
(the closest analog to a data-layer specialist, even though Sanity is schemaless-JSON rather than
SQL) instead of inventing a dedicated agent.

## Skills to Prefer When This Profile Is Active

No dedicated CRA/MUI/Sanity skill exists in this library yet; rely on `context7` for framework docs
and `architecture-designer`/`code-reviewer` for structural guidance. `vue-expert` does not apply
(React, not Vue).

## Recommended Stop Hook

No Prettier config exists in this repo yet. Until one is added, lint-fix each app with its
declared ESLint config:

```json
"Stop": [
  { "command": "cd frontend && npx eslint src --fix" },
  { "command": "cd backend && npx eslint schemas --fix" }
]
```

Requires `node_modules` to be installed in both `frontend/` and `backend/` (see `commands.md` —
one-time setup, not part of the hook itself). Without it, `npx eslint` fetches a bare, unpinned
`eslint` from the registry, which can't resolve either app's shareable config (`eslintConfig` in
`frontend/package.json` extends `react-app`; `backend/.eslintrc` extends
`@sanity/eslint-config-studio`) since those config packages only exist once installed locally.
