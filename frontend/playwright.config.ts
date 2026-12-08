import { defineConfig, devices } from '@playwright/test';

/**
 * End-to-end tests (Phase 10a; static site since 11a) against the production build as GitHub
 * Pages serves it: under /History-Globe/, from `scripts/serve-pages.mjs`. Needs the exported data
 * (`npm run data:export`, from the seeded database) and the map assets (`npm run map:build`).
 * Run from the repo root: `npm run test:e2e`. Tests navigate with relative paths (`explore`, not
 * `/explore`) so the base path is kept.
 */
export const SITE = 'http://127.0.0.1:4173/History-Globe/';
export const SITE_SERVER = {
  command: 'npm run build:pages && node scripts/serve-pages.mjs 4173',
  url: SITE,
  reuseExistingServer: true,
  timeout: 180_000,
};

export default defineConfig({
  testDir: 'e2e',
  globalSetup: './e2e/global-setup.ts',
  fullyParallel: true,
  // WebGL runs in software in headless Chromium: allow for slow first renders.
  timeout: 60_000,
  expect: { timeout: 15_000 },
  retries: 0,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  use: {
    baseURL: SITE,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } },
      grepInvert: /@mobile/,
    },
    { name: 'mobile', use: { ...devices['Pixel 7'] }, grep: /@mobile/ },
  ],
  webServer: SITE_SERVER,
});
