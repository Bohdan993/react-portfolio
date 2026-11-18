import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// Vite + Vitest config -- CRA (react-scripts) -> Vite/Vitest build-tooling
// migration, Stage 1. This file ONLY replaces the build/test runner: no
// Tailwind version change, no breakpoint changes, no component logic
// changes. Tailwind v4 (@tailwindcss/postcss) is applied via postcss.config.js, which
// Vite auto-detects and applies to any .css it processes.

// Vendor chunk groups for build.rollupOptions.output.manualChunks below: each
// library plus its own runtime dependencies (a trailing "/" matches a whole
// npm scope). Any other node_modules package is left to Rollup's default
// placement.
const VENDOR_CHUNKS = [
  { name: 'react', packages: ['react', 'react-dom', 'scheduler', 'object-assign'] },
  {
    name: 'framer-motion',
    packages: ['framer-motion', 'popmotion', 'framesync', 'style-value-types', 'hey-listen', '@motionone/', 'tslib'],
  },
  {
    name: 'sanity',
    packages: [
      '@sanity/', 'get-it', 'rxjs', 'make-error', 'event-source-polyfill', 'url-parse', 'querystringify',
      'requires-port', 'parse-headers', 'same-origin', 'nano-pubsub', 'is-plain-object', 'isobject',
    ],
  },
  {
    name: 'i18n',
    packages: ['i18next', 'react-i18next', 'i18next-browser-languagedetector', 'html-parse-stringify', 'void-elements', '@babel/'],
  },
];

// The DM Sans latin variable font (from @fontsource-variable/dm-sans, imported
// in src/index.js) is otherwise only discovered after the CSS is downloaded
// and parsed. Matched by its emitted file name, since the hash changes.
const PRELOADED_FONT_FILE = /dm-sans-latin-wght-normal-[\w-]+\.woff2$/;

// Injects <link rel="preload"> for the hashed font file into the built
// index.html. `crossorigin` is required even for a same-origin font:
// @font-face fetches are CORS requests, and a preload without it doesn't
// match them, so the font would be downloaded twice. Build only: the dev
// server has no bundle to look the file up in.
const preloadFont = () => {
  let base = '/';
  let logger;
  return {
    name: 'preload-font',
    apply: 'build',
    configResolved(config) {
      base = config.base;
      logger = config.logger;
    },
    transformIndexHtml: {
      order: 'post',
      handler(html, { bundle }) {
        const fontFile = Object.keys(bundle ?? {}).find((fileName) => PRELOADED_FONT_FILE.test(fileName));
        if (!fontFile) {
          logger.warn(`[preload-font] no bundled file matches ${PRELOADED_FONT_FILE}; font preload skipped`);
          return html;
        }
        return [{
          tag: 'link',
          attrs: { rel: 'preload', as: 'font', type: 'font/woff2', href: `${base}${fontFile}`, crossorigin: true },
          injectTo: 'head',
        }];
      },
    },
  };
};

export default defineConfig({
  plugins: [
    preloadFont(),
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
  build: {
    rollupOptions: {
      output: {
        // Split stable third-party code into separately-cacheable chunks, so
        // an app-code change doesn't invalidate the (much larger) library
        // code in the browser cache. Keyed on the node_modules package path
        // (either slash style) rather than a fixed module list.
        manualChunks(id) {
          const packageName = id.match(/[\\/]node_modules[\\/]((?:@[^\\/]+[\\/])?[^\\/]+)/)?.[1].replace('\\', '/');
          if (!packageName) {
            return undefined;
          }
          return VENDOR_CHUNKS.find(({ packages }) => packages.some((pkg) => (
            pkg.endsWith('/') ? packageName.startsWith(pkg) : packageName === pkg
          )))?.name;
        },
      },
    },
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
