import {
  BookOpen,
  Coins,
  Cog,
  Compass,
  Crown,
  FlaskConical,
  Landmark,
  Megaphone,
  Palette,
  Rocket,
  Swords,
  Waves,
} from 'lucide';
import type { FeatureCollection, Point } from 'geojson';
import type { Map as MapLibreMap } from 'maplibre-gl';
import { CATEGORIES } from '../../features/events/categories';
import type { HistoricalEvent } from '../../types/event';
import { MARKERS_BEFORE_LAYER, visibility } from './basemapStyle';

export const EVENTS_SOURCE = 'events';
export const EVENT_MARKER_LAYER = 'event-markers';
export const EVENT_SELECTED_LAYER = 'event-selected';

const SIZE = 56; // px at pixelRatio 2 → 28 CSS px
const ICON = 30;

type IconNode = [tag: string, attrs: Record<string, string | number>][];

// Named imports keep the bundle to these 12 icons (the `icons` map would pull in all of them).
const MARKER_ICONS: Record<string, IconNode> = {
  BookOpen,
  Coins,
  Cog,
  Compass,
  Crown,
  FlaskConical,
  Landmark,
  Megaphone,
  Palette,
  Rocket,
  Swords,
  Waves,
} as Record<string, IconNode>;

function markerSvg(iconNode: IconNode, color: string): string {
  const children = iconNode
    .map(
      ([tag, attrs]) =>
        `<${tag} ${Object.entries(attrs)
          .map(([k, v]) => `${k}="${String(v)}"`)
          .join(' ')}/>`,
    )
    .join('');
  const offset = (SIZE - ICON) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}">
<circle cx="${SIZE / 2}" cy="${SIZE / 2}" r="${SIZE / 2 - 3}" fill="${color}" stroke="#ffffff" stroke-width="3"/>
<g transform="translate(${offset} ${offset}) scale(${ICON / 24})" fill="none" stroke="#ffffff" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round">${children}</g>
</svg>`;
}

/** Category marker images (coloured disc + white Lucide icon), drawn once per style load. */
export async function addCategoryImages(map: MapLibreMap): Promise<void> {
  const style = getComputedStyle(document.documentElement);
  await Promise.all(
    CATEGORIES.map(async (category) => {
      const iconNode = MARKER_ICONS[category.iconName];
      if (!iconNode) throw new Error(`Missing Lucide icon ${category.iconName}`);
      const color = style.getPropertyValue(category.colorVar).trim();
      const image = new Image(SIZE, SIZE);
      image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markerSvg(iconNode, color))}`;
      await image.decode();
      const id = `cat-${category.id}`;
      if (!map.hasImage(id)) map.addImage(id, image, { pixelRatio: 2 });
    }),
  );
}

export function eventsToGeoJSON(events: readonly HistoricalEvent[]): FeatureCollection<Point> {
  return {
    type: 'FeatureCollection',
    features: events.flatMap((event) =>
      event.locations.map((loc) => ({
        type: 'Feature' as const,
        geometry: { type: 'Point' as const, coordinates: [loc.lng, loc.lat] },
        properties: { id: event.id, title: event.title, category: event.category },
      })),
    ),
  };
}

/** Markers sit below city and country labels, so they never hide them (labels win collisions). */
export function addEventLayers(
  map: MapLibreMap,
  events: readonly HistoricalEvent[],
  ring: string,
  visible: boolean,
) {
  map.addSource(EVENTS_SOURCE, { type: 'geojson', data: eventsToGeoJSON(events) });
  map.addLayer(
    {
      id: EVENT_SELECTED_LAYER,
      type: 'circle',
      source: EVENTS_SOURCE,
      filter: ['==', ['get', 'id'], ''],
      layout: { visibility: visibility(visible) },
      paint: {
        'circle-radius': 19,
        'circle-color': 'rgba(0,0,0,0)',
        'circle-stroke-color': ring,
        'circle-stroke-width': 2.5,
      },
    },
    MARKERS_BEFORE_LAYER,
  );
  map.addLayer(
    {
      id: EVENT_MARKER_LAYER,
      type: 'symbol',
      source: EVENTS_SOURCE,
      layout: {
        visibility: visibility(visible),
        'icon-image': ['concat', 'cat-', ['get', 'category']],
        'icon-allow-overlap': true,
        // Markers don't block labels: labels above them are placed regardless.
        'icon-ignore-placement': true,
      },
    },
    MARKERS_BEFORE_LAYER,
  );
}
