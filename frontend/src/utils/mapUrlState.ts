/**
 * Map view state in the URL (the URL is the source of truth).
 *   ?proj=globe|flat&c=<lng>,<lat>&z=<zoom>&sel=<ADM0_A3>
 */
export type ProjectionMode = 'globe' | 'flat';

export interface MapUrlState {
  projection: ProjectionMode;
  center: [lng: number, lat: number];
  zoom: number;
  selected: string | null;
}

export const DEFAULT_MAP_STATE: MapUrlState = {
  projection: 'globe',
  center: [15, 30],
  zoom: 1.6,
  selected: null,
};

const MAX_LAT = 85;
const MAX_ZOOM = 12;
const COUNTRY_CODE = /^[A-Z0-9]{3}$/;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const wrapLng = (lng: number) =>
  lng >= -180 && lng <= 180 ? lng : ((((lng + 180) % 360) + 360) % 360) - 180;
const round = (v: number, digits: number) => Number(v.toFixed(digits));

export function parseMapUrlState(params: URLSearchParams): MapUrlState {
  const proj = params.get('proj');
  const projection: ProjectionMode =
    proj === 'flat' || proj === 'globe' ? proj : DEFAULT_MAP_STATE.projection;

  let center = DEFAULT_MAP_STATE.center;
  const [lngRaw, latRaw, extra] = (params.get('c') ?? '').split(',');
  const lng = Number(lngRaw);
  const lat = Number(latRaw);
  if (extra === undefined && lngRaw && latRaw && Number.isFinite(lng) && Number.isFinite(lat)) {
    center = [wrapLng(lng), clamp(lat, -MAX_LAT, MAX_LAT)];
  }

  const zRaw = params.get('z');
  const z = Number(zRaw);
  const zoom =
    zRaw !== null && zRaw !== '' && Number.isFinite(z)
      ? clamp(z, 0, MAX_ZOOM)
      : DEFAULT_MAP_STATE.zoom;

  const sel = params.get('sel')?.toUpperCase() ?? null;
  const selected = sel && COUNTRY_CODE.test(sel) ? sel : null;

  return { projection, center, zoom, selected };
}

/** Writes map keys into a copy of `params`, leaving unrelated keys (future filters) untouched. */
export function writeMapUrlState(params: URLSearchParams, state: MapUrlState): URLSearchParams {
  const next = new URLSearchParams(params);
  next.set('proj', state.projection);
  next.set('c', `${round(state.center[0], 4)},${round(state.center[1], 4)}`);
  next.set('z', String(round(state.zoom, 2)));
  if (state.selected) next.set('sel', state.selected);
  else next.delete('sel');
  return next;
}
