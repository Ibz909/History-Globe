import { useEffect, useRef, useState } from 'react';
import {
  AttributionControl,
  Map as MapLibreMap,
  NavigationControl,
  addProtocol,
} from 'maplibre-gl';
import './maplibreWorker';
import { Protocol } from 'pmtiles';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { ProjectionMode } from '../../utils/mapUrlState';
import {
  BASEMAP_SOURCE,
  COUNTRY_FILL_LAYER,
  COUNTRY_LAYER,
  buildBasemapStyle,
} from './basemapStyle';

// Register the pmtiles:// protocol once per page (module scope is StrictMode-safe).
const pmtilesProtocol = new Protocol();
addProtocol('pmtiles', pmtilesProtocol.tile);

export interface SelectedCountry {
  id: string;
  name: string | null;
}

interface MapViewProps {
  initialCenter: [number, number];
  initialZoom: number;
  projection: ProjectionMode;
  selected: string | null;
  onViewChange: (center: [number, number], zoom: number) => void;
  onSelect: (id: string | null) => void;
  onSelectedResolved: (country: SelectedCountry | null) => void;
}

interface Tooltip {
  name: string;
  x: number;
  y: number;
}

const toMaplibreProjection = (mode: ProjectionMode) => ({
  type: mode === 'globe' ? 'globe' : 'mercator',
});

const countryTarget = (id: string) => ({
  source: BASEMAP_SOURCE,
  sourceLayer: COUNTRY_LAYER,
  id,
});

const featureName = (f: { properties: Record<string, unknown> } | undefined): string | null => {
  const name = f?.properties.name;
  return typeof name === 'string' ? name : null;
};

const WEBGL_ERROR =
  'Your browser could not start WebGL, which the map needs. Try another browser or enable hardware acceleration.';

function hasWebGL(): boolean {
  try {
    return document.createElement('canvas').getContext('webgl2') !== null;
  } catch {
    return false;
  }
}

export function MapView(props: MapViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const [ready, setReady] = useState(false);
  const [tooltip, setTooltip] = useState<Tooltip | null>(null);
  const [error, setError] = useState<string | null>(() => (hasWebGL() ? null : WEBGL_ERROR));

  // Latest props for handlers registered once at map creation.
  const latest = useRef(props);
  useEffect(() => {
    latest.current = props;
  });

  // Create the single map instance.
  useEffect(() => {
    const container = containerRef.current;
    if (!container || !hasWebGL()) return;

    let map: MapLibreMap;
    try {
      map = new MapLibreMap({
        container,
        style: buildBasemapStyle(window.location.origin),
        center: latest.current.initialCenter,
        zoom: latest.current.initialZoom,
        attributionControl: false,
        renderWorldCopies: true,
      });
    } catch (err) {
      console.error(err);
      // Constructor failure (e.g. GPUInitializationError): report asynchronously, like a map event.
      queueMicrotask(() => {
        setError(WEBGL_ERROR);
      });
      return;
    }
    mapRef.current = map;
    // Dev-only handle for debugging and end-to-end checks.
    if (import.meta.env.DEV) (window as Window & { __hgMap?: MapLibreMap }).__hgMap = map;
    map.addControl(new NavigationControl({ visualizePitch: true }), 'top-right');
    map.addControl(new AttributionControl({ compact: false }), 'bottom-right');

    map.on('style.load', () => {
      map.setProjection(toMaplibreProjection(latest.current.projection));
      setReady(true);
    });

    map.on('error', (event) => {
      console.error(event.error);
      if ('sourceId' in event || /pmtiles|\.pbf|basemap/i.test(event.error.message)) {
        setError('Some map data failed to load. Check your connection and reload the page.');
      }
    });

    // Hover: highlight + tooltip; never changes the selection.
    let hoveredId: string | null = null;
    let frame = 0;
    const clearHover = () => {
      if (hoveredId !== null) map.setFeatureState(countryTarget(hoveredId), { hover: false });
      hoveredId = null;
    };
    map.on('mousemove', COUNTRY_FILL_LAYER, (event) => {
      const feature = event.features?.[0];
      const id = feature?.id;
      if (typeof id !== 'string') return;
      if (id !== hoveredId) {
        clearHover();
        hoveredId = id;
        map.setFeatureState(countryTarget(id), { hover: true });
      }
      map.getCanvas().style.cursor = 'pointer';
      const name = featureName(feature);
      const { x, y } = event.point;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        setTooltip(name ? { name, x, y } : null);
      });
    });
    map.on('mouseleave', COUNTRY_FILL_LAYER, () => {
      clearHover();
      map.getCanvas().style.cursor = '';
      cancelAnimationFrame(frame);
      setTooltip(null);
    });

    map.on('click', COUNTRY_FILL_LAYER, (event) => {
      const id = event.features?.[0]?.id;
      if (typeof id === 'string') latest.current.onSelect(id);
    });

    map.on('moveend', () => {
      const c = map.getCenter();
      latest.current.onViewChange([c.lng, c.lat], map.getZoom());
    });

    return () => {
      cancelAnimationFrame(frame);
      map.remove();
      mapRef.current = null;
      setReady(false);
    };
  }, []);

  // Projection switch: same camera (centre/zoom/bearing), no data reload.
  useEffect(() => {
    if (ready) mapRef.current?.setProjection(toMaplibreProjection(props.projection));
  }, [ready, props.projection]);

  // Selection highlight + resolve the selected country's name from the tiles.
  useEffect(() => {
    const map = mapRef.current;
    const id = props.selected;
    if (!ready || !map) return;
    if (!id) {
      latest.current.onSelectedResolved(null);
      return;
    }
    map.setFeatureState(countryTarget(id), { selected: true });

    // The name comes from loaded tiles, so it is only found once a tile containing the
    // country is loaded (it may be off-screen). Until then the panel shows the code.
    // Phase 6 replaces this with names from the API.
    const resolve = () => {
      const [feature] = map.querySourceFeatures(BASEMAP_SOURCE, {
        sourceLayer: COUNTRY_LAYER,
        filter: ['==', ['get', 'adm0_a3'], id],
      });
      const name = featureName(feature);
      latest.current.onSelectedResolved({ id, name });
      return name !== null;
    };
    const onIdle = () => {
      if (resolve()) map.off('idle', onIdle);
    };
    if (!resolve()) map.on('idle', onIdle);

    return () => {
      map.off('idle', onIdle);
      map.setFeatureState(countryTarget(id), { selected: false });
    };
  }, [ready, props.selected]);

  return (
    <div className="relative h-full w-full">
      <div ref={containerRef} className="h-full w-full" data-testid="map" />
      {tooltip && (
        <div
          role="tooltip"
          className="pointer-events-none absolute z-10 rounded bg-ink/90 px-2 py-1 text-sm text-paper shadow"
          style={{ left: tooltip.x + 12, top: tooltip.y + 12 }}
        >
          {tooltip.name}
        </div>
      )}
      {error && (
        <div
          role="alert"
          className="absolute inset-x-4 top-4 z-20 mx-auto max-w-md rounded bg-paper px-4 py-3 text-sm text-ink shadow-lg"
        >
          {error}
        </div>
      )}
    </div>
  );
}
