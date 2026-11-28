import { getVersion, setWorkerUrl } from 'maplibre-gl';

// Served/emitted by the `maplibreWorker` plugin in vite.config.ts.
setWorkerUrl(`${import.meta.env.BASE_URL}assets/maplibre-gl-worker-${getVersion()}.mjs`);
