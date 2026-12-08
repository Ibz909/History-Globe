import type { Map as MapLibreMap } from 'maplibre-gl';
import { describe, expect, it } from 'vitest';
import {
  HISTORY_LAYERS,
  HISTORY_SOURCE,
  applyHistorical,
  buildBasemapStyle,
  historicalFilter,
  type MapColors,
} from '../src/components/map/basemapStyle';
import {
  ANCIENT_PLACES_END,
  CLIOPATRIA_COVERAGE,
  bordersCaption,
  bordersYear,
  inCoverage,
  spanText,
} from '../src/features/map/historicalBorders';
import { DEFAULT_MAP_SETTINGS } from '../src/store/mapSettings';

describe('bordersYear', () => {
  it('prefers the selected event, then playback, then the range start', () => {
    expect(bordersYear({ eventStart: 1066, playYear: 1100, rangeFrom: 1000 })).toEqual({
      year: 1066,
      source: 'event',
    });
    expect(bordersYear({ eventStart: null, playYear: 1100, rangeFrom: 1000 })).toEqual({
      year: 1100,
      source: 'playback',
    });
    expect(bordersYear({ eventStart: null, playYear: null, rangeFrom: -43 })).toEqual({
      year: -43,
      source: 'range',
    });
    expect(bordersYear({ eventStart: null, playYear: null, rangeFrom: null })).toBeNull();
  });
});

describe('bordersCaption', () => {
  it('asks for a year when none is chosen', () => {
    expect(bordersCaption(null).title).toBe('Choose a year on the timeline to see borders');
  });

  it('names the year as approximate, in historical notation', () => {
    expect(bordersCaption({ year: -43, source: 'range' })).toEqual({
      title: 'Borders c. 44 BCE (approximate)',
      detail: 'Year from the start of the time range.',
    });
  });

  it('says when the year is outside Cliopatria', () => {
    const caption = bordersCaption({ year: -5000, source: 'event' });
    expect(caption.title).toBe('No historical borders for 5001 BCE');
    expect(caption.detail).toBe('Cliopatria covers 3400 BCE – 2024 CE.');
  });

  it('coverage and spans use astronomical years without showing year 0', () => {
    expect(inCoverage(CLIOPATRIA_COVERAGE.from)).toBe(true);
    expect(inCoverage(2025)).toBe(false);
    expect(spanText(0, 4)).toBe('c. 1 BCE – 4 CE');
    expect(spanText(1066, 1066)).toBe('c. 1066 CE');
  });
});

const colors: MapColors = {
  paper: '#fff',
  ocean: '#00f',
  oceanLabel: '#003',
  coast: '#0aa',
  land: '#eee',
  landHover: '#ddd',
  landSelected: '#ccc',
  disputed: '#bbb',
  border: '#777',
  label: '#333',
  inkMuted: '#666',
  political: ['#1', '#2', '#3', '#4', '#5', '#6', '#7'],
};

function fakeMap() {
  const layout = new Map<string, unknown>();
  const paint = new Map<string, unknown>();
  const filters = new Map<string, unknown>();
  const map = {
    getLayer: () => ({}),
    setLayoutProperty: (id: string, name: string, value: unknown) =>
      layout.set(`${id}.${name}`, value),
    setPaintProperty: (id: string, name: string, value: unknown) =>
      paint.set(`${id}.${name}`, value),
    setFilter: (id: string, value: unknown) => filters.set(id, value),
  };
  return { map: map as unknown as MapLibreMap, layout, paint, filters };
}

describe('historical style', () => {
  it('adds the history source with every layer hidden until switched on', () => {
    const style = buildBasemapStyle('http://x', colors, DEFAULT_MAP_SETTINGS);
    expect(style.sources[HISTORY_SOURCE]).toMatchObject({
      url: 'pmtiles://http://x/map-assets/history.pmtiles',
    });
    const ids = style.layers.map((l) => l.id);
    for (const id of HISTORY_LAYERS) {
      const layer = style.layers.find((l) => l.id === id);
      expect(layer?.layout).toMatchObject({ visibility: 'none' });
      expect(ids.indexOf(id)).toBeGreaterThan(ids.indexOf('countries-fill'));
    }
  });

  it('filters by an inclusive span, or shows nothing without a year', () => {
    expect(historicalFilter(1066)).toEqual([
      'all',
      ['<=', ['get', 'from'], 1066],
      ['>=', ['get', 'to'], 1066],
    ]);
    expect(historicalFilter(null)).toEqual(['boolean', false]);
  });

  it('switching on shows the year, blanks modern land, hides modern names, dims borders', () => {
    const { map, layout, paint, filters } = fakeMap();
    applyHistorical(map, true, 1066, DEFAULT_MAP_SETTINGS, colors);
    expect(layout.get('polities-fill.visibility')).toBe('visible');
    expect(filters.get('polities-fill')).toEqual(historicalFilter(1066));
    expect(filters.get('ancient-places')).toEqual(historicalFilter(null)); // after AD 640
    expect(paint.get('countries-fill.fill-color')).toBe(colors.paper);
    expect(layout.get('country-labels.visibility')).toBe('none');
    expect(layout.get('cities-label.visibility')).toBe('none');
    expect(paint.get('boundaries-international.line-opacity')).toBe(0.35);
  });

  it('ancient places show up to the end of Late Antiquity', () => {
    const { map, filters } = fakeMap();
    applyHistorical(map, true, ANCIENT_PLACES_END, DEFAULT_MAP_SETTINGS, colors);
    expect(filters.get('ancient-places')).toEqual(historicalFilter(ANCIENT_PLACES_END));
  });

  it('switching off restores modern names from settings and full borders', () => {
    const { map, layout, paint } = fakeMap();
    applyHistorical(map, false, 1066, { ...DEFAULT_MAP_SETTINGS, cities: false }, colors);
    expect(layout.get('polities-fill.visibility')).toBe('none');
    expect(layout.get('country-labels.visibility')).toBe('visible');
    expect(layout.get('cities-label.visibility')).toBe('none');
    expect(paint.get('boundaries-international.line-opacity')).toBe(1);
    expect(paint.has('countries-fill.fill-color')).toBe(false); // left to applySettings
  });
});
