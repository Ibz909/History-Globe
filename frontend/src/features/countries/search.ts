import type { Country } from './countryIndex';

export interface CountryMatch {
  country: Country;
  /** The alternative name that matched, when it isn't the main name. */
  via: string | null;
}

/** Case-, accent- and punctuation-insensitive form used for matching. */
export function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLocaleLowerCase('en')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

interface Indexed {
  country: Country;
  name: string;
  aliases: { raw: string; norm: string }[];
}

const indexCache = new WeakMap<readonly Country[], Indexed[]>();

function indexed(countries: readonly Country[]): Indexed[] {
  let list = indexCache.get(countries);
  if (!list) {
    list = countries.map((country) => ({
      country,
      name: normalize(country.name),
      aliases: [country.nameLong, ...country.aliases]
        .filter((a) => a !== country.name)
        .map((raw) => ({ raw, norm: normalize(raw) })),
    }));
    indexCache.set(countries, list);
  }
  return list;
}

const wordStart = (text: string, q: string) => text.split(' ').some((w) => w.startsWith(q));

/** Lower is better; null = no match. */
function score(text: string, q: string): number | null {
  if (text === q) return 0;
  if (text.startsWith(q)) return 1;
  if (wordStart(text, q)) return 2;
  if (q.length >= 3 && text.includes(q)) return 3;
  return null;
}

/**
 * Ranking: main name before alternative names; exact before prefix before word-prefix before
 * substring; then shorter names, then alphabetical. A 3-letter code (e.g. "GBR") also matches.
 */
export function searchCountries(
  countries: readonly Country[],
  query: string,
  limit = 8,
): CountryMatch[] {
  const q = normalize(query);
  if (!q) return [];
  const results: { match: CountryMatch; rank: number }[] = [];
  for (const entry of indexed(countries)) {
    const nameScore = score(entry.name, q);
    if (nameScore !== null) {
      results.push({ match: { country: entry.country, via: null }, rank: nameScore });
      continue;
    }
    if (q.length === 3 && entry.country.id.toLowerCase() === q) {
      results.push({ match: { country: entry.country, via: entry.country.id }, rank: 1.5 });
      continue;
    }
    let best: { raw: string; s: number } | null = null;
    for (const alias of entry.aliases) {
      const s = score(alias.norm, q);
      if (s !== null && (!best || s < best.s)) best = { raw: alias.raw, s };
    }
    if (best) results.push({ match: { country: entry.country, via: best.raw }, rank: 4 + best.s });
  }
  results.sort(
    (a, b) =>
      a.rank - b.rank ||
      a.match.country.name.length - b.match.country.name.length ||
      a.match.country.name.localeCompare(b.match.country.name),
  );
  return results.slice(0, limit).map((r) => r.match);
}
