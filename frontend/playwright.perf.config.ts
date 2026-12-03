import { defineConfig } from '@playwright/test';
import base from './playwright.config';

/**
 * Performance baselines (Phase 10b): `npm run perf` from the repo root, `PERF_LABEL=after` to name
 * the run. Same servers as the end-to-end tests (production build + real API), one test at a time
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
});
