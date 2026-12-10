import { expect, test } from '@playwright/test';
import { mapSettled } from './helpers';

/** The Events page: the list alternative to the map (SPEC §14) and its links to the explorer. */

test('the list and the map share their filters', async ({ page }) => {
  await page.goto('events?cat=wars&from=1000&to=1499');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Events in order of time');
  await expect(page).toHaveTitle('Events — History Globe');
  const results = page.getByRole('region', { name: 'Results' });
  const count = await results.getByText(/match(es)? the filters/).textContent();
  const listed = Number(/\d+/.exec(count ?? '')?.[0]);
  expect(listed).toBeGreaterThan(0);
  await expect(results.getByRole('heading', { level: 2, name: /Medieval/ })).toBeVisible();
  await expect(results.getByRole('heading', { level: 2, name: /Modern/ })).toHaveCount(0);

  await page.getByRole('link', { name: 'View these events on the map' }).click();
  await expect(page).toHaveURL(/\/explore\?from=1000&to=1499&cat=wars$/);
  await mapSettled(page);
  const filters = page.getByRole('complementary', { name: 'Filters' });
  await expect(filters.getByRole('status')).toHaveText(`${listed} events match`);

  await filters.getByRole('link', { name: 'View these events as a list' }).click();
  await expect(page).toHaveURL(/\/events\?from=1000&to=1499&cat=wars$/);
  await expect(results.getByText(`${listed} events match the filters`)).toBeVisible();
});

test('an event opens on the map from the list', async ({ page }) => {
  await page.goto('events?q=Hastings');
  await page.getByRole('link', { name: 'Show on map: Battle of Hastings' }).click();
  await expect(page).toHaveURL(/\/explore\?q=Hastings&event=Q83224$/);
  const panel = page.getByRole('complementary', { name: 'Event details' });
  await expect(panel.getByRole('heading', { name: 'Battle of Hastings' })).toBeVisible();
});

test('the list works from the keyboard alone', async ({ page }) => {
  await page.goto('events');
  const results = page.getByRole('region', { name: 'Results' });
  await expect(results.getByRole('heading', { level: 2 }).first()).toBeVisible();
  // Skip to content, the main navigation and the header links come first; then "Skip to results".
  for (let i = 0; i < 15; i++) {
    await page.keyboard.press('Tab');
    if ((await page.locator(':focus').textContent()) === 'Skip to results') break;
  }
  await expect(page.locator(':focus')).toHaveText('Skip to results');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  await expect(page.locator(':focus')).toHaveText('Prehistory');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#period-prehistory$/);
  // The first event in the list, then its page.
  await page.keyboard.press('Tab');
  const first = page.locator(':focus');
  await expect(first).toHaveAttribute('href', /\/events\/Q/);
  const title = (await first.textContent()) ?? '';
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/events\/Q\d+$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(new RegExp(title, 'i'));
});

test('@mobile filters open on demand', async ({ page }) => {
  await page.goto('events');
  const toggle = page.getByRole('button', { name: 'Show filters' });
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(page.getByRole('complementary', { name: 'Filters' })).toBeHidden();
  await toggle.click();
  const filters = page.getByRole('complementary', { name: 'Filters' });
  await filters.getByRole('checkbox', { name: /Space exploration/ }).click();
  await expect(page).toHaveURL(/cat=space/);
  await page.getByRole('button', { name: 'Hide filters' }).click();
  const results = page.getByRole('region', { name: 'Results' });
  await expect(results.getByText(/match(es)? the filters/)).toBeVisible();
  await expect(results.getByRole('heading', { level: 2, name: /Contemporary/ })).toBeVisible();
  await expect(results.getByRole('heading', { level: 2, name: /Ancient/ })).toHaveCount(0);
});
