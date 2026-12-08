import { defineConfig } from '@playwright/test';
import base, { SITE_SERVER } from './playwright.config';

/**
 * Performance baselines (Phase 10b): `npm run perf` from the repo root, `PERF_LABEL=after` to name
 * the run. The static site as the end-to-end tests serve it, and the API, one test at a time
 * so runs don't compete for the CPU. New headless Chromium renders WebGL on the GPU, so frame rates
 * are meaningful (the e2e default, the headless shell, renders in software).
 */
export default defineConfig({
  ...base,
  testDir: 'perf',
  fullyParallel: false,
  workers: 1,
  timeout: 15 * 60_000,
  reporter: [['list']],
  use: { ...base.use, channel: 'chromium', trace: 'off', screenshot: 'off' },
  projects: [{ name: 'perf' }],
  // The static site as Pages serves it, plus the API for its own timings (the site doesn't use it).
  webServer: [
    SITE_SERVER,
    {
      command: 'uv run --directory ../backend uvicorn app.main:app --port 8000',
      url: 'http://127.0.0.1:8000/api/v1/health',
      reuseExistingServer: true,
      timeout: 60_000,
    },
  ],
});
