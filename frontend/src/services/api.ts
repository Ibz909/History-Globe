import type { FeatureCollection, Point } from 'geojson';
import type {
  ApiErrorBody,
  ApiEventDetail,
  ApiEventSummary,
  ApiMetadata,
  ApiPage,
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

export interface EventPointProps {
  id: string;
  title: string;
  category: string;
  start_year: number;
  end_year: number;
}

export const api = {
  metadata: (signal?: AbortSignal) => get<ApiMetadata>('/metadata', signal),
  // The seed has fewer than 200 events, so one page is the whole set for now (Phase 6 adds filters).
  events: (signal?: AbortSignal) => get<ApiPage<ApiEventSummary>>('/events?limit=200', signal),
  eventPoints: (signal?: AbortSignal) =>
    get<FeatureCollection<Point, EventPointProps>>('/events/geojson', signal),
  event: (id: string, signal?: AbortSignal) =>
    get<ApiEventDetail>(`/events/${encodeURIComponent(id)}`, signal),
  countryEvents: (id: string, signal?: AbortSignal) =>
    get<ApiPage<ApiEventSummary>>(`/countries/${encodeURIComponent(id)}/events?limit=200`, signal),
};
