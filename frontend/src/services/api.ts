import type { FeatureCollection, Point } from 'geojson';
import { toApiQuery, type EventFilters } from '../features/filters/filterUrlState';
import type {
  ApiCollectionDetail,
  ApiCollectionSummary,
  ApiCredit,
  ApiErrorBody,
  ApiEventDetail,
  ApiEventSummary,
  ApiMetadata,
  ApiPage,
  ApiRelated,
  ApiSearchResults,
} from '../types/api';

const BASE = '/api/v1';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

async function get<T>(path: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(`${BASE}${path}`, {
    signal,
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) {
    let body: ApiErrorBody | null = null;
    try {
      body = (await response.json()) as ApiErrorBody;
    } catch {
      // not JSON (e.g. the API is down behind the dev proxy)
    }
    throw new ApiError(
      response.status,
      body?.error.code ?? 'unavailable',
      body?.error.message ?? 'The data service is unavailable.',
    );
  }
  return (await response.json()) as T;
}

/** The API's largest page (backend `MAX_LIMIT`). */
export const PAGE_SIZE = 200;

/**
 * Every matching item of a paged list: the first page, then the rest in parallel. The lists are
 * small (hundreds of summaries); a much larger dataset would need a paged UI instead.
 */
async function allPages<T>(
  path: string,
  filters: EventFilters,
  signal?: AbortSignal,
): Promise<ApiPage<T>> {
  const query = toApiQuery(filters);
  const url = (offset: number) =>
    `${path}?${query ? `${query}&` : ''}limit=${PAGE_SIZE}&offset=${offset}`;
  const first = await get<ApiPage<T>>(url(0), signal);
  const offsets: number[] = [];
  for (let o = first.items.length; o < first.total && first.items.length > 0; o += PAGE_SIZE) {
    offsets.push(o);
  }
  const rest = await Promise.all(offsets.map((o) => get<ApiPage<T>>(url(o), signal)));
  const items = [...first.items, ...rest.flatMap((p) => p.items)];
  return { items, total: first.total, limit: items.length, offset: 0 };
}

export interface EventPointProps {
  id: string;
  title: string;
  category: string;
  start_year: number;
  end_year: number;
}

export const api = {
  metadata: (signal?: AbortSignal) => get<ApiMetadata>('/metadata', signal),
  // All matching events (several pages since the dataset outgrew one, Phase 8a).
  events: (filters: EventFilters, signal?: AbortSignal) =>
    allPages<ApiEventSummary>('/events', filters, signal),
  eventPoints: (filters: EventFilters, signal?: AbortSignal) =>
    get<FeatureCollection<Point, EventPointProps>>(
      `/events/geojson?${toApiQuery(filters)}`,
      signal,
    ),
  event: (id: string, signal?: AbortSignal) =>
    get<ApiEventDetail>(`/events/${encodeURIComponent(id)}`, signal),
  related: (id: string, signal?: AbortSignal) =>
    get<ApiRelated[]>(`/events/${encodeURIComponent(id)}/related`, signal),
  countryEvents: (id: string, filters: EventFilters, signal?: AbortSignal) =>
    allPages<ApiEventSummary>(`/countries/${encodeURIComponent(id)}/events`, filters, signal),
  collections: (signal?: AbortSignal) => get<ApiCollectionSummary[]>('/collections', signal),
  collection: (slug: string, signal?: AbortSignal) =>
    get<ApiCollectionDetail>(`/collections/${encodeURIComponent(slug)}`, signal),
  credits: (signal?: AbortSignal) => get<ApiCredit[]>('/credits', signal),
  search: (q: string, signal?: AbortSignal) =>
    get<ApiSearchResults>(`/search?${new URLSearchParams({ q }).toString()}`, signal),
};
