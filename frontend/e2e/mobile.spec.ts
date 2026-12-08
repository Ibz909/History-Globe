import { expect, test } from '@playwright/test';
import { mapSettled, param } from './helpers';

test('@mobile search, select an event and read it in the sheet', async ({ page }) => {
  await page.goto('/explore');
  await mapSettled(page);
  await page.getByRole('button', { name: 'Search countries and events' }).click();
  await page.getByRole('combobox', { name: 'Search countries and events' }).fill('Hastings');
  await page.getByRole('option', { name: /Battle of Hastings/ }).click();
  await expect.poll(() => param(page, 'event')).toBe('Q83224');
  await expect(page.getByText('Battle of Hastings').first()).toBeVisible();
  await page.getByRole('radio', { name: '2D Map' }).click();
  await expect.poll(() => param(page, 'proj')).toBe('flat');
});
