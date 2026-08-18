import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// Vite + Vitest config -- CRA (react-scripts) -> Vite/Vitest build-tooling
// migration, Stage 1. This file ONLY replaces the build/test runner: no
// Tailwind version change, no breakpoint changes, no component logic
// changes. Tailwind v3 keeps working unchanged via postcss.config.js, which
// Vite auto-detects and applies to any .css it processes.
export default defineConfig({
  plugins: [
    react({
      // A handful of source files use the .js extension while still
      // containing JSX (src/index.js, src/HOC/withAppWrap.js,
      // src/HOC/withMotionWrap.js, src/Components/ErrorBoundary/ErrorBoundary.js,
      // src/Components/ErrorIndicator/ErrorIndicator.js) -- a holdover from
      // CRA/Babel, which parses JSX regardless of file extension. Widen the
      // plugin's include so Babel keeps transforming JSX in .js files too
      // (matches CRA's old behavior; Vite/esbuild's default only looks at
      // .jsx/.tsx).
      include: /\.[jt]sx?$/,
    }),
  ],
  server: {
    port: 3000,
  },
  // Belt-and-suspenders for the same .js-files-with-JSX situation: esbuild
  // (used for the dependency pre-bundling scan phase) only auto-picks the
  // jsx parser for .jsx/.tsx extensions. Without this, the scan phase would
  // throw on the plain-.js files listed above.
  esbuild: {
    loader: 'jsx',
    include: /src[\\/].*\.jsx?$/,
    exclude: [],
  },
  optimizeDeps: {
    esbuildOptions: {
      loader: {
        '.js': 'jsx',
      },
    },
  },
  test: {
    globals: true, // matches CRA/Jest: describe/test/expect/beforeEach etc. used without imports
    environment: 'jsdom',
    // No setupFiles entry needed: this project has no src/setupTests.js
    // equivalent (react-scripts' setupFilesAfterEach was empty) -- every
    // test file already does its own `import '@testing-library/jest-dom';`.
    css: false, // stub all CSS/SCSS imports as empty modules, same effect as CRA's Jest cssTransform/fileTransform stubbing
    mockReset: true, // matches CRA's Jest config (`resetMocks: true` -- see react-scripts/scripts/utils/createJestConfig.js)
    include: ['src/**/*.{test,spec}.{js,jsx}'],
    exclude: ['node_modules/**', 'api/**'], // api/contact.test.js runs on its own standalone Jest config via `npm run test:api`, not this suite
  },
});
