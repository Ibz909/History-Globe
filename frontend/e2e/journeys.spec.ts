import { expect, test } from '@playwright/test';
import { mapSettled, param } from './helpers';

test('a guided journey steps through its events', async ({ page }) => {
  await page.goto('/collections/crusades');
  await page.getByRole('link', { name: 'Start the journey' }).click();
  await mapSettled(page);
  const bar = page.getByRole('region', { name: 'Journey: The Crusades' });
  await expect(bar).toContainText('Council of Clermont');
  await bar.getByRole('button', { name: 'Next' }).click();
  await expect(bar).toContainText('First Crusade');
  await expect.poll(() => param(page, 'step')).toBe('2');
  await page.goBack();
  await expect(bar).toContainText('Council of Clermont');
  await bar.getByRole('button', { name: 'Exit the journey' }).click();
  await expect(bar).toBeHidden();
  expect(param(page, 'journey')).toBeNull();
});

test('historical borders follow the selected event', async ({ page }) => {
  await page.goto('/explore?hist=1&event=Q83224');
  await mapSettled(page);
  const legend = page.getByRole('region', { name: 'Historical borders' });
  await expect(legend).toContainText('Borders c. 1066 CE (approximate)');
  await expect(legend).toContainText('Year from the selected event.');
  await page.getByRole('button', { name: 'Map settings' }).click();
  // The box follows the URL, which updates just after the click.
  const box = page.getByRole('checkbox', { name: /Historical borders/ });
  await box.click();
  await expect(box).not.toBeChecked();
  await expect(legend).toBeHidden();
  expect(param(page, 'hist')).toBeNull();
});

test('Enter on the focused map identifies the state at its centre', async ({ page }) => {
  // Tuscany: inside the Roman Republic, with no event marker at the centre.
  await page.goto('/explore?hist=1&from=-43&to=0&c=11.5,43.3&z=5&proj=flat');
  await mapSettled(page);
  const canvas = page.getByRole('main').locator('canvas');
  await canvas.focus();
  await page.keyboard.press('Enter');
  const card = page.getByRole('region', { name: 'Historical polity: Roman Republic' });
  await expect(card).toContainText('This territory: c. 44 BCE – 43 BCE');
  await expect(card.getByRole('link', { name: /Wikidata Q17167/ })).toBeVisible();
  await expect(card.getByRole('button', { name: 'Close' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(card).toBeHidden();
  await expect(canvas).toBeFocused();
  expect(param(page, 'event')).toBeNull();
});
