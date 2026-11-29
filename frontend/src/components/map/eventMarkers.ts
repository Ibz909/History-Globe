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
import type { FilterSpecification, GeoJSONSource, Map as MapLibreMap } from 'maplibre-gl';
import { CATEGORIES } from '../../features/events/categories';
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

const EMPTY: FeatureCollection<Point> = { type: 'FeatureCollection', features: [] };

/** Replace the marker data in place (no layer or style reload). */
export function setEventData(map: MapLibreMap, data: FeatureCollection<Point> | null) {
  void map.getSource<GeoJSONSource>(EVENTS_SOURCE)?.setData(data ?? EMPTY);
}

/** Clusters dissolve above this zoom; selecting an event flies to EVENT_FOCUS_ZOOM (higher). */
export const CLUSTER_MAX_ZOOM = 4;
export const EVENT_FOCUS_ZOOM = 5;
export const EVENT_CLUSTER_LAYER = 'event-clusters';
export const EVENT_CLUSTER_COUNT_LAYER = 'event-cluster-count';

const NOT_CLUSTER: FilterSpecification = ['!', ['has', 'point_count']];

/**
 * Event layers, below city and country labels (markers never hide labels). Nearby events
 * cluster into numbered ink circles when zoomed out; single events show their category icon.
 */
export function addEventLayers(
  map: MapLibreMap,
  data: FeatureCollection<Point> | null,
  colors: { ink: string; paper: string },
  visible: boolean,
) {
  map.addSource(EVENTS_SOURCE, {
    type: 'geojson',
    data: data ?? EMPTY,
    cluster: true,
    clusterRadius: 36,
    clusterMaxZoom: CLUSTER_MAX_ZOOM,
  });
  const layout: { visibility: 'visible' | 'none' } = { visibility: visibility(visible) };
  map.addLayer(
    {
      id: EVENT_CLUSTER_LAYER,
      type: 'circle',
      source: EVENTS_SOURCE,
      filter: ['has', 'point_count'],
      layout,
      paint: {
        'circle-color': colors.ink,
        'circle-radius': ['step', ['get', 'point_count'], 13, 5, 16, 15, 20],
        'circle-stroke-color': colors.paper,
        'circle-stroke-width': 2,
      },
    },
    MARKERS_BEFORE_LAYER,
  );
  map.addLayer(
    {
      id: EVENT_CLUSTER_COUNT_LAYER,
      type: 'symbol',
      source: EVENTS_SOURCE,
      filter: ['has', 'point_count'],
      layout: {
        ...layout,
        'text-field': ['get', 'point_count_abbreviated'],
        'text-font': ['hg-sans-semibold'],
        'text-size': 12,
        'text-allow-overlap': true,
        'text-ignore-placement': true,
      },
      paint: { 'text-color': colors.paper },
    },
    MARKERS_BEFORE_LAYER,
  );
  map.addLayer(
    {
      id: EVENT_SELECTED_LAYER,
      type: 'circle',
      source: EVENTS_SOURCE,
      filter: selectedEventFilter(null),
      layout,
      paint: {
        'circle-radius': 19,
        'circle-color': 'rgba(0,0,0,0)',
        'circle-stroke-color': colors.ink,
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
      filter: NOT_CLUSTER,
      layout: {
        ...layout,
        'icon-image': ['concat', 'cat-', ['get', 'category']],
        'icon-allow-overlap': true,
        // Markers don't block labels: labels above them are placed regardless.
        'icon-ignore-placement': true,
      },
    },
    MARKERS_BEFORE_LAYER,
  );
}

export function selectedEventFilter(id: string | null): FilterSpecification {
  return ['all', NOT_CLUSTER, ['==', ['get', 'id'], id ?? '']] as FilterSpecification;
}
