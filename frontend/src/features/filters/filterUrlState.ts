/**
 * Event filters in the URL (the URL is the source of truth; CLAUDE.md).
 *   ?from=<astro year>&to=<astro year>&cat=wars,politics&cont=Africa&in=<ADM0_A3>&q=<text>
 * Defaults are omitted so shared links stay short. Unrelated keys (map view, selection) are kept.
 */
import { CATEGORIES } from '../events/categories';
import type { CategoryId } from '../../types/event';
import { PERIOD_PRESETS, type PeriodPreset } from '../events/periods';

export const CONTINENTS = [
  'Africa',
  'Asia',
  'Europe',
  'North America',
  'South America',
  'Oceania',
] as const;
export type Continent = (typeof CONTINENTS)[number];

export interface EventFilters {
  /** Astronomical years (1 BCE = 0), inclusive; null = open. */
  from: number | null;
  to: number | null;
  categories: CategoryId[];
  continent: Continent | null;
  /** Country filter (ADM0_A3), separate from the selected country. */
  country: string | null;
  q: string;
}

export const NO_FILTERS: EventFilters = {
  from: null,
  to: null,
  categories: [],
  continent: null,
  country: null,
  q: '',
};

const YEAR_LIMIT = 3_000_000;
const MAX_Q = 100;
const COUNTRY_CODE = /^[A-Z0-9]{3}$/;
const ORDER = CATEGORIES.map((c) => c.id);

function parseYear(raw: string | null): number | null {
  if (raw === null || !/^-?\d{1,7}$/.test(raw)) return null;
  const n = Number(raw);
  return Math.abs(n) <= YEAR_LIMIT ? n : null;
}

export function parseFilters(params: URLSearchParams): EventFilters {
  let from = parseYear(params.get('from'));
  let to = parseYear(params.get('to'));
  if (from !== null && to !== null && from > to) {
    from = null; // an impossible range is ignored rather than guessed at
    to = null;
  }
  const wanted = new Set((params.get('cat') ?? '').split(','));
  const categories = ORDER.filter((id) => wanted.has(id));
  const cont = params.get('cont');
  const continent = CONTINENTS.find((c) => c === cont) ?? null;
  const country = params.get('in')?.toUpperCase() ?? null;
  const q = (params.get('q') ?? '').trim().slice(0, MAX_Q);
  return {
    from,
    to,
    categories,
    continent,
    country: country && COUNTRY_CODE.test(country) ? country : null,
    q,
  };
}

export function writeFilters(params: URLSearchParams, f: EventFilters): URLSearchParams {
  const next = new URLSearchParams(params);
  const set = (key: string, value: string | null) => {
    if (value === null || value === '') next.delete(key);
    else next.set(key, value);
  };
  set('from', f.from === null ? null : String(f.from));
  set('to', f.to === null ? null : String(f.to));
  set('cat', ORDER.filter((id) => f.categories.includes(id)).join(','));
  set('cont', f.continent);
  set('in', f.country);
  set('q', f.q.trim().slice(0, MAX_Q));
  return next;
}

export function hasFilters(f: EventFilters): boolean {
  return (
    f.from !== null ||
    f.to !== null ||
    f.categories.length > 0 ||
    f.continent !== null ||
    f.country !== null ||
    f.q !== ''
  );
}

/** Query string for the API (same names the backend expects). */
export function toApiQuery(f: EventFilters): string {
  const p = new URLSearchParams();
  if (f.from !== null) p.set('from', String(f.from));
  if (f.to !== null) p.set('to', String(f.to));
  for (const c of f.categories) p.append('category', c);
  if (f.continent) p.set('continent', f.continent);
  if (f.country) p.set('country', f.country);
  if (f.q) p.set('q', f.q);
  return p.toString();
}

/** A period preset as an inclusive year range (presets are half-open: start ≤ y < end). */
export function presetRange(p: PeriodPreset): { from: number | null; to: number | null } {
  return { from: p.start, to: p.end === null ? null : p.end - 1 };
}

export function activePreset(f: EventFilters): PeriodPreset | undefined {
  return PERIOD_PRESETS.find((p) => {
    const r = presetRange(p);
    return r.from === f.from && r.to === f.to;
  });
}
