import {
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from 'react';
import {
  AttributionControl,
  Map as MapLibreMap,
  addProtocol,
  type GeoJSONSource,
} from 'maplibre-gl';
import { Compass, Minus, Plus, RotateCcw } from 'lucide-react';
import './maplibreWorker';
import { Protocol } from 'pmtiles';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { FeatureCollection, Point as GeoPoint } from 'geojson';
import { getCategory, isCategoryId } from '../../features/events/categories';
import type { MapSettings } from '../../store/mapSettings';
import type { ProjectionMode } from '../../utils/mapUrlState';
import { IconButton } from '../ui/IconButton';
import { cx } from '../ui/cx';
import {
  BASEMAP_SOURCE,
  COUNTRY_FILL_LAYER,
  COUNTRY_LAYER,
  LAYER_GROUPS,
  buildBasemapStyle,
  countryFill,
  readMapColors,
  visibility,
  type MapColors,
} from './basemapStyle';
import {
  EVENT_CLUSTER_LAYER,
  EVENT_FOCUS_ZOOM,
  EVENT_MARKER_LAYER,
  EVENT_SELECTED_LAYER,
  EVENTS_SOURCE,
  addCategoryImages,
  addEventLayers,
  selectedEventFilter,
  setEventData,
} from './eventMarkers';

// Register the pmtiles:// protocol once per page (module scope is StrictMode-safe).
const pmtilesProtocol = new Protocol();
addProtocol('pmtiles', pmtilesProtocol.tile);

/** Camera commands the page can give the map. */
export interface MapHandle {
  fitBounds: (bbox: [number, number, number, number]) => void;
  flyTo: (center: [number, number], zoom?: number) => void;
  /** Centre an event's point, zoomed in far enough that its cluster opens. */
  focusEvent: (point: [number, number]) => void;
}

interface MapViewProps {
  ref?: Ref<MapHandle>;
  initialCenter: [number, number];
  initialZoom: number;
  /** When set, the map opens fitted to this box ([west, south, east, north]) instead. */
  initialBounds?: [number, number, number, number];
  projection: ProjectionMode;
  settings: MapSettings;
  selectedCountry: string | null;
  selectedEvent: string | null;
  /** Event points (one feature per location) from the API's /events/geojson. */
  eventPoints: FeatureCollection<GeoPoint> | null;
  onViewChange?: (center: [number, number], zoom: number) => void;
  onSelectCountry?: (id: string) => void;
  onSelectEvent?: (id: string) => void;
  /** Where the floating map controls sit (differs between desktop and mobile). */
  controlsClassName?: string;
  /** false for decorative previews (no pan/zoom/hover, no controls). */
  interactive?: boolean;
  /** Extra floating controls shown under the zoom buttons (e.g. map settings). */
  extraControls?: ReactNode;
  /** Slow idle rotation (decorative previews only); off under prefers-reduced-motion. */
  autoRotate?: boolean;
}

interface Tooltip {
  title: string;
  detail?: string;
  x: number;
  y: number;
}

const DEFAULT_VIEW = { center: [15, 30] as [number, number], zoom: 1.6 };

const toMaplibreProjection = (mode: ProjectionMode) => ({
  type: mode === 'globe' ? 'globe' : 'mercator',
});

const countryTarget = (id: string) => ({ source: BASEMAP_SOURCE, sourceLayer: COUNTRY_LAYER, id });

const prop = (f: { properties: Record<string, unknown> } | undefined, key: string) => {
  const value = f?.properties[key];
  return typeof value === 'string' ? value : null;
};

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const WEBGL_ERROR =
  'Your browser could not start WebGL, which the map needs. Try another browser or enable hardware acceleration.';

function hasWebGL(): boolean {
  try {
    return document.createElement('canvas').getContext('webgl2') !== null;
  } catch {
    return false;
  }
}

function applySettings(map: MapLibreMap, settings: MapSettings, colors: MapColors) {
  for (const [group, layers] of Object.entries(LAYER_GROUPS)) {
    const on = settings[group as keyof typeof LAYER_GROUPS];
    for (const layer of layers) {
      if (map.getLayer(layer)) map.setLayoutProperty(layer, 'visibility', visibility(on));
    }
  }
  map.setPaintProperty(COUNTRY_FILL_LAYER, 'fill-color', countryFill(settings.style, colors));
}

export function MapView(props: MapViewProps) {
  const { ref } = props;
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const colorsRef = useRef<MapColors | null>(null);
  const hintId = useId();
  const [ready, setReady] = useState(false);
  const [tooltip, setTooltip] = useState<Tooltip | null>(null);
  const [error, setError] = useState<string | null>(() => (hasWebGL() ? null : WEBGL_ERROR));
  const interactive = props.interactive ?? true;

  // Latest props for handlers registered once at map creation.
  const latest = useRef(props);
  useEffect(() => {
    latest.current = props;
  });

  const motion = () => !prefersReducedMotion();
  // Camera moves asked for before the style has loaded (e.g. from a shared link) wait for it:
  // setting the projection on load would otherwise cancel them. Only the latest one is kept.
  const readyRef = useRef(false);
  const queuedMove = useRef<((map: MapLibreMap) => void) | null>(null);
  const move = (fn: (map: MapLibreMap) => void) => {
    const map = mapRef.current;
    if (map && readyRef.current) fn(map);
    else queuedMove.current = fn;
  };
  useImperativeHandle(
    ref,
    () => ({
      fitBounds: (bbox) => {
        move((map) => {
          // Measure the container now: a side panel may have just narrowed the map.
          map.resize();
          map.fitBounds(bbox, { padding: 48, maxZoom: 6, animate: motion() });
        });
      },
      flyTo: (center, zoom) => {
        move((map) => map.flyTo({ center, zoom, animate: motion(), essential: false }));
      },
      focusEvent: (point) => {
        move((map) => {
          map.resize(); // measure the container now (see fitBounds)
          map.flyTo({
            center: point,
            zoom: Math.max(map.getZoom(), EVENT_FOCUS_ZOOM),
            animate: motion(),
            essential: false,
          });
        });
      },
    }),
    [],
  );

  // Create the single map instance.
  useEffect(() => {
    const container = containerRef.current;
    if (!container || !hasWebGL()) return;

    const colors = readMapColors();
    colorsRef.current = colors;
    let map: MapLibreMap;
    try {
      map = new MapLibreMap({
        container,
        style: buildBasemapStyle(window.location.origin, colors, latest.current.settings),
        center: latest.current.initialCenter,
        zoom: latest.current.initialZoom,
        ...(latest.current.initialBounds && {
          bounds: latest.current.initialBounds,
          fitBoundsOptions: { padding: 40, maxZoom: 5 },
        }),
        attributionControl: false,
        renderWorldCopies: true,
        interactive: latest.current.interactive ?? true,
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
    map.addControl(new AttributionControl({ compact: false }), 'bottom-right');
    map.getCanvas().setAttribute('aria-describedby', hintId);

    map.on('style.load', () => {
      map.setProjection(toMaplibreProjection(latest.current.projection));
      const css = getComputedStyle(document.documentElement);
      addEventLayers(
        map,
        latest.current.eventPoints,
        {
          ink: css.getPropertyValue('--color-ink').trim(),
          paper: css.getPropertyValue('--color-paper').trim(),
        },
        latest.current.settings.markers,
      );
      addCategoryImages(map)
        .catch((err: unknown) => {
          console.error(err);
        })
        .finally(() => {
          setReady(true);
        });
    });

    map.on('error', (event) => {
      console.error(event.error);
      if ('sourceId' in event || /pmtiles|\.pbf|basemap/i.test(event.error.message)) {
        setError('Some map data failed to load. Check your connection and reload the page.');
      }
    });

    // Idle rotation for decorative previews (paused while the tab is hidden: rAF stops).
    let spin = 0;
    if (latest.current.autoRotate && !prefersReducedMotion()) {
      let last = performance.now();
      const step = (now: number) => {
        const dt = Math.min(now - last, 100);
        last = now;
        const c = map.getCenter();
        map.setCenter([c.lng + dt * 0.004, c.lat]); // ~4°/s
        spin = requestAnimationFrame(step);
      };
      map.once('idle', () => {
        spin = requestAnimationFrame(step);
      });
    }

    if (!(latest.current.interactive ?? true)) {
      return () => {
        cancelAnimationFrame(spin);
        map.remove();
        mapRef.current = null;
        setReady(false);
      };
    }

    // Hover: highlight + tooltip; never changes the selection.
    let hoveredId: string | null = null;
    let frame = 0;
    const showTooltip = (next: Tooltip | null) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        setTooltip(next);
      });
    };
    const clearHover = () => {
      if (hoveredId !== null) map.setFeatureState(countryTarget(hoveredId), { hover: false });
      hoveredId = null;
    };
    const markerAt = (point: { x: number; y: number }) =>
      map.getLayer(EVENT_MARKER_LAYER) &&
      map.getLayoutProperty(EVENT_MARKER_LAYER, 'visibility') !== 'none'
        ? map.queryRenderedFeatures([point.x, point.y], { layers: [EVENT_MARKER_LAYER] })[0]
        : undefined;

    const clusterAt = (point: { x: number; y: number }) =>
      map.getLayer(EVENT_CLUSTER_LAYER) &&
      map.getLayoutProperty(EVENT_CLUSTER_LAYER, 'visibility') !== 'none'
        ? map.queryRenderedFeatures([point.x, point.y], { layers: [EVENT_CLUSTER_LAYER] })[0]
        : undefined;

    map.on('mousemove', (event) => {
      const cluster = clusterAt(event.point);
      if (cluster) {
        clearHover();
        map.getCanvas().style.cursor = 'pointer';
        const count = Number(cluster.properties.point_count);
        showTooltip({
          title: `${count} events`,
          detail: 'Click to zoom in',
          x: event.point.x,
          y: event.point.y,
        });
        return;
      }
      const marker = markerAt(event.point);
      if (marker) {
        clearHover();
        map.getCanvas().style.cursor = 'pointer';
        const category = prop(marker, 'category');
        showTooltip({
          title: prop(marker, 'title') ?? '',
          detail: isCategoryId(category) ? getCategory(category).label : undefined,
          x: event.point.x,
          y: event.point.y,
        });
        return;
      }
      const country = map.queryRenderedFeatures([event.point.x, event.point.y], {
        layers: [COUNTRY_FILL_LAYER],
      })[0];
      const id = country?.id;
      if (typeof id !== 'string') {
        clearHover();
        map.getCanvas().style.cursor = '';
        showTooltip(null);
        return;
      }
      if (id !== hoveredId) {
        clearHover();
        hoveredId = id;
        map.setFeatureState(countryTarget(id), { hover: true });
      }
      map.getCanvas().style.cursor = 'pointer';
      const name = prop(country, 'name');
      showTooltip(name ? { title: name, x: event.point.x, y: event.point.y } : null);
    });
    map.on('mouseout', () => {
      clearHover();
      map.getCanvas().style.cursor = '';
      showTooltip(null);
    });

    // Click: a cluster zooms in; an event marker wins over the country beneath it.
    map.on('click', (event) => {
      const cluster = clusterAt(event.point);
      if (cluster && cluster.geometry.type === 'Point') {
        const center = cluster.geometry.coordinates as [number, number];
        void map
          .getSource<GeoJSONSource>(EVENTS_SOURCE)
          ?.getClusterExpansionZoom(Number(cluster.properties.cluster_id))
          .then((zoom) => {
            map.easeTo({ center, zoom: zoom + 0.25, animate: !prefersReducedMotion() });
          });
        return;
      }
      const eventId = prop(markerAt(event.point), 'id');
      if (eventId) {
        latest.current.onSelectEvent?.(eventId);
        return;
      }
      const country = map.queryRenderedFeatures([event.point.x, event.point.y], {
        layers: [COUNTRY_FILL_LAYER],
      })[0];
      if (typeof country?.id === 'string') latest.current.onSelectCountry?.(country.id);
    });

    map.on('moveend', () => {
      const c = map.getCenter();
      latest.current.onViewChange?.([c.lng, c.lat], map.getZoom());
    });

    return () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(spin);
      map.remove();
      mapRef.current = null;
      setReady(false);
    };
  }, [hintId]);

  // Projection switch: same camera (centre/zoom/bearing), no data reload.
  useEffect(() => {
    if (ready) mapRef.current?.setProjection(toMaplibreProjection(props.projection));
  }, [ready, props.projection]);

  // Once ready (and after the projection is set), run any camera move that was waiting.
  useEffect(() => {
    if (!ready) return;
    readyRef.current = true;
    const map = mapRef.current;
    const queued = queuedMove.current;
    queuedMove.current = null;
    if (map && queued) queued(map);
  }, [ready]);

  // Settings: layer visibility + country fill, applied in place (no style reload).
  const { style, borders, labels, cities, markers } = props.settings;
  useEffect(() => {
    const map = mapRef.current;
    const colors = colorsRef.current;
    if (ready && map && colors)
      applySettings(map, { style, borders, labels, cities, markers }, colors);
  }, [ready, style, borders, labels, cities, markers]);

  // New event data: swap the source's data in place.
  useEffect(() => {
    const map = mapRef.current;
    if (ready && map) setEventData(map, props.eventPoints);
  }, [ready, props.eventPoints]);

  // Selected event ring.
  useEffect(() => {
    if (ready)
      mapRef.current?.setFilter(EVENT_SELECTED_LAYER, selectedEventFilter(props.selectedEvent));
  }, [ready, props.selectedEvent]);

  // Selected country highlight.
  useEffect(() => {
    const map = mapRef.current;
    const id = props.selectedCountry;
    if (!ready || !map || !id) return;
    map.setFeatureState(countryTarget(id), { selected: true });
    return () => {
      map.setFeatureState(countryTarget(id), { selected: false });
    };
  }, [ready, props.selectedCountry]);

  return (
    <div className="hg-map relative h-full w-full">
      <div ref={containerRef} className="h-full w-full" data-testid="map" />
      <p
        id={hintId}
        className="hg-keyhint pointer-events-none absolute bottom-3 left-3 z-10 hidden rounded-sm bg-ink px-2.5 py-1.5 text-xs text-paper"
      >
        Arrow keys pan · + and − zoom · Shift + arrows rotate
      </p>
      {interactive && (
        <div className={cx('absolute z-10 flex flex-col gap-1.5', props.controlsClassName)}>
          <IconButton tone="floating" label="Zoom in" onClick={() => mapRef.current?.zoomIn()}>
            <Plus aria-hidden className="size-4" />
          </IconButton>
          <IconButton tone="floating" label="Zoom out" onClick={() => mapRef.current?.zoomOut()}>
            <Minus aria-hidden className="size-4" />
          </IconButton>
          <IconButton
            tone="floating"
            label="Reset north and tilt"
            onClick={() => mapRef.current?.resetNorthPitch()}
          >
            <Compass aria-hidden className="size-4" />
          </IconButton>
          <IconButton
            tone="floating"
            label="Reset view"
            onClick={() =>
              mapRef.current?.flyTo({
                ...DEFAULT_VIEW,
                bearing: 0,
                pitch: 0,
                animate: !prefersReducedMotion(),
              })
            }
          >
            <RotateCcw aria-hidden className="size-4" />
          </IconButton>
          {props.extraControls}
        </div>
      )}
      {tooltip && (
        <div
          role="tooltip"
          className="pointer-events-none absolute z-20 max-w-64 rounded-sm bg-ink px-2.5 py-1.5 text-sm text-paper shadow-float"
          style={{ left: tooltip.x + 14, top: tooltip.y + 14 }}
        >
          <span className="font-semibold">{tooltip.title}</span>
          {tooltip.detail && <span className="block text-xs opacity-80">{tooltip.detail}</span>}
        </div>
      )}
      {error && (
        <div
          role="alert"
          className="absolute inset-x-4 top-20 z-30 mx-auto max-w-md rounded-md border border-danger/40 bg-paper-raised px-4 py-3 text-sm text-ink shadow-panel"
        >
          {error}
        </div>
      )}
    </div>
  );
}
