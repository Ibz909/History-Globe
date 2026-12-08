import type { StyleSpecification } from 'maplibre-gl';

export const BASEMAP_SOURCE = 'basemap';
export const COUNTRY_LAYER = 'countries';
export const COUNTRY_FILL_LAYER = 'countries-fill';

/** Colours the map needs, resolved from the CSS tokens at runtime (see readMapColors). */
export interface MapColors {
  paper: string;
  ocean: string;
  land: string;
  landHover: string;
  landSelected: string;
  disputed: string;
  border: string;
  label: string;
  inkMuted: string;
}

const TOKEN_FOR: Record<keyof MapColors, string> = {
  paper: '--color-paper',
  ocean: '--color-ocean',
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
  return Object.fromEntries(
    Object.entries(TOKEN_FOR).map(([key, token]) => {
      const value = style.getPropertyValue(token).trim();
      if (!value) throw new Error(`Missing CSS token ${token}`);
      return [key, value];
    }),
  ) as unknown as MapColors;
}

export function buildBasemapStyle(origin: string, c: MapColors): StyleSpecification {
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
        paint: {
          'fill-color': [
            'case',
            ['boolean', ['feature-state', 'selected'], false],
            c.landSelected,
            ['boolean', ['feature-state', 'hover'], false],
            c.landHover,
            c.land,
          ],
        },
      },
      {
        id: 'disputed-areas',
        type: 'fill',
        source: BASEMAP_SOURCE,
        'source-layer': 'disputed_areas',
        paint: { 'fill-color': c.disputed, 'fill-opacity': 0.7 },
      },
      {
        id: 'boundaries-international',
        type: 'line',
        source: BASEMAP_SOURCE,
        'source-layer': 'boundaries',
        filter: ['==', ['get', 'disputed'], false],
        layout: { 'line-join': 'round' },
        paint: {
          'line-color': c.border,
          'line-width': ['interpolate', ['linear'], ['zoom'], 1, 0.4, 6, 1.2],
        },
      },
      {
        id: 'boundaries-disputed',
        type: 'line',
        source: BASEMAP_SOURCE,
        'source-layer': 'boundaries',
        filter: ['==', ['get', 'disputed'], true],
        paint: {
          'line-color': c.border,
          'line-width': ['interpolate', ['linear'], ['zoom'], 1, 0.4, 6, 1.1],
          'line-dasharray': [3, 2],
        },
      },
      {
        id: 'cities-dot',
        type: 'circle',
        source: BASEMAP_SOURCE,
        'source-layer': 'cities',
        minzoom: 3.5,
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
          'text-field': ['get', 'name'],
          'text-font': ['hg-serif-semibold'],
          'text-transform': 'uppercase',
          'text-size': ['interpolate', ['linear'], ['zoom'], 1, 9.5, 4, 12, 7, 15],
          'text-letter-spacing': 0.12,
          'text-max-width': 8,
          'symbol-sort-key': ['get', 'labelrank'],
        },
        paint: { 'text-color': c.label, 'text-halo-color': c.land, 'text-halo-width': 1.2 },
      },
    ],
  };
}
