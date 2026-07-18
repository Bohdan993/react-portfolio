// Standalone Jest config for the Vercel serverless functions under `frontend/api/`.
//
// These files are plain Node (CommonJS, no JSX/ESM), and they live outside CRA's `src/` — which
// is hard-coded as the only Jest `roots` entry inside `react-scripts test` and can't be overridden
// via `package.json`'s `jest` key (see react-scripts/scripts/utils/createJestConfig.js). So they
// can't be picked up by `npm test` (react-scripts test). Instead they run via the same `jest`
// binary react-scripts already depends on (already present in node_modules — no extra install),
// scoped to just this directory, via `npm run test:api`.
module.exports = {
    rootDir: __dirname,
    testEnvironment: 'node',
    testMatch: ['**/*.test.js'],
};
