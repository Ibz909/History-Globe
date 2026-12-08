/** Fails early, with the fix, when the API has no database (the e2e suite reads real data). */
export default async function globalSetup() {
  const res = await fetch('http://127.0.0.1:8000/api/v1/health');
  const body = (await res.json()) as { database?: string };
  if (body.database !== 'ok') {
    throw new Error(
      'The API has no database. Start it first: colima start, npm run db:up, db:migrate, db:seed.',
    );
  }
  const assets = await fetch('http://127.0.0.1:4173/map-assets/basemap.pmtiles', {
    method: 'HEAD',
  });
  if (!assets.ok) throw new Error('Map assets are missing. Build them: npm run map:build.');
}
