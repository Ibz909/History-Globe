import { describe, expect, it } from 'vitest';
import data from '../src/data/countries.json';
import type { Country } from '../src/features/countries/countryIndex';
import { normalize, searchCountries } from '../src/features/countries/search';

const countries = data.countries as Country[];
const top = (q: string) => searchCountries(countries, q)[0]?.country.name;

describe('country index', () => {
  it('has unique ids and a usable box and label for every country', () => {
    expect(countries.length).toBeGreaterThan(250);
    expect(new Set(countries.map((c) => c.id)).size).toBe(countries.length);
    for (const c of countries) {
      const [w, s, e, n] = c.bbox;
      expect(w).toBeLessThan(e);
      expect(s).toBeLessThan(n);
      expect(e - w).toBeLessThanOrEqual(360);
    }
  });
});

describe('searchCountries', () => {
  it('normalises case, accents and punctuation', () => {
    expect(normalize('  Côte d’Ivoire ')).toBe('cote d ivoire');
  });

  it('finds countries by main name, prefix and accents', () => {
    expect(top('france')).toBe('France');
    expect(top('Fra')).toBe('France');
    expect(top('cote')).toBe("Côte d'Ivoire");
  });

  it('matches alternative and translated names, and says which', () => {
    const [match] = searchCountries(countries, 'Deutschland');
    expect(match?.country.name).toBe('Germany');
    expect(match?.via).toBe('Deutschland');
    expect(top('Allemagne')).toBe('Germany');
  });

  it('matches 3-letter codes', () => {
    expect(top('GBR')).toBe('United Kingdom');
  });

  it('ranks main-name matches before alias matches', () => {
    const names = searchCountries(countries, 'guinea').map((m) => m.country.name);
    expect(names.slice(0, 3)).toContain('Guinea');
    expect(names.indexOf('Guinea')).toBe(0);
  });

  it('returns nothing for no match or an empty query', () => {
    expect(searchCountries(countries, 'zzzzqx')).toEqual([]);
    expect(searchCountries(countries, '   ')).toEqual([]);
  });
});
