import { lazy, Suspense, type ComponentProps } from 'react';

// MapLibre is ~1 MB: load it in its own chunk so page text and UI render first.
const MapViewChunk = lazy(() => import('./MapView').then((m) => ({ default: m.MapView })));

function MapLoading() {
  return (
    <div className="flex h-full w-full items-center justify-center bg-paper" role="status">
      <span className="text-sm text-ink-muted">Loading the map…</span>
    </div>
  );
}

export function LazyMapView(props: ComponentProps<typeof MapViewChunk>) {
  return (
    <Suspense fallback={<MapLoading />}>
      <MapViewChunk {...props} />
    </Suspense>
  );
}
