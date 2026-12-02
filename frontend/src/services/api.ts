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

function withLimit(filters: EventFilters, limit: number): string {
  const query = toApiQuery(filters);
  return query ? `${query}&limit=${limit}` : `limit=${limit}`;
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
  // 200 is the API's page maximum; the seed is smaller. A larger dataset will page (Phase 8).
  events: (filters: EventFilters, signal?: AbortSignal) =>
    get<ApiPage<ApiEventSummary>>(`/events?${withLimit(filters, 200)}`, signal),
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
    get<ApiPage<ApiEventSummary>>(
      `/countries/${encodeURIComponent(id)}/events?${withLimit(filters, 200)}`,
      signal,
    ),
  collections: (signal?: AbortSignal) => get<ApiCollectionSummary[]>('/collections', signal),
  collection: (slug: string, signal?: AbortSignal) =>
    get<ApiCollectionDetail>(`/collections/${encodeURIComponent(slug)}`, signal),
  credits: (signal?: AbortSignal) => get<ApiCredit[]>('/credits', signal),
  search: (q: string, signal?: AbortSignal) =>
    get<ApiSearchResults>(`/search?${new URLSearchParams({ q }).toString()}`, signal),
};
