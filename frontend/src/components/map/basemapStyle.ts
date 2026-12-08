import type {
  DataDrivenPropertyValueSpecification,
  ExpressionSpecification,
  Map as MapLibreMap,
  StyleSpecification,
} from 'maplibre-gl';
import { ANCIENT_PLACES_END } from '../../features/map/historicalBorders';
import type { MapSettings, MapStyleId } from '../../store/mapSettings';

export const BASEMAP_SOURCE = 'basemap';
export const HISTORY_SOURCE = 'history';
export const POLITY_FILL_LAYER = 'polities-fill';
export const COUNTRY_LAYER = 'countries';
export const COUNTRY_FILL_LAYER = 'countries-fill';

/** Colours the map needs, resolved from the CSS tokens at runtime (see readMapColors). */
export interface MapColors {
  paper: string;
  ocean: string;
  oceanLabel: string;
  coast: string;
  land: string;
  landHover: string;
  landSelected: string;
  disputed: string;
  border: string;
  label: string;
  inkMuted: string;
  political: string[];
}

const TOKEN_FOR: Record<Exclude<keyof MapColors, 'political'>, string> = {
  paper: '--color-paper',
  ocean: '--color-ocean',
  oceanLabel: '--color-ocean-label',
  coast: '--color-coast',
  land: '--color-land',
  landHover: '--color-land-hover',
  landSelected: '--color-land-selected',
  disputed: '--color-paper-sunken',
  border: '--color-map-border',
  label: '--color-map-label',
  inkMuted: '--color-ink-muted',
};

export function readMapColors(root: HTMLElement = document.documentElement): MapColors {
  const style = getComputedStyle(root);
  const read = (token: string) => {
    const value = style.getPropertyValue(token).trim();
    if (!value) throw new Error(`Missing CSS token ${token}`);
    return value;
  };
  const colors = Object.fromEntries(
    Object.entries(TOKEN_FOR).map(([key, token]) => [key, read(token)]),
  ) as Omit<MapColors, 'political'>;
  return { ...colors, political: [1, 2, 3, 4, 5, 6, 7].map((i) => read(`--color-pol-${i}`)) };
}

/** Layer ids switched by each settings toggle (visibility only: no data reload). */
export const LAYER_GROUPS = {
  borders: ['disputed-areas', 'boundaries-international', 'boundaries-disputed'],
  labels: ['country-labels', 'marine-labels'],
  cities: ['cities-dot', 'cities-label'],
  markers: ['event-markers', 'event-selected', 'event-clusters', 'event-cluster-count'],
} as const satisfies Record<Exclude<keyof MapSettings, 'style'>, readonly string[]>;

export const visibility = (on: boolean) => (on ? 'visible' : 'none');

/** Country fill for a style; hover and selection look the same in every style. */
export function countryFill(
  style: MapStyleId,
  c: MapColors,
): DataDrivenPropertyValueSpecification<string> {
  const base: ExpressionSpecification | string =
    style === 'political'
      ? ([
          'match',
          ['get', 'mapcolor7'],
          ...c.political.flatMap((col, i) => [i + 1, col]),
          c.land,
        ] as unknown as ExpressionSpecification)
      : c.land;
  return [
    'case',
    ['boolean', ['feature-state', 'selected'], false],
    c.landSelected,
    ['boolean', ['feature-state', 'hover'], false],
    c.landHover,
    base,
  ];
}

/** Historical geography layers (Cliopatria polities, Pleiades places), shown together. */
const POLITY_LAYERS = [POLITY_FILL_LAYER, 'polities-line', 'polity-labels'] as const;
const ANCIENT_PLACE_LAYERS = ['ancient-places'] as const;
const ANCIENT_DOT = 'ancient-dot';
export const HISTORY_LAYERS = [...POLITY_LAYERS, ...ANCIENT_PLACE_LAYERS] as const;

/** Modern layers that give way while historical borders are on (names would contradict). */
const MODERN_NAME_LAYERS = ['country-labels', 'cities-dot', 'cities-label'] as const;
const MODERN_BORDER_LAYERS = ['boundaries-international', 'boundaries-disputed'] as const;
const MODERN_BORDER_OPACITY = { on: 0.35, off: 1 };

/** Features whose span (astronomical years, inclusive) contains `year`; none when null. */
export function historicalFilter(year: number | null): ExpressionSpecification {
  if (year === null) return ['boolean', false];
  return ['all', ['<=', ['get', 'from'], year], ['>=', ['get', 'to'], year]];
}

/** The dot drawn under each ancient place name (added at style load). */
export function addAncientPlaceImage(map: MapLibreMap, c: MapColors) {
  if (map.hasImage(ANCIENT_DOT)) return;
  const size = 12; // device pixels at pixelRatio 2: a 6 px dot
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size / 2 - 2, 0, Math.PI * 2);
  ctx.fillStyle = c.inkMuted;
  ctx.strokeStyle = c.paper;
  ctx.lineWidth = 2;
  ctx.fill();
  ctx.stroke();
  map.addImage(ANCIENT_DOT, ctx.getImageData(0, 0, size, size), { pixelRatio: 2 });
}

/**
 * Applies the historical layer state in place: visibility, year filter and the modern layers
 * (land turns blank so polities stand out; modern names hide; modern borders dim).
 */
export function applyHistorical(
  map: MapLibreMap,
  on: boolean,
  year: number | null,
  settings: MapSettings,
  c: MapColors,
) {
  if (on && map.getLayer(COUNTRY_FILL_LAYER)) {
    map.setPaintProperty(COUNTRY_FILL_LAYER, 'fill-color', c.paper);
  }
  const shown = on ? year : null;
  const ancient = shown !== null && shown <= ANCIENT_PLACES_END ? shown : null;
  for (const id of HISTORY_LAYERS) {
    if (!map.getLayer(id)) continue;
    map.setLayoutProperty(id, 'visibility', visibility(on));
    map.setFilter(id, historicalFilter(id.startsWith('ancient') ? ancient : shown));
  }
  for (const id of MODERN_NAME_LAYERS) {
    const group = id === 'country-labels' ? 'labels' : 'cities';
    if (map.getLayer(id))
      map.setLayoutProperty(id, 'visibility', visibility(!on && settings[group]));
  }
  for (const id of MODERN_BORDER_LAYERS) {
    if (map.getLayer(id))
      map.setPaintProperty(
        id,
        'line-opacity',
        on ? MODERN_BORDER_OPACITY.on : MODERN_BORDER_OPACITY.off,
      );
  }
}

/** Id of the layer event markers are inserted below (markers never hide city/country labels). */
export const MARKERS_BEFORE_LAYER = 'cities-dot';

export function buildBasemapStyle(
  origin: string,
  c: MapColors,
  settings: MapSettings,
): StyleSpecification {
  const vis = (group: keyof typeof LAYER_GROUPS) => visibility(settings[group]);
  const isOcean: ExpressionSpecification = ['==', ['get', 'featurecla'], 'ocean'];
  return {
    version: 8,
    name: 'History Globe',
    glyphs: `${origin}/fonts/{fontstack}/{range}.pbf`,
    sources: {
      [BASEMAP_SOURCE]: {
        type: 'vector',
        url: `pmtiles://${origin}/map-assets/basemap.pmtiles`,
        promoteId: { [COUNTRY_LAYER]: 'adm0_a3' },
        attribution:
          '<a href="https://www.naturalearthdata.com/" target="_blank" rel="noopener">Natural Earth</a> (public domain). Modern borders.',
      },
      // Tiles load only while a layer from it is visible (the historical borders toggle).
      [HISTORY_SOURCE]: {
        type: 'vector',
        url: `pmtiles://${origin}/map-assets/history.pmtiles`,
        attribution:
          'Historical borders: <a href="https://github.com/Seshat-Global-History-Databank/cliopatria" target="_blank" rel="noopener">Cliopatria</a> (Seshat, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>). Ancient places: <a href="https://pleiades.stoa.org/" target="_blank" rel="noopener">Pleiades</a> (<a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener">CC BY 3.0</a>).',
      },
    },
    // The globe sits on the page like an object: space is paper, with a faint blue rim.
    sky: {
      'sky-color': c.paper,
      'horizon-color': c.ocean,
      'fog-color': c.paper,
      'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 0.6, 4, 0.4, 6, 0],
    },
    layers: [
      { id: 'ocean', type: 'background', paint: { 'background-color': c.ocean } },
      {
        id: COUNTRY_FILL_LAYER,
        type: 'fill',
        source: BASEMAP_SOURCE,
        'source-layer': COUNTRY_LAYER,
        paint: { 'fill-color': countryFill(settings.style, c) },
      },
      {
        id: POLITY_FILL_LAYER,
        type: 'fill',
        source: HISTORY_SOURCE,
        'source-layer': 'polities',
        filter: historicalFilter(null),
        layout: { visibility: 'none' },
        paint: {
          'fill-color': [
            'match',
            ['get', 'c'],
            ...c.political.flatMap((col, i) => [i, col]),
            c.land,
          ] as unknown as ExpressionSpecification,
          'fill-opacity': 0.92,
        },
      },
      {
        id: 'coastline',
        type: 'line',
        source: BASEMAP_SOURCE,
        'source-layer': 'coastline',
        layout: { 'line-join': 'round' },
        paint: {
          'line-color': c.coast,
          'line-width': ['interpolate', ['linear'], ['zoom'], 0, 0.3, 4, 0.7, 8, 1.2],
        },
      },
      {
        id: 'polities-line',
        type: 'line',
        source: HISTORY_SOURCE,
        'source-layer': 'polities',
        filter: historicalFilter(null),
        layout: { 'line-join': 'round', visibility: 'none' },
        paint: {
          'line-color': c.label,
          'line-opacity': 0.55,
          'line-width': ['interpolate', ['linear'], ['zoom'], 1, 0.4, 6, 1.1],
        },
      },
      {
        id: 'disputed-areas',
        type: 'fill',
        source: BASEMAP_SOURCE,
        'source-layer': 'disputed_areas',
        layout: { visibility: vis('borders') },
        paint: { 'fill-color': c.disputed, 'fill-opacity': 0.7 },
      },
      {
        id: 'boundaries-international',
        type: 'line',
        source: BASEMAP_SOURCE,
        'source-layer': 'boundaries',
        filter: ['==', ['get', 'disputed'], false],
        layout: { 'line-join': 'round', visibility: vis('borders') },
        paint: {
          'line-color': c.border,
          'line-width': ['interpolate', ['linear'], ['zoom'], 1, 0.45, 6, 1.3],
        },
      },
      {
        id: 'boundaries-disputed',
        type: 'line',
        source: BASEMAP_SOURCE,
        'source-layer': 'boundaries',
        filter: ['==', ['get', 'disputed'], true],
        layout: { visibility: vis('borders') },
        paint: {
          'line-color': c.border,
          'line-width': ['interpolate', ['linear'], ['zoom'], 1, 0.45, 6, 1.2],
          'line-dasharray': [3, 2],
        },
      },
      {
        id: 'marine-labels',
        type: 'symbol',
        source: BASEMAP_SOURCE,
        'source-layer': 'marine_labels',
        layout: {
          visibility: vis('labels'),
          'text-field': ['get', 'name'],
          'text-font': ['hg-serif-italic'],
          'text-size': [
            'interpolate',
            ['linear'],
            ['zoom'],
            1,
            ['case', isOcean, 12, 9.5],
            6,
            ['case', isOcean, 17, 13],
          ],
          'text-letter-spacing': ['case', isOcean, 0.18, 0.06],
          'text-max-width': 7,
          'symbol-sort-key': ['get', 'scalerank'],
        },
        paint: { 'text-color': c.oceanLabel, 'text-halo-color': c.ocean, 'text-halo-width': 1 },
      },
      {
        id: 'cities-dot',
        type: 'circle',
        source: BASEMAP_SOURCE,
        'source-layer': 'cities',
        minzoom: 3.5,
        layout: { visibility: vis('cities') },
        paint: {
          'circle-radius': ['case', ['get', 'capital'], 2.75, 2],
          'circle-color': c.inkMuted,
          'circle-stroke-color': c.paper,
          'circle-stroke-width': 1,
        },
      },
      {
        id: 'cities-label',
        type: 'symbol',
        source: BASEMAP_SOURCE,
        'source-layer': 'cities',
        minzoom: 3.5,
        layout: {
          visibility: vis('cities'),
          'text-field': ['get', 'name'],
          'text-font': [
            'case',
            ['get', 'capital'],
            ['literal', ['hg-sans-semibold']],
            ['literal', ['hg-sans-regular']],
          ],
          'text-size': ['interpolate', ['linear'], ['zoom'], 3.5, 11, 8, 14],
          'text-anchor': 'top',
          'text-offset': [0, 0.35],
          'symbol-sort-key': ['get', 'scalerank'],
        },
        paint: { 'text-color': c.inkMuted, 'text-halo-color': c.paper, 'text-halo-width': 1.2 },
      },
      {
        // One symbol per place: the dot and its name are placed (or hidden) together, so dense
        // areas thin out instead of filling with dots.
        id: 'ancient-places',
        type: 'symbol',
        source: HISTORY_SOURCE,
        'source-layer': 'ancient_places',
        minzoom: 3.5,
        filter: historicalFilter(null),
        layout: {
          visibility: 'none',
          'icon-image': ANCIENT_DOT,
          'text-field': ['get', 'name'],
          'text-font': ['hg-serif-italic'],
          'text-size': ['interpolate', ['linear'], ['zoom'], 3.5, 11, 8, 14],
          'text-anchor': 'top',
          'text-offset': [0, 0.45],
          'text-padding': 4,
          // Better-attested places first (a display order only, not a ranking of importance).
          'symbol-sort-key': ['-', 0, ['get', 'n']],
        },
        paint: { 'text-color': c.inkMuted, 'text-halo-color': c.paper, 'text-halo-width': 1.2 },
      },
      {
        id: 'polity-labels',
        type: 'symbol',
        source: HISTORY_SOURCE,
        'source-layer': 'polity_labels',
        filter: historicalFilter(null),
        layout: {
          visibility: 'none',
          'text-field': ['get', 'name'],
          'text-font': ['hg-serif-semibold'],
          // Larger territories get larger labels and are placed first.
          'text-size': ['interpolate', ['linear'], ['get', 'area'], 0, 10, 500000, 12, 5000000, 15],
          'text-max-width': 8,
          'text-padding': 3,
          'symbol-sort-key': ['-', 0, ['get', 'area']],
        },
        paint: { 'text-color': c.label, 'text-halo-color': c.land, 'text-halo-width': 1.2 },
      },
      {
        id: 'country-labels',
        type: 'symbol',
        source: BASEMAP_SOURCE,
        'source-layer': 'country_labels',
        layout: {
          visibility: vis('labels'),
          'text-field': ['get', 'name'],
          'text-font': ['hg-serif-semibold'],
          'text-transform': 'uppercase',
          // Larger countries (low labelrank) get larger labels.
          'text-size': [
            'interpolate',
            ['linear'],
            ['zoom'],
            1,
            ['case', ['<=', ['get', 'labelrank'], 2], 10.5, 9],
            4,
            ['case', ['<=', ['get', 'labelrank'], 3], 13.5, 11.5],
            7,
            ['case', ['<=', ['get', 'labelrank'], 4], 17, 14],
          ],
          'text-letter-spacing': 0.12,
          'text-max-width': 8,
          'text-padding': 3,
          'symbol-sort-key': ['get', 'labelrank'],
        },
        paint: { 'text-color': c.label, 'text-halo-color': c.land, 'text-halo-width': 1.2 },
      },
    ],
  };
}
