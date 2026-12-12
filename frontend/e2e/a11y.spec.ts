import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { mapSettled } from './helpers';

/** WCAG 2.2 AA (SPEC §14), as far as axe can check automatically. */
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

const PAGES: [name: string, path: string, map?: boolean][] = [
  ['home', './'],
  ['explorer', 'explore', true],
  ['explorer, event selected', 'explore?event=Q83224', true],
  ['explorer, country selected', 'explore?sel=EGY', true],
  ['explorer, historical borders', 'explore?hist=1&event=Q83224&proj=flat', true],
  ['explorer, journey', 'explore?journey=crusades&step=3', true],
  ['events list', 'events'],
  ['events list, filtered', 'events?cat=wars&from=1000&to=1499'],
  ['event page', 'events/Q83224'],
  ['event page, written text', 'events/Q179591'],
  ['country page', 'countries/EGY'],
  ['collections', 'collections'],
  ['collection', 'collections/crusades'],
  ['about', 'about'],
  ['sources', 'sources'],
  ['methodology', 'methodology'],
  ['licensing', 'licensing'],
  ['privacy', 'privacy'],
  ['report an issue', 'report'],
  ['not found', 'no-such-page'],
];

for (const [name, path, map] of PAGES) {
  test(`axe: ${name}`, async ({ page }) => {
    await page.goto(path);
    if (map) await mapSettled(page);
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeAttached();
    const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
    const summary = violations.map((v) => ({
      rule: v.id,
      impact: v.impact,
      help: v.help,
      targets: v.nodes.slice(0, 5).map((n) => n.target.join(' ')),
      count: v.nodes.length,
    }));
    expect(summary).toEqual([]);
  });
}

for (const [name, path] of [
  ['home', './'],
  ['explorer', 'explore'],
  ['explorer, event selected', 'explore?event=Q83224'],
  ['event page, written text', 'events/Q179591'],
  ['events list', 'events'],
] as const) {
  test(`@mobile axe: ${name}`, async ({ page }) => {
    await page.goto(path);
    if (path.startsWith('explore')) await mapSettled(page);
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeAttached();
    if (path === 'events') {
      const results = page.getByRole('region', { name: 'Results' });
      await expect(results.getByRole('heading', { level: 2 }).first()).toBeVisible();
    }
    const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
    const summary = violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`);
    expect(summary).toEqual([]);
  });
}
