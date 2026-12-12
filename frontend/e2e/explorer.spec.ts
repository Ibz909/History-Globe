import { expect, test } from '@playwright/test';
import { mapSettled, openExplorer, param } from './helpers';

test('home page leads to the explorer', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Explore the world through time.',
  );
  await page.getByRole('link', { name: 'Start exploring' }).click();
  await expect(page).toHaveURL(/\/explore/);
  await mapSettled(page);
  await expect(page).toHaveTitle('Explore — TimeByGlobe');
});

test('switching projection keeps the view', async ({ page }) => {
  await openExplorer(page, '?c=31.2,30&z=3');
  await expect(page.getByRole('radio', { name: '3D Globe' })).toBeChecked();
  await page.getByRole('radio', { name: '2D Map' }).click();
  await expect(page.getByRole('radio', { name: '2D Map' })).toBeChecked();
  await expect.poll(() => param(page, 'proj')).toBe('flat');
  await mapSettled(page);
  expect(param(page, 'c')).toBe('31.2,30');
  expect(param(page, 'z')).toBe('3');
  await page.getByRole('radio', { name: '3D Globe' }).click();
  await expect.poll(() => param(page, 'proj')).toBe('globe');
});

test('search finds and selects a country', async ({ page }) => {
  await openExplorer(page);
  await page.getByRole('combobox', { name: 'Search countries and events' }).fill('Egypt');
  await page
    .getByRole('option', { name: /^Egypt/ })
    .first()
    .click();
  const panel = page.getByRole('complementary', { name: 'Country details' });
  await expect(panel.getByRole('heading', { name: 'Egypt', level: 2 })).toBeVisible();
  await expect.poll(() => param(page, 'sel')).toBe('EGY');
});

test('search selects an event and shows its sources', async ({ page }) => {
  await openExplorer(page);
  await page.getByRole('combobox', { name: 'Search countries and events' }).fill('Hastings');
  await page.getByRole('option', { name: /Battle of Hastings/ }).click();
  await expect.poll(() => param(page, 'event')).toBe('Q83224');
  const panel = page.getByRole('complementary', { name: 'Event details' });
  await expect(panel.getByRole('heading', { name: 'Battle of Hastings' })).toBeVisible();
  await expect(panel.getByText('14 October 1066 CE')).toBeVisible();
  await expect(panel.getByRole('link', { name: /Wikidata Q83224/ })).toHaveAttribute(
    'href',
    'https://www.wikidata.org/wiki/Q83224',
  );
});

test('a BCE date range filters the events', async ({ page }) => {
  await openExplorer(page);
  const filters = page.getByRole('complementary', { name: 'Filters' });
  const count = filters.getByRole('status');
  await expect(count).toHaveText('433 events');
  await filters.getByRole('textbox', { name: 'From' }).fill('500');
  await filters.getByRole('combobox', { name: 'From era' }).selectOption('BCE');
  await filters.getByRole('textbox', { name: 'To' }).fill('1');
  await filters.getByRole('combobox', { name: 'To era' }).selectOption('BCE');
  await filters.getByRole('button', { name: 'Apply years' }).click();
  // 500 BCE and 1 BCE as astronomical years (no year 0).
  await expect.poll(() => [param(page, 'from'), param(page, 'to')]).toEqual(['-499', '0']);
  await expect(count).toHaveText(/^\d+ events match$/);
  const n = Number((await count.textContent())?.split(' ')[0]);
  expect(n).toBeGreaterThan(0);
  expect(n).toBeLessThan(433);
});

test('a category filter narrows the events to the count it advertises', async ({ page }) => {
  await openExplorer(page);
  const filters = page.getByRole('complementary', { name: 'Filters' });
  const wars = filters.getByRole('checkbox', { name: /^Wars & conflicts \d+$/ });
  // The count shown next to the category (from the whole dataset, all pages).
  const label = await wars.evaluate((el) => el.closest('label')?.textContent ?? '');
  const advertised = Number(/(\d+)\s*$/.exec(label)?.[1]);
  expect(advertised).toBeGreaterThan(90); // 90 was the first-page-only count
  await wars.click(); // the box follows the URL, which updates just after the click
  await expect(wars).toBeChecked();
  await expect.poll(() => param(page, 'cat')).toBe('wars');
  await expect(filters.getByRole('status')).toHaveText(`${advertised} events match`);
  await filters.getByRole('button', { name: 'Reset all' }).click();
  await expect(filters.getByRole('status')).toHaveText('433 events');
  expect(param(page, 'cat')).toBeNull();
});

test('playback plays and pauses', async ({ page }) => {
  await openExplorer(page, '?from=1000&to=1100');
  const timeline = page.getByRole('region', { name: 'Timeline' });
  await expect(timeline.getByText('Play through time')).toBeVisible();
  const button = (name: string) => timeline.getByRole('button', { name, exact: true });
  await button('Play through time').click();
  await expect(button('Pause')).toBeVisible();
  await expect(timeline.getByText('Play through time')).toBeHidden();
  await button('Pause').click();
  await expect(button('Play through time')).toBeVisible();
});

test('sources page lists data sources and image credits', async ({ page }) => {
  await page.goto('sources');
  await expect(page.getByRole('heading', { name: 'Sources and credits', level: 1 })).toBeVisible();
  for (const name of ['Wikidata', 'Natural Earth', 'Cliopatria', 'Pleiades']) {
    await expect(page.getByRole('link', { name, exact: true }).first()).toBeVisible();
  }
});

test('a shared link opens its page on the static host (via 404.html)', async ({ page }) => {
  const response = await page.goto('events/Q83224');
  expect(response?.status()).toBe(404); // GitHub Pages answers unknown paths with 404.html
  await expect(page.getByRole('heading', { name: 'Battle of Hastings', level: 1 })).toBeVisible();
  await expect(page).toHaveURL(/\/History-Globe\/events\/Q83224$/);
  await page.getByRole('link', { name: 'Open in the explorer' }).click();
  await expect(page).toHaveURL(/\/History-Globe\/explore\?event=Q83224/);
});

test('an unknown event shows the not-found message', async ({ page }) => {
  await page.goto('events/Q1');
  await expect(page.getByText(/not found|no event/i).first()).toBeVisible();
});

test('timeline events are one Tab stop, with arrows between them', async ({ page }) => {
  await openExplorer(page, '?from=1000&to=1100');
  const timeline = page.getByRole('region', { name: 'Timeline' });
  const track = timeline.getByRole('group', { name: /^Events from/ });
  await track.focus();
  await page.keyboard.press('Tab');
  const first = page.locator(':focus');
  const firstName = await first.getAttribute('aria-label');
  expect(firstName).toBeTruthy();
  await page.keyboard.press('ArrowRight');
  const secondName = await page.locator(':focus').getAttribute('aria-label');
  expect(secondName).not.toBe(firstName);
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator(':focus')).toHaveAttribute('aria-label', firstName ?? '');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('complementary', { name: 'Event details' })).toBeVisible();
  // One more Tab leaves the events instead of walking through each of them.
  await timeline.getByRole('button', { name: firstName ?? '' }).focus();
  await page.keyboard.press('Tab');
  const after = await page.locator(':focus').getAttribute('aria-label');
  const eventNames = await track
    .getByRole('button')
    .evaluateAll((els) => els.map((el) => el.getAttribute('aria-label')));
  expect(eventNames).not.toContain(after);
});
