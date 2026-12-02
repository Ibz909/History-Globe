import { keepPreviousData, useQuery } from '@tanstack/react-query';
import type { EventFilters } from '../features/filters/filterUrlState';
import { api } from './api';

const STATIC = { staleTime: 5 * 60_000 }; // the API sends max-age=300 too
// While new filter results load, keep showing the previous ones (no empty flash).
const FILTERED = { ...STATIC, placeholderData: keepPreviousData };

export const useMetadata = () =>
  useQuery({ queryKey: ['metadata'], queryFn: ({ signal }) => api.metadata(signal), ...STATIC });

export const useEvents = (filters: EventFilters) =>
  useQuery({
    queryKey: ['events', filters],
    queryFn: ({ signal }) => api.events(filters, signal),
    ...FILTERED,
  });

export const useEventPoints = (filters: EventFilters) =>
  useQuery({
    queryKey: ['events', 'geojson', filters],
    queryFn: ({ signal }) => api.eventPoints(filters, signal),
    ...FILTERED,
  });

export const useEvent = (id: string | null) =>
  useQuery({
    queryKey: ['event', id],
    queryFn: ({ signal }) => api.event(id ?? '', signal),
    enabled: id !== null,
    ...STATIC,
  });

export const useRelated = (id: string | null) =>
  useQuery({
    queryKey: ['related', id],
    queryFn: ({ signal }) => api.related(id ?? '', signal),
    enabled: id !== null,
    ...STATIC,
  });

export const useCountryEvents = (id: string | null, filters: EventFilters) =>
  useQuery({
    queryKey: ['country-events', id, filters],
    queryFn: ({ signal }) => api.countryEvents(id ?? '', filters, signal),
    enabled: id !== null,
    ...FILTERED,
  });

export const useSearch = (q: string) =>
  useQuery({
    queryKey: ['search', q],
    queryFn: ({ signal }) => api.search(q, signal),
    enabled: q.trim().length >= 2,
    ...STATIC,
  });

export const useCollections = () =>
  useQuery({
    queryKey: ['collections'],
    queryFn: ({ signal }) => api.collections(signal),
    ...STATIC,
  });

export const useCollection = (slug: string | null) =>
  useQuery({
    queryKey: ['collection', slug],
    queryFn: ({ signal }) => api.collection(slug ?? '', signal),
    enabled: slug !== null,
    ...STATIC,
  });

export const useCredits = () =>
  useQuery({ queryKey: ['credits'], queryFn: ({ signal }) => api.credits(signal), ...STATIC });
