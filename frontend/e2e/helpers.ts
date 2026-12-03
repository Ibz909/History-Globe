import { expect, type Page } from '@playwright/test';

/** The explorer's map (the home page has a second, decorative one). */
export const explorerMap = (page: Page) => page.getByRole('main').getByTestId('map');

/** Waits until the map has rendered and settled (MapView sets data-map-state). */
export async function mapSettled(page: Page) {
  await expect(explorerMap(page)).toHaveAttribute('data-map-state', 'idle', { timeout: 45_000 });
}

export async function openExplorer(page: Page, query = '') {
  await page.goto(`/explore${query}`);
  await mapSettled(page);
}

export const param = (page: Page, key: string) => new URL(page.url()).searchParams.get(key);
