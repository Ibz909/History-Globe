import { beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_MAP_SETTINGS, selectMapSettings, useMapSettings } from '../src/store/mapSettings';

const KEY = 'hg-map-settings';

describe('map settings store', () => {
  beforeEach(() => {
    localStorage.clear();
    useMapSettings.getState().reset();
  });

  it('starts from the defaults', () => {
    expect(selectMapSettings(useMapSettings.getState())).toEqual(DEFAULT_MAP_SETTINGS);
  });

  it('saves changes to localStorage', () => {
    useMapSettings.getState().set({ style: 'political', cities: false });
    const stored = JSON.parse(localStorage.getItem(KEY) ?? '{}') as { state: unknown };
    expect(stored.state).toEqual({ ...DEFAULT_MAP_SETTINGS, style: 'political', cities: false });
  });

  it('ignores invalid or unknown stored values', async () => {
    localStorage.setItem(
      KEY,
      JSON.stringify({ state: { style: 'atlas', labels: 'yes', borders: false }, version: 1 }),
    );
    await useMapSettings.persist.rehydrate();
    expect(selectMapSettings(useMapSettings.getState())).toEqual({
      ...DEFAULT_MAP_SETTINGS,
      borders: false,
    });
  });
});
