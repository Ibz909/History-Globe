// README screenshots and the link-preview image (Phase 11b), taken from the deployed site so they
// show what visitors get.
//   node scripts/screenshots.mjs [site url]   → docs/screenshots/*.png, public/social-preview.png
// Views use the Battle of Hastings, whose image (the Bayeux Tapestry) is public domain; credits
// for everything shown are in docs/screenshots/README.md.
import { mkdirSync } from 'node:fs';
import { chromium, devices } from '@playwright/test';

const SITE = process.argv[2] ?? 'https://ibz909.github.io/History-Globe/';
const OUT = new URL('../../docs/screenshots/', import.meta.url);
const PUBLIC = new URL('../public/', import.meta.url);
mkdirSync(OUT, { recursive: true });

const SHOTS = [
  { name: 'explorer-globe', path: 'explore?from=1000&to=1100&event=Q83224', map: true },
  { name: 'explorer-borders', path: 'explore?hist=1&proj=flat&event=Q83224', map: true },
  { name: 'event-page', path: 'events/Q83224' },
  { name: 'home', path: './', map: 'home' },
  { name: 'mobile', path: 'explore?event=Q83224', map: true, mobile: true },
  // Open Graph size; the home page shows no third-party images.
  {
    name: 'social-preview',
    path: './',
    map: 'home',
    size: { width: 1200, height: 630 },
    out: PUBLIC,
  },
];

const browser = await chromium.launch({ channel: 'chromium' }); // new headless: GPU WebGL
for (const shot of SHOTS) {
  const context = await browser.newContext(
    shot.mobile
      ? { ...devices['Pixel 7'], reducedMotion: 'reduce' }
      : { viewport: shot.size ?? { width: 1440, height: 900 }, reducedMotion: 'reduce' },
  );
  const page = await context.newPage();
  await page.goto(new URL(shot.path, SITE).href);
  if (shot.map) {
    const map =
      shot.map === 'home'
        ? page.getByTestId('map').first()
        : page.getByRole('main').getByTestId('map');
    await map.waitFor();
    await page.waitForFunction(
      (el) => el?.getAttribute('data-map-state') === 'idle',
      await map.elementHandle(),
      { timeout: 60_000 },
    );
  }
  await page.waitForLoadState('networkidle');
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(800); // images and fades settle
  const file = new URL(`${shot.name}.png`, shot.out ?? OUT);
  await page.screenshot({ path: file.pathname });
  console.log(`wrote ${file.pathname}`);
  await context.close();
}
await browser.close();
