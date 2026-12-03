import { defineConfig, devices } from '@playwright/test';

/**
 * End-to-end tests (Phase 10a) against the production build and the real API.
 * Needs the local database up and seeded (`npm run db:up`, `db:migrate`, `db:seed`) and the map
 * assets built (`npm run map:build`). Run from the repo root: `npm run test:e2e`.
 */
const PREVIEW = 'http://127.0.0.1:4173';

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
    baseURL: PREVIEW,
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
  webServer: [
    {
      command: 'uv run --directory ../backend uvicorn app.main:app --port 8000',
      url: 'http://127.0.0.1:8000/api/v1/health',
      reuseExistingServer: true,
      timeout: 60_000,
    },
    {
      command: 'npm run build && npx vite preview --port 4173 --strictPort --host 127.0.0.1',
      url: PREVIEW,
      reuseExistingServer: true,
      timeout: 180_000,
    },
  ],
});
