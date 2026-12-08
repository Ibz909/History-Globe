import { describe, expect, it } from 'vitest';
import { NO_FILTERS, type EventFilters } from '../src/features/filters/filterUrlState';
import type { CategoryId } from '../src/types/event';
import {
  filterEvents,
  searchCountries,
  searchEvents,
  similarity,
  trigrams,
  wordMatch,
  type FilterableEvent,
} from '../src/services/staticFilters';
import fixture from './fixtures/static-parity.json';

/**
 * The browser's filters must give the API's answers (fixture: the API run against the seeded
 * database by `python -m app.export --parity`; regenerate it when the seed or filters change).
 */
const events = fixture.events as FilterableEvent[];

type Params = {
  from?: number;
  to?: number;
  category?: string[];
  continent?: string;
  country?: string;
  q?: string;
};

function toFilters(p: Params): EventFilters {
  return {
    ...NO_FILTERS,
    from: p.from ?? null,
    to: p.to ?? null,
    categories: (p.category ?? []) as CategoryId[],
    continent: (p.continent ?? null) as EventFilters['continent'],
    country: p.country ?? null,
    q: p.q ?? '',
  };
}

describe('pg_trgm port', () => {
  it('pads words like PostgreSQL', () => {
    expect([...trigrams('cat')].sort()).toEqual(['  c', ' ca', 'at ', 'cat']);
    expect(similarity('Rome', 'rome')).toBe(1);
    expect(similarity('Hastings', 'Hastngs')).toBeGreaterThan(0.3);
    expect(similarity('', 'x')).toBe(0);
  });

  it('matches words with websearch syntax', () => {
    expect(wordMatch('Battle of Hastings', 'hastings battle')).toBe(true);
    expect(wordMatch('Battle of Hastings', 'battle -hastings')).toBe(false);
    expect(wordMatch('Battle of Hastings', 'siege or hastings')).toBe(true);
    expect(wordMatch('Battle of Hastings', 'siege')).toBe(false);
  });
});

describe('filters match the API', () => {
  for (const c of fixture.cases) {
    const p = c.params as Params;
    it(`events ${JSON.stringify(p)}`, () => {
      const ids = filterEvents(events, toFilters(p)).map((e) => e.id);
      if (p.q) {
        // Same events; the API also weighs full-text rank, so only the set must agree.
        expect([...ids].sort()).toEqual([...c.ids].sort());
      } else {
        expect(ids).toEqual(c.ids);
      }
    });
  }
});

describe('grouped search matches the API', () => {
  for (const s of fixture.searches) {
    it(`search "${s.q}"`, () => {
      expect(searchCountries(fixture.countries, s.q).map((c) => c.id)).toEqual(s.countries);
      expect(searchEvents(events, s.q).map((e) => e.id)).toEqual(s.events);
    });
  }
});
