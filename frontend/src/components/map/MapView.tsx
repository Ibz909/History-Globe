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
import { Compass, ExternalLink, Minus, Plus, RotateCcw, X } from 'lucide-react';
import './maplibreWorker';
import { Protocol } from 'pmtiles';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { FeatureCollection, Point as GeoPoint } from 'geojson';
import { getCategory, isCategoryId } from '../../features/events/categories';
import { spanText } from '../../features/map/historicalBorders';
import type { MapSettings } from '../../store/mapSettings';
import type { ProjectionMode } from '../../utils/mapUrlState';
import { IconButton } from '../ui/IconButton';
import { cx } from '../ui/cx';
import {
  BASEMAP_SOURCE,
  COUNTRY_FILL_LAYER,
  COUNTRY_LAYER,
  LAYER_GROUPS,
  POLITY_FILL_LAYER,
  addAncientPlaceImage,
  applyHistorical,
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

/** Absolute URL of the site's root, without a trailing slash (`/History-Globe` on GitHub Pages). */
const siteRoot = () =>
  new URL(import.meta.env.BASE_URL, window.location.origin).href.replace(/\/$/, '');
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
  /** Historical borders layer: null/absent = off; `year` null = on, but no year chosen yet. */
  historical?: { year: number | null } | null;
}

/** A historical polity the reader clicked (Cliopatria row), shown in a small card. */
interface PolityCard {
  name: string;
  from: number;
  to: number;
  wikidata: string | null;
  /** The modern country under the same point, so it can still be opened. */
  country: { id: string; name: string } | null;
  /** Card position in the map container (already kept inside it). */
  left: number;
  top: number;
  /** Opened with Enter: focus moves into the card, and back to the map when it closes. */
  viaKeyboard: boolean;
}

const CARD = { width: 256, height: 180, gap: 12 };

/** Beside the clicked point, flipped to the other side near the right or bottom edge. */
function cardPosition(point: { x: number; y: number }, container: HTMLElement) {
  const { clientWidth: w, clientHeight: h } = container;
  const right = point.x + CARD.gap + CARD.width <= w;
  const below = point.y + CARD.gap + CARD.height <= h;
  return {
    left: right ? point.x + CARD.gap : Math.max(8, point.x - CARD.gap - CARD.width),
    top: below ? point.y + CARD.gap : Math.max(8, point.y - CARD.gap - CARD.height),
  };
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

const num = (f: { properties: Record<string, unknown> } | undefined, key: string) => {
  const value = f?.properties[key];
  return typeof value === 'number' ? value : null;
};

const QID = /^Q[1-9][0-9]*$/;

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
  const [polity, setPolity] = useState<PolityCard | null>(null);
  const polityCloseRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (polity?.viaKeyboard) polityCloseRef.current?.focus();
  }, [polity]);
  const closePolity = () => {
    const back = polity?.viaKeyboard;
    setPolity(null);
    if (back) mapRef.current?.getCanvas().focus();
  };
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
        style: buildBasemapStyle(siteRoot(), colors, latest.current.settings),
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
    // A plain signal of what the map is doing, for end-to-end tests and tooling: "loading" until
    // the first full render, "busy" while moving or fetching tiles, "idle" when settled.
    const setState = (state: 'busy' | 'idle') => {
      container.dataset.mapState = state;
    };
    container.dataset.mapState = 'loading';
    map.on('idle', () => {
      setState('idle');
    });
    map.on('movestart', () => {
      setState('busy');
    });
    map.on('dataloading', () => {
      if (container.dataset.mapState !== 'loading') setState('busy');
    });
    map.getCanvas().setAttribute('aria-describedby', hintId);

    map.on('style.load', () => {
      map.setProjection(toMaplibreProjection(latest.current.projection));
      addAncientPlaceImage(map, colors);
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

    const polityAt = (point: { x: number; y: number }) =>
      map.getLayer(POLITY_FILL_LAYER) &&
      map.getLayoutProperty(POLITY_FILL_LAYER, 'visibility') !== 'none'
        ? map.queryRenderedFeatures([point.x, point.y], { layers: [POLITY_FILL_LAYER] })[0]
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
      const historic = polityAt(event.point);
      if (historic) {
        clearHover();
        map.getCanvas().style.cursor = 'pointer';
        const from = num(historic, 'from');
        const to = num(historic, 'to');
        showTooltip({
          title: prop(historic, 'name') ?? '',
          detail: from !== null && to !== null ? spanText(from, to) : undefined,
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
      // With historical borders showing, land outside every polity is named as modern.
      const historicalYear = latest.current.historical?.year ?? null;
      showTooltip(
        name
          ? {
              title: name,
              detail:
                historicalYear !== null
                  ? 'Modern country · no state recorded here for this year'
                  : undefined,
              x: event.point.x,
              y: event.point.y,
            }
          : null,
      );
    });
    map.on('mouseout', () => {
      clearHover();
      map.getCanvas().style.cursor = '';
      showTooltip(null);
    });

    // Click (or Enter on the focused map, for its centre): a cluster zooms in; an event marker
    // wins over the country beneath it.
    const activate = (point: { x: number; y: number }, viaKeyboard: boolean) => {
      const cluster = clusterAt(point);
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
      const eventId = prop(markerAt(point), 'id');
      if (eventId) {
        latest.current.onSelectEvent?.(eventId);
        return;
      }
      const country = map.queryRenderedFeatures([point.x, point.y], {
        layers: [COUNTRY_FILL_LAYER],
      })[0];
      // With historical borders on, a click names the polity; the modern country stays one
      // click away in its card.
      const historic = polityAt(point);
      const from = num(historic, 'from');
      const to = num(historic, 'to');
      if (historic && from !== null && to !== null) {
        const wd = prop(historic, 'wd');
        const countryName = prop(country, 'name');
        setPolity({
          name: prop(historic, 'name') ?? '',
          from,
          to,
          wikidata: wd && QID.test(wd) ? wd : null,
          country:
            typeof country?.id === 'string' && countryName
              ? { id: country.id, name: countryName }
              : null,
          ...cardPosition(point, map.getContainer()),
          viaKeyboard,
        });
        showTooltip(null);
        return;
      }
      setPolity(null);
      if (typeof country?.id === 'string') latest.current.onSelectCountry?.(country.id);
    };
    map.on('click', (event) => {
      activate(event.point, false);
    });
    map.getCanvas().addEventListener('keydown', (event) => {
      if (event.key !== 'Enter') return;
      // Focus may move into the card this turn; without this, the same Enter would "click"
      // the newly focused Close button.
      event.preventDefault();
      const canvas = map.getCanvas();
      activate({ x: canvas.clientWidth / 2, y: canvas.clientHeight / 2 }, true);
    });
    // The card points at a spot on the map: it closes when the map moves.
    map.on('movestart', () => {
      setPolity(null);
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

  // Settings and the historical layer: visibility, fills and the year filter, applied in place
  // (no style reload). Historical last: it hides modern names that settings would show.
  const { style, borders, labels, cities, markers } = props.settings;
  const historicalOn = Boolean(props.historical);
  const historicalYear = props.historical?.year ?? null;
  useEffect(() => {
    const map = mapRef.current;
    const colors = colorsRef.current;
    if (!ready || !map || !colors) return;
    const current = { style, borders, labels, cities, markers };
    applySettings(map, current, colors);
    applyHistorical(map, historicalOn, historicalYear, current, colors);
  }, [ready, style, borders, labels, cities, markers, historicalOn, historicalYear]);

  // A polity card describes one year's map: it closes when that changes.
  const [polityKey, setPolityKey] = useState(`${historicalOn}:${historicalYear}`);
  if (polityKey !== `${historicalOn}:${historicalYear}`) {
    setPolityKey(`${historicalOn}:${historicalYear}`);
    setPolity(null);
  }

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
        Arrow keys pan · + and − zoom · Shift + arrows rotate · Enter selects what is at the centre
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
      {polity && (
        <section
          aria-label={`Historical polity: ${polity.name}`}
          className="absolute z-20 w-64 rounded-md border border-rule bg-paper-raised p-3 text-sm shadow-panel"
          style={{ left: polity.left, top: polity.top }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') closePolity();
          }}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="font-serif text-base font-semibold">{polity.name}</p>
              <p className="text-ink-muted">This territory: {spanText(polity.from, polity.to)}</p>
            </div>
            <IconButton ref={polityCloseRef} label="Close" onClick={closePolity}>
              <X aria-hidden className="size-4" />
            </IconButton>
          </div>
          <ul className="mt-2 space-y-1">
            {polity.wikidata && (
              <li>
                <a
                  href={`https://www.wikidata.org/wiki/${polity.wikidata}`}
                  target="_blank"
                  rel="noopener"
                  className="inline-flex items-center gap-1 text-focus underline decoration-focus/40 underline-offset-2"
                >
                  Wikidata {polity.wikidata}
                  <ExternalLink aria-hidden className="size-3.5" />
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              </li>
            )}
            {polity.country && (
              <li>
                <button
                  type="button"
                  className="text-focus underline decoration-focus/40 underline-offset-2"
                  onClick={() => {
                    const id = polity.country?.id;
                    setPolity(null);
                    if (id) latest.current.onSelectCountry?.(id);
                  }}
                >
                  {polity.country.name} today (modern borders)
                </button>
              </li>
            )}
          </ul>
          <p className="mt-2 text-xs text-ink-muted">
            Approximate borders · Cliopatria (CC BY 4.0)
          </p>
        </section>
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
