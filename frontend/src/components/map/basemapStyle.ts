import type {
  DataDrivenPropertyValueSpecification,
  ExpressionSpecification,
  StyleSpecification,
} from 'maplibre-gl';
import type { MapSettings, MapStyleId } from '../../store/mapSettings';

export const BASEMAP_SOURCE = 'basemap';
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
