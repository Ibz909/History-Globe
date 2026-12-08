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
      country: 'FRA',
      event: null,
      historical: true,
    };
    const params = writeMapUrlState(new URLSearchParams('from=-500'), state);
    expect(params.get('from')).toBe('-500');
    expect(parseMapUrlState(params)).toEqual(state);
    expect(params.get('hist')).toBe('1');
    expect(writeMapUrlState(params, { ...state, country: null }).has('sel')).toBe(false);
    expect(writeMapUrlState(params, { ...state, historical: false }).has('hist')).toBe(false);
    expect(parseMapUrlState(new URLSearchParams('hist=yes')).historical).toBe(false);
  });

  it('accepts only valid QIDs and shows one selection at a time', () => {
    expect(parseMapUrlState(new URLSearchParams('event=Q83224')).event).toBe('Q83224');
    expect(parseMapUrlState(new URLSearchParams('event=Q0')).event).toBeNull();
    const both = parseMapUrlState(new URLSearchParams('event=Q83224&sel=GBR'));
    expect([both.event, both.country]).toEqual(['Q83224', null]);
  });
});
