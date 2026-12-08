import { describe, expect, it } from 'vitest';
import { DEFAULT_MAP_STATE, parseMapUrlState, writeMapUrlState } from '../src/utils/mapUrlState';

describe('map URL state', () => {
  it('falls back to defaults for missing or invalid values', () => {
    expect(parseMapUrlState(new URLSearchParams())).toEqual(DEFAULT_MAP_STATE);
    const bad = parseMapUrlState(new URLSearchParams('proj=3d&c=abc,1&z=&sel=<script>'));
    expect(bad).toEqual(DEFAULT_MAP_STATE);
  });

  it('clamps latitude and zoom and wraps longitude', () => {
    const s = parseMapUrlState(new URLSearchParams('c=190,95&z=40'));
    expect(s.center).toEqual([-170, 85]);
    expect(s.zoom).toBe(12);
  });

  it('round-trips and keeps unrelated params', () => {
    const state = {
      projection: 'flat' as const,
      center: [2.3522, 48.8566] as [number, number],
      zoom: 4.25,
      selected: 'FRA',
    };
    const params = writeMapUrlState(new URLSearchParams('from=-500'), state);
    expect(params.get('from')).toBe('-500');
    expect(parseMapUrlState(params)).toEqual(state);
    expect(writeMapUrlState(params, { ...state, selected: null }).has('sel')).toBe(false);
  });
});
