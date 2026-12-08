import type { FeatureCollection, Point } from 'geojson';
import type { EventFilters } from '../features/filters/filterUrlState';
import type {
  ApiCollectionDetail,
  ApiCollectionSummary,
  ApiCredit,
  ApiEventDetail,
  ApiMetadata,
  ApiPage,
  ApiRelated,
  ApiSearchResults,
} from '../types/api';
import {
  filterEvents,
  searchCountries,
  searchEvents,
  type StaticCountry,
  type StaticEvent,
} from './staticFilters';

/**
 * The site's data: static JSON written at build time by the backend's exporter
 * (`backend/app/export.py`, ADR-042), so the published site needs no server. The functions keep
 * the API's shapes; filters and search run in the browser (`staticFilters.ts`).
 */
const DATA = `${import.meta.env.BASE_URL}data/`;

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

async function fetchJson<T>(file: string, signal?: AbortSignal): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${DATA}${file}`, { signal, headers: { Accept: 'application/json' } });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new ApiError(0, 'unavailable', 'The data could not be loaded.');
  }
  // A missing file is a 404 on the host, or the app's own page from a dev server's fallback.
  const isJson = (response.headers.get('content-type') ?? '').includes('json');
  if (response.status === 404 || (response.ok && !isJson)) {
    throw new ApiError(404, 'not_found', 'Not found.');
  }
  if (!response.ok)
    throw new ApiError(response.status, 'unavailable', 'The data could not be loaded.');
  return (await response.json()) as T;
}

/** Files shared by many views are fetched once; a failure is forgotten so a retry fetches again. */
const shared = new Map<string, Promise<unknown>>();
async function sharedJson<T>(file: string, signal?: AbortSignal): Promise<T> {
  let pending = shared.get(file) as Promise<T> | undefined;
  if (!pending) {
    pending = fetchJson<T>(file); // not tied to one caller's signal
    shared.set(file, pending);
    pending.catch(() => shared.delete(file));
  }
  const result = await pending;
  signal?.throwIfAborted();
  return result;
}

const allEvents = (signal?: AbortSignal) => sharedJson<StaticEvent[]>('events.json', signal);

const page = <T>(items: T[]): ApiPage<T> => ({
  items,
  total: items.length,
  limit: items.length,
  offset: 0,
});

/** One event file holds the detail and its related events (the API's two endpoints). */
type EventFile = ApiEventDetail & { related: ApiRelated[] };
const eventFile = (id: string, signal?: AbortSignal) =>
  sharedJson<EventFile>(`events/${encodeURIComponent(id)}.json`, signal);

export interface EventPointProps {
  id: string;
  title: string;
  category: string;
  start_year: number;
  end_year: number;
}

export const api = {
  metadata: (signal?: AbortSignal) => sharedJson<ApiMetadata>('metadata.json', signal),
  events: async (filters: EventFilters, signal?: AbortSignal) =>
    page(filterEvents(await allEvents(signal), filters)),
  eventPoints: async (filters: EventFilters, signal?: AbortSignal) => {
    const [events, points] = await Promise.all([
      allEvents(signal),
      sharedJson<FeatureCollection<Point, EventPointProps>>('points.json', signal),
    ]);
    const ids = new Set(filterEvents(events, filters).map((e) => e.id));
    return { ...points, features: points.features.filter((f) => ids.has(f.properties.id)) };
  },
  event: async (id: string, signal?: AbortSignal): Promise<ApiEventDetail> => {
    const detail: Partial<EventFile> = { ...(await eventFile(id, signal)) };
    delete detail.related;
    return detail as ApiEventDetail;
  },
  related: async (id: string, signal?: AbortSignal) => (await eventFile(id, signal)).related,
  countryEvents: async (id: string, filters: EventFilters, signal?: AbortSignal) =>
    page(filterEvents(await allEvents(signal), { ...filters, country: id })),
  collections: (signal?: AbortSignal) =>
    sharedJson<ApiCollectionSummary[]>('collections.json', signal),
  collection: (slug: string, signal?: AbortSignal) =>
    sharedJson<ApiCollectionDetail>(`collections/${encodeURIComponent(slug)}.json`, signal),
  credits: (signal?: AbortSignal) => sharedJson<ApiCredit[]>('credits.json', signal),
  search: async (q: string, signal?: AbortSignal): Promise<ApiSearchResults> => {
    const [events, countries] = await Promise.all([
      allEvents(signal),
      sharedJson<StaticCountry[]>('countries.json', signal),
    ]);
    return {
      query: q.trim(),
      countries: searchCountries(countries, q),
      events: searchEvents(events, q),
    };
  },
};

/** For tests: forget files fetched so far. */
export function resetDataCache() {
  shared.clear();
}
