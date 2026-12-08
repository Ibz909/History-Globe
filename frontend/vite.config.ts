/// <reference types="vitest/config" />
import { copyFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/**
 * MapLibre GL v6 loads its worker from a separate ES module. Vite's dev transform injects its
 * client into that file, which breaks it inside a worker, and bundling loses the sibling file.
 * Serve the untouched worker in dev and emit it as a versioned asset in builds; the app points
 * MapLibre at it with setWorkerUrl (see src/components/map/maplibreWorker.ts).
 */
function maplibreWorker(): Plugin {
  const require = createRequire(import.meta.url);
  const pkgPath = require.resolve('maplibre-gl/package.json');
  const { version } = JSON.parse(readFileSync(pkgPath, 'utf8')) as { version: string };
  const source = () => readFileSync(pkgPath.replace('package.json', 'dist/maplibre-gl-worker.mjs'));
  const fileName = `assets/maplibre-gl-worker-${version}.mjs`;
  return {
    name: 'history-globe:maplibre-worker',
    configureServer(server) {
      server.middlewares.use(`/${fileName}`, (_req, res) => {
        res.setHeader('Content-Type', 'text/javascript');
        res.end(source());
      });
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName, source: source() });
    },
  };
}

/**
 * GitHub Pages serves 404.html for any path it has no file for. A copy of the app's page there
 * makes shared links such as /events/Q83224 open the app (with a 404 status; ADR-042).
 */
function spaFallback(): Plugin {
  let outDir = 'dist';
  return {
    name: 'history-globe:spa-fallback',
    apply: 'build',
    configResolved(config) {
      outDir = config.build.outDir;
    },
    closeBundle() {
      copyFileSync(join(outDir, 'index.html'), join(outDir, '404.html'));
    },
  };
}

export default defineConfig({
  // The site's path: `/` locally, `/History-Globe/` on GitHub Pages (set by the Pages workflow).
  base: process.env.HG_BASE ?? '/',
  plugins: [react(), tailwindcss(), maplibreWorker(), spaFallback()],
  // The app reads the static export in public/data (`npm run data:export`), not the API (ADR-042).
  server: { port: 5173, strictPort: true },
  // MapLibre alone is about 1 MB minified (300 kB gzipped) and can't be split; it loads only with
  // a map. Every other chunk is far below this (ADR-018, Phase 10b measurements).
  build: { chunkSizeWarningLimit: 1150 },
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.test.{ts,tsx}'],
    setupFiles: ['tests/setup.ts'],
  },
});
