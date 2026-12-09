import { defineConfig } from '@playwright/test';
import base from './playwright.config';

/**
 * The same end-to-end + accessibility suite against the deployed site (Phase 11b; read-only).
 * `npm run test:live` from the repo root, or HG_LIVE_URL=<url> for another deployment. The Site
 * workflow runs it after every deploy.
 */
const LIVE = process.env.HG_LIVE_URL ?? 'https://ibz909.github.io/History-Globe/';

export default defineConfig({
  ...base,
  globalSetup: undefined,
  webServer: undefined,
  // A fresh deploy can take a minute to reach every edge; one retry absorbs that.
  retries: 1,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report-live' }]],
  use: { ...base.use, baseURL: LIVE.endsWith('/') ? LIVE : `${LIVE}/` },
});
