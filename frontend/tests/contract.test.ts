import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CATEGORIES } from '../src/features/events/categories';
import { fromDetail, fromSummary } from '../src/features/events/adapters';
import type { ApiEventDetail } from '../src/types/api';

const reference = JSON.parse(
  readFileSync(resolve(process.cwd(), '../data/reference/categories.json'), 'utf8'),
) as { categories: { id: string; label: string; icon: string }[] };

describe('shared contracts', () => {
  it('frontend categories match data/reference/categories.json', () => {
    expect(CATEGORIES.map((c) => ({ id: c.id, label: c.label, icon: c.iconName }))).toEqual(
      reference.categories,
    );
  });
});

const detail: ApiEventDetail = {
  id: 'Q31900',
  title: 'Battle of Marathon',
  category: 'wars',
  start: {
    year: -489,
    month: 9,
    day: 12,
    precision: 'day',
    calendar: 'julian',
    approximate: false,
  },
  end: null,
  date_uncertain: true,
  continent: 'Europe',
  period: 'ancient',
  location: { lng: 23.98, lat: 38.12 },
  content_notice: false,
  status: 'imported',
  wikidata_id: 'Q31900',
  alt_names: [],
  description: '490 BCE battle in the Greco-Persian wars',
  summary: null,
  significance: null,
  date_property: 'P585',
  date_variants: [],
  locations: [{ lng: 23.98, lat: 38.12 }],
  location_names: ['Marathon'],
  countries: [{ id: 'GRC', name: 'Greece' }],
  historical_context: [],
  participants: [],
  sources: [
    {
      kind: 'wikidata',
      url: 'https://www.wikidata.org/wiki/Q31900',
      licence: 'CC0-1.0',
      use: 'facts',
      retrieved: null,
    },
    {
      kind: 'wikipedia',
      url: 'https://en.wikipedia.org/wiki/Battle_of_Marathon',
      licence: 'CC-BY-SA-4.0',
      use: 'reference link only',
      retrieved: null,
    },
  ],
  licence: 'CC0-1.0',
  retrieved: '2026-11-28T00:00:00+00:00',
};

describe('API adapters', () => {
  it('maps a summary without inventing detail fields', () => {
    const e = fromSummary(detail);
    expect(e.dateDisputed).toBe(true);
    expect(e.locations).toEqual([{ lng: 23.98, lat: 38.12 }]);
    expect(e.wikidataDescription).toBeNull();
    expect(e.modernCountries).toEqual([]);
  });

  it('maps a detail with sources and countries', () => {
    const e = fromDetail(detail);
    expect(e.modernCountries).toEqual(['Greece']);
    expect(e.sourceUrl).toBe('https://www.wikidata.org/wiki/Q31900');
    expect(e.wikipediaUrl).toBe('https://en.wikipedia.org/wiki/Battle_of_Marathon');
    expect(e.start.year).toBe(-489);
  });
});
