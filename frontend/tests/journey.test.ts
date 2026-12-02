import { describe, expect, it } from 'vitest';
import { parseFilters } from '../src/features/filters/filterUrlState';
import {
  parseJourney,
  stepFilters,
  stepParams,
  writeJourney,
} from '../src/features/collections/journey';

describe('journey URL state', () => {
  it('parses a slug and a 1-based step, clamping bad steps', () => {
    expect(parseJourney(new URLSearchParams('journey=space-race&step=3'))).toEqual({
      slug: 'space-race',
      step: 3,
    });
    expect(parseJourney(new URLSearchParams('journey=space-race'))?.step).toBe(1);
    expect(parseJourney(new URLSearchParams('journey=space-race&step=0'))?.step).toBe(1);
    expect(parseJourney(new URLSearchParams('journey=space-race&step=x'))?.step).toBe(1);
  });

  it('rejects malformed slugs', () => {
    for (const bad of ['', 'Space_Race', '../x', 'a--b', '-a']) {
      expect(parseJourney(new URLSearchParams({ journey: bad }))).toBeNull();
    }
  });

  it('round-trips and clears without touching other keys', () => {
    const base = new URLSearchParams('proj=flat&z=3');
    const on = writeJourney(base, { slug: 'crusades', step: 2 });
    expect(parseJourney(on)).toEqual({ slug: 'crusades', step: 2 });
    const off = writeJourney(on, null);
    expect(off.toString()).toBe('proj=flat&z=3');
  });

  it("sets the step's period as the time range and clears other filters", () => {
    // 1066 CE is in the medieval preset; the range is that preset's inclusive bounds.
    const f = stepFilters(1066);
    expect(f.from !== null && f.from <= 1066 && (f.to === null || f.to >= 1066)).toBe(true);
    expect(f.categories).toEqual([]);

    const params = stepParams(
      new URLSearchParams('cat=wars&sel=FRA&q=x'),
      { slug: 'crusades', step: 1 },
      { id: 'Q49964', startYear: 1095 },
    );
    expect(params.get('event')).toBe('Q49964');
    expect(params.get('sel')).toBeNull();
    expect(parseFilters(params).categories).toEqual([]);
    expect(parseFilters(params).q).toBe('');
    expect(params.get('journey')).toBe('crusades');
  });
});
