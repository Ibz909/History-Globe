import type { StyleSpecification } from 'maplibre-gl';

/**
 * Phase 1 proof-of-concept basemap style. Colours are neutral PLACEHOLDERS:
 * the visual identity is designed in Phase 2 and the full style in Phase 3.
 */
export const BASEMAP_SOURCE = 'basemap';
export const COUNTRY_LAYER = 'countries';
export const COUNTRY_FILL_LAYER = 'countries-fill';

const colors = {
  ocean: '#cddde3',
  land: '#efe9dc',
  landHover: '#e3d9c3',
  landSelected: '#d8c49a',
  disputed: '#e6dfd0',
  border: '#9d9585',
  label: '#3b3832',
  halo: '#f7f4ec',
  city: '#5c574d',
};

export function buildBasemapStyle(origin: string): StyleSpecification {
  return {
    version: 8,
    name: 'History Globe POC',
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
    sky: {
      'sky-color': '#0b1a2a',
      'horizon-color': '#c9dbe6',
      'fog-color': '#c9dbe6',
      'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 1, 5, 1, 7, 0],
    },
    layers: [
      { id: 'ocean', type: 'background', paint: { 'background-color': colors.ocean } },
      {
        id: COUNTRY_FILL_LAYER,
        type: 'fill',
        source: BASEMAP_SOURCE,
        'source-layer': COUNTRY_LAYER,
        paint: {
          'fill-color': [
            'case',
            ['boolean', ['feature-state', 'selected'], false],
            colors.landSelected,
            ['boolean', ['feature-state', 'hover'], false],
            colors.landHover,
            colors.land,
          ],
        },
      },
      {
        id: 'disputed-areas',
        type: 'fill',
        source: BASEMAP_SOURCE,
        'source-layer': 'disputed_areas',
        paint: { 'fill-color': colors.disputed, 'fill-opacity': 0.6 },
      },
      {
        id: 'boundaries-international',
        type: 'line',
        source: BASEMAP_SOURCE,
        'source-layer': 'boundaries',
        filter: ['==', ['get', 'disputed'], false],
        paint: {
          'line-color': colors.border,
          'line-width': ['interpolate', ['linear'], ['zoom'], 1, 0.5, 6, 1.4],
        },
      },
      {
        id: 'boundaries-disputed',
        type: 'line',
        source: BASEMAP_SOURCE,
        'source-layer': 'boundaries',
        filter: ['==', ['get', 'disputed'], true],
        paint: {
          'line-color': colors.border,
          'line-width': ['interpolate', ['linear'], ['zoom'], 1, 0.5, 6, 1.2],
          'line-dasharray': [3, 2],
        },
      },
      {
        id: 'cities-dot',
        type: 'circle',
        source: BASEMAP_SOURCE,
        'source-layer': 'cities',
        minzoom: 3,
        paint: {
          'circle-radius': ['case', ['get', 'capital'], 3, 2],
          'circle-color': colors.city,
          'circle-stroke-color': colors.halo,
          'circle-stroke-width': 1,
        },
      },
      {
        id: 'cities-label',
        type: 'symbol',
        source: BASEMAP_SOURCE,
        'source-layer': 'cities',
        minzoom: 3,
        layout: {
          'text-field': ['get', 'name'],
          'text-font': ['Noto Sans Regular'],
          'text-size': ['interpolate', ['linear'], ['zoom'], 3, 10, 8, 13],
          'text-anchor': 'top',
          'text-offset': [0, 0.4],
          'symbol-sort-key': ['get', 'scalerank'],
        },
        paint: {
          'text-color': colors.city,
          'text-halo-color': colors.halo,
          'text-halo-width': 1.2,
        },
      },
      {
        id: 'country-labels',
        type: 'symbol',
        source: BASEMAP_SOURCE,
        'source-layer': 'country_labels',
        layout: {
          'text-field': ['get', 'name'],
          'text-font': ['Noto Sans Bold'],
          'text-size': ['interpolate', ['linear'], ['zoom'], 1, 10, 4, 13, 7, 16],
          'text-max-width': 7,
          'text-letter-spacing': 0.04,
          'symbol-sort-key': ['get', 'labelrank'],
        },
        paint: {
          'text-color': colors.label,
          'text-halo-color': colors.halo,
          'text-halo-width': 1.4,
        },
      },
    ],
  };
}
