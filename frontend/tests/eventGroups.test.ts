import { describe, expect, it } from 'vitest';
import { byDate, centuryOf, groupEvents } from '../src/features/events/eventGroups';
import { NO_FILTERS, filterSearch } from '../src/features/filters/filterUrlState';
import type { HistoricalEvent } from '../src/types/event';

const ev = (id: string, year: number, month: number | null = null): HistoricalEvent => ({
  id,
  wikidataId: id,
  title: id,
  wikidataDescription: null,
  category: 'wars',
  start: { year, month, day: null, precision: month ? 'month' : 'year', calendar: 'gregorian' },
  end: null,
  dateDisputed: false,
  locations: [],
  locationNames: [],
  modernCountries: [],
  sourceUrl: '',
});

describe('centuryOf', () => {
  it.each([
    [1, '1st century CE'],
    [100, '1st century CE'],
    [101, '2nd century CE'],
    [1066, '11th century CE'],
    [2001, '21st century CE'],
    [0, '1st century BCE'], // 1 BCE: there is no year 0
    [-99, '1st century BCE'], // 100 BCE
    [-100, '2nd century BCE'], // 101 BCE
    [-489, '5th century BCE'], // 490 BCE (Marathon)
  ])('%i → %s', (year, label) => {
    expect(centuryOf(year).label).toBe(label);
  });
});

describe('groupEvents', () => {
  const groups = groupEvents([
    ev('modern', 1815, 6),
    ev('prehistoric-b', -9999),
    ev('medieval', 1066),
    ev('prehistoric-a', -71859),
    ev('modern-earlier', 1815, 3),
    ev('ancient-bce', -489),
    ev('ancient-ce', 79),
  ]);

  it('orders periods and events by date', () => {
    expect(groups.map((g) => g.period.id)).toEqual(['prehistory', 'ancient', 'medieval', 'modern']);
    const ids = groups.flatMap((g) => g.centuries.flatMap((c) => c.events.map((e) => e.id)));
    expect(ids).toEqual([
      'prehistoric-a',
      'prehistoric-b',
      'ancient-bce',
      'ancient-ce',
      'medieval',
      'modern-earlier',
      'modern',
    ]);
    expect(groups.map((g) => g.count)).toEqual([2, 2, 1, 2]);
  });

  it('splits periods into centuries, except prehistory', () => {
    expect(groups[0]?.centuries.map((c) => c.heading)).toEqual([null]);
    expect(groups[1]?.centuries.map((c) => c.heading)).toEqual([
      '5th century BCE',
      '1st century CE',
    ]);
  });

  it('breaks ties by month, then title', () => {
    expect([ev('b', 5), ev('a', 5)].sort(byDate).map((e) => e.id)).toEqual(['a', 'b']);
  });
});

describe('filterSearch', () => {
  it('carries only the filters', () => {
    expect(filterSearch(NO_FILTERS)).toBe('');
    expect(
      filterSearch({ ...NO_FILTERS, from: -499, to: 99, categories: ['wars'], q: 'siege' }),
    ).toBe('?from=-499&to=99&cat=wars&q=siege');
  });
});
