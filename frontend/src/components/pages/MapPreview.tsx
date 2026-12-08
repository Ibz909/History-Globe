import type { FeatureCollection, Point } from 'geojson';
import { useMemo } from 'react';
import type { EventPointProps } from '../../services/api';
import { DEFAULT_MAP_SETTINGS } from '../../store/mapSettings';
import type { CategoryId, HistoricalDate } from '../../types/event';
import { LazyMapView } from '../map/LazyMapView';

export interface MapPoint {
  id: string;
  title: string;
  category: CategoryId;
  start: HistoricalDate;
  end: HistoricalDate | null;
  lng: number;
  lat: number;
}

type Box = [number, number, number, number];

/** A box around the points (single points get a regional box); crossing 180° is not handled. */
function boundsOf(points: readonly { lng: number; lat: number }[]): Box | null {
  if (points.length === 0) return null;
  const lngs = points.map((p) => p.lng);
  const lats = points.map((p) => p.lat);
  const pad = 4;
  return [
    Math.max(-180, Math.min(...lngs) - pad),
    Math.max(-85, Math.min(...lats) - pad),
    Math.min(180, Math.max(...lngs) + pad),
    Math.min(85, Math.max(...lats) + pad),
  ];
}

/**
 * A still map of a few places (decorative: inert, not focusable). The page's text lists the same
 * places, so nothing here is map-only. `bounds` overrides the box computed from the points.
 */
export function MapPreview({
  points,
  bounds,
  selected = null,
  className,
}: {
  points: readonly MapPoint[];
  bounds?: Box | null;
  selected?: string | null;
  className?: string;
}) {
  const fc = useMemo<FeatureCollection<Point, EventPointProps>>(
    () => ({
      type: 'FeatureCollection',
      features: points.map((p) => ({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [p.lng, p.lat] },
        properties: {
          id: p.id,
          title: p.title,
          category: p.category,
          start_year: p.start.year,
          end_year: p.end?.year ?? p.start.year,
        },
      })),
    }),
    [points],
  );
  const box = bounds ?? boundsOf(points);
  if (!box) return null;
  return (
    <div inert className={className ?? 'aspect-[16/10] w-full overflow-hidden border border-rule'}>
      <LazyMapView
        initialCenter={[(box[0] + box[2]) / 2, (box[1] + box[3]) / 2]}
        initialZoom={3}
        initialBounds={box}
        projection="flat"
        selectedCountry={null}
        selectedEvent={selected}
        eventPoints={fc}
        settings={DEFAULT_MAP_SETTINGS}
        interactive={false}
      />
    </div>
  );
}
