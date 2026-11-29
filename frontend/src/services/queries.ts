import { useQuery } from '@tanstack/react-query';
import { api } from './api';

const STATIC = { staleTime: 5 * 60_000 }; // the API sends max-age=300 too

export const useMetadata = () =>
  useQuery({ queryKey: ['metadata'], queryFn: ({ signal }) => api.metadata(signal), ...STATIC });

export const useEvents = () =>
  useQuery({ queryKey: ['events'], queryFn: ({ signal }) => api.events(signal), ...STATIC });

export const useEventPoints = () =>
  useQuery({
    queryKey: ['events', 'geojson'],
    queryFn: ({ signal }) => api.eventPoints(signal),
    ...STATIC,
  });

export const useEvent = (id: string | null) =>
  useQuery({
    queryKey: ['event', id],
    queryFn: ({ signal }) => api.event(id ?? '', signal),
    enabled: id !== null,
    ...STATIC,
  });

export const useCountryEvents = (id: string | null) =>
  useQuery({
    queryKey: ['country-events', id],
    queryFn: ({ signal }) => api.countryEvents(id ?? '', signal),
    enabled: id !== null,
    ...STATIC,
  });
