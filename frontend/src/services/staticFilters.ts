/**
 * The API's filters and search, run in the browser over the static export (Phase 11a, ADR-042).
 * Ported from backend/app/queries.py and api/meta.py; `tests/staticParity.test.ts` checks the
 * results against the API's own answers (fixture written by `python -m app.export --parity`).
 *
 * Text matching follows PostgreSQL: a match is a word match (websearch syntax, `simple` config),
 * a case-insensitive substring, or trigram similarity above 0.3 (pg_trgm). Word matching keeps
 * AND, `or` and `-word`; quoted phrases are matched as their words (no word-order check).
 */
import type { EventFilters } from '../features/filters/filterUrlState';
import type { ApiCountrySummary, ApiEventSummary } from '../types/api';

/** What the browser needs to filter an event: the API summary plus two export-only fields. */
export interface FilterableEvent {
  id: string;
  title: string;
  category: string;
  continent: string | null;
  start: { year: number };
  end: { year: number } | null;
  countries: string[];
  search_text: string;
}

export type StaticEvent = ApiEventSummary & FilterableEvent;
export type StaticCountry = ApiCountrySummary & { search_text: string };

// --- pg_trgm ---------------------------------------------------------------------------------

const WORD = /[\p{L}\p{N}]+/gu;

function words(text: string): string[] {
  return text.toLowerCase().match(WORD) ?? [];
}

/** pg_trgm's trigrams: each word padded with two spaces in front and one behind. */
export function trigrams(text: string): Set<string> {
  const out = new Set<string>();
  for (const word of words(text)) {
    const padded = [' ', ' ', ...Array.from(word), ' '];
    for (let i = 0; i + 3 <= padded.length; i++) out.add(padded.slice(i, i + 3).join(''));
  }
  return out;
}

/** pg_trgm `similarity`: shared trigrams over all distinct trigrams of both. */
export function similarity(a: string, b: string): number {
  const ta = trigrams(a);
  const tb = trigrams(b);
  if (ta.size === 0 || tb.size === 0) return 0;
  let shared = 0;
  for (const t of ta) if (tb.has(t)) shared++;
  return shared / (ta.size + tb.size - shared);
}

// --- websearch_to_tsquery('simple', q) @@ to_tsvector('simple', text) -------------------------

/** Lexemes of a text: its words, plus hyphenated compounds whole (as PostgreSQL's parser does). */
function lexemes(text: string): Set<string> {
  const lower = text.toLowerCase();
  const out = new Set(words(lower));
  for (const compound of lower.match(/[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)+/gu) ?? []) out.add(compound);
  return out;
}

export function wordMatch(text: string, q: string): boolean {
  const have = lexemes(text);
  // `a b or c -d` → (a AND b) OR (c AND NOT d)
  type Clause = { want: string[]; not: string[] };
  let current: Clause = { want: [], not: [] };
  const alternatives: Clause[] = [current];
  for (const raw of q.replace(/"/g, ' ').split(/\s+/).filter(Boolean)) {
    if (raw.toLowerCase() === 'or') {
      current = { want: [], not: [] };
      alternatives.push(current);
    } else if (raw.startsWith('-') && raw.length > 1) {
      current.not.push(...words(raw.slice(1)));
    } else {
      current.want.push(...words(raw));
    }
  }
  return alternatives.some(
    (a) =>
      (a.want.length > 0 || a.not.length > 0) &&
      a.want.every((w) => have.has(w)) &&
      a.not.every((w) => !have.has(w)),
  );
}

/** backend `text_match`: words, substring or trigram similarity. */
export function textMatch(text: string, q: string): boolean {
  return (
    wordMatch(text, q) || text.toLowerCase().includes(q.toLowerCase()) || similarity(text, q) > 0.3
  );
}

// --- filters ---------------------------------------------------------------------------------

/** backend `apply_filters` + `order`. Without a text query the export's order is kept. */
export function filterEvents<T extends FilterableEvent>(events: T[], f: EventFilters): T[] {
  const q = f.q.trim();
  const categories = new Set(f.categories);
  const matched = events.filter((e) => {
    const end = e.end?.year ?? e.start.year;
    if (f.to !== null && e.start.year > f.to) return false; // SPEC §7 overlap rule
    if (f.from !== null && end < f.from) return false;
    if (f.country && !e.countries.includes(f.country)) return false;
    if (f.continent && e.continent !== f.continent) return false;
    if (categories.size > 0 && !categories.has(e.category as never)) return false;
    return q === '' || textMatch(e.search_text, q);
  });
  if (q === '') return matched;
  // The API ranks by full-text rank + title similarity; the browser uses title similarity.
  const score = new Map(matched.map((e) => [e.id, similarity(e.title, q)]));
  return matched.sort(
    (a, b) =>
      (score.get(b.id) ?? 0) - (score.get(a.id) ?? 0) ||
      a.start.year - b.start.year ||
      a.id.localeCompare(b.id),
  );
}

// --- grouped search (GET /search) ------------------------------------------------------------

const collator = new Intl.Collator('en-US');

export function searchCountries<T extends { name: string; search_text: string }>(
  countries: T[],
  q: string,
): T[] {
  const term = q.trim();
  const lower = term.toLowerCase();
  return countries
    .filter(
      (c) => c.search_text.toLowerCase().includes(lower) || similarity(c.search_text, term) > 0.3,
    )
    .map((c) => ({ c, s: similarity(c.name, term) }))
    .sort((a, b) => b.s - a.s || collator.compare(a.c.name, b.c.name))
    .slice(0, 5)
    .map(({ c }) => c);
}

export function searchEvents<T extends FilterableEvent>(events: T[], q: string): T[] {
  const term = q.trim();
  return events
    .filter((e) => textMatch(e.search_text, term))
    .map((e) => ({ e, s: similarity(e.title, term) }))
    .sort((a, b) => b.s - a.s || a.e.start.year - b.e.start.year || a.e.id.localeCompare(b.e.id))
    .slice(0, 10)
    .map(({ e }) => e);
}
