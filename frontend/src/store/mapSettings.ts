import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

/** Map styles that exist. Atlas/terrain styles arrive in Phase 9 and are not listed until then. */
export type MapStyleId = 'natural' | 'political';

export interface MapSettings {
  style: MapStyleId;
  borders: boolean;
  labels: boolean;
  cities: boolean;
  markers: boolean;
}

export const DEFAULT_MAP_SETTINGS: MapSettings = {
  style: 'natural',
  borders: true,
  labels: true,
  cities: true,
  markers: true,
};

interface MapSettingsState extends MapSettings {
  set: (patch: Partial<MapSettings>) => void;
  reset: () => void;
}

/** UI-only preferences (SPEC §4), saved in localStorage. Not part of the shareable URL. */
export const useMapSettings = create<MapSettingsState>()(
  persist(
    (set) => ({
      ...DEFAULT_MAP_SETTINGS,
      set: (patch) => {
        set(patch);
      },
      reset: () => {
        set(DEFAULT_MAP_SETTINGS);
      },
    }),
    {
      name: 'hg-map-settings',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: ({ style, borders, labels, cities, markers }) => ({
        style,
        borders,
        labels,
        cities,
        markers,
      }),
      // Ignore stored values that are no longer valid (e.g. a removed style).
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<MapSettings>;
        return {
          ...current,
          style: p.style === 'political' || p.style === 'natural' ? p.style : current.style,
          borders: typeof p.borders === 'boolean' ? p.borders : current.borders,
          labels: typeof p.labels === 'boolean' ? p.labels : current.labels,
          cities: typeof p.cities === 'boolean' ? p.cities : current.cities,
          markers: typeof p.markers === 'boolean' ? p.markers : current.markers,
        };
      },
    },
  ),
);

export const selectMapSettings = (s: MapSettingsState): MapSettings => ({
  style: s.style,
  borders: s.borders,
  labels: s.labels,
  cities: s.cities,
  markers: s.markers,
});
