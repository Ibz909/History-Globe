import { expect, test } from '@playwright/test';
import { mapSettled } from './helpers';

test('the map still works when the event data fails to load', async ({ page }) => {
  await page.route('**/data/events.json', (route) => route.abort());
  await page.goto('explore');
  await expect(page.getByRole('alert')).toContainText('Event data couldn’t be loaded');
  await mapSettled(page);
  await page.getByRole('radio', { name: '2D Map' }).click();
  await expect(page.getByRole('radio', { name: '2D Map' })).toBeChecked();
});

test('missing map assets show a message instead of a blank map', async ({ page }) => {
  await page.route('**/map-assets/basemap.pmtiles', (route) => route.fulfill({ status: 404 }));
  await page.goto('explore');
  await expect(page.getByRole('alert')).toContainText('Some map data failed to load');
});
