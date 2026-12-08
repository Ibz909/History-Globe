/// <reference types="vitest/config" />
import { readFileSync } from 'node:fs';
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

export default defineConfig({
  plugins: [react(), tailwindcss(), maplibreWorker()],
  server: {
    port: 5173,
    strictPort: true,
    // Dev only: the browser talks to one origin; Vite forwards /api to the FastAPI server.
    proxy: { '/api': 'http://127.0.0.1:8000' },
  },
  preview: { proxy: { '/api': 'http://127.0.0.1:8000' } },
  // MapLibre alone is about 1 MB minified (300 kB gzipped) and can't be split; it loads only with
  // a map. Every other chunk is far below this (ADR-018, Phase 10b measurements).
  build: { chunkSizeWarningLimit: 1150 },
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.test.{ts,tsx}'],
    setupFiles: ['tests/setup.ts'],
  },
});
