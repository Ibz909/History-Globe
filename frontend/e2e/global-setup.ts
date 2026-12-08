import { SITE } from '../playwright.config';

/** Fails early, with the fix, when the static site lacks its data or map assets. */
export default async function globalSetup() {
  const data = await fetch(`${SITE}data/metadata.json`);
  if (!data.ok || !(data.headers.get('content-type') ?? '').includes('json')) {
    throw new Error(
      'The site has no data. Export it from the seeded database first: colima start, ' +
        'npm run db:up, db:migrate, db:seed, then npm run data:export.',
    );
  }
  const assets = await fetch(`${SITE}map-assets/basemap.pmtiles`, { method: 'HEAD' });
  if (!assets.ok) throw new Error('Map assets are missing. Build them: npm run map:build.');
}
