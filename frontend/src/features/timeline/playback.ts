/**
 * Playback over a year range (SPEC §7), computed client-side from data already loaded — no request
 * per step. Two modes:
 *  - during: events taking place within the current step [year, year + step − 1] (overlap rule);
 *  - cumulative: every event that has started by the end of the current step.
 */
import type { Feature, FeatureCollection, Point } from 'geojson';
import { formatYear, overlapsRange } from '../../utils/years';
import { niceStep } from './scale';

export type PlaybackMode = 'during' | 'cumulative';
export const SPEEDS = [0.5, 1, 2, 4] as const;
export type Speed = (typeof SPEEDS)[number];
/** Milliseconds per step at 1×. */
export const BASE_INTERVAL_MS = 1200;

export interface YearRange {
  from: number;
  to: number;
}

/** About 30 steps across the range, on a round number of years (min 1). */
export function stepFor(range: YearRange): number {
  return Math.max(1, niceStep(range.to - range.from + 1, 30));
}

/**
 * Step starts sit on round years: CE steps on multiples of the step (1900, 1905…), BCE steps on
 * round historical years (500 BCE = astronomical −499, 400 BCE…). Stepping from the BCE side lands
 * on 1 CE, and the next step starts at the first round CE year (e.g. 1 CE → 100 CE), so no step
 * ever starts at year 0.
 */
export function alignStart(year: number, step: number): number {
  if (year >= 1) return Math.max(1, Math.floor(year / step) * step);
  return 1 - Math.ceil((1 - year) / step) * step;
}

function nextStart(year: number, step: number): number {
  if (year === 1 && step > 1) return step;
  return year + step;
}

export function firstYear(range: YearRange): number {
  return alignStart(range.from, stepFor(range));
}

export function nextYear(year: number, range: YearRange): number | null {
  const next = nextStart(year, stepFor(range));
  return next > range.to ? null : next;
}

export function previousYear(year: number, range: YearRange): number {
  const step = stepFor(range);
  let y = firstYear(range);
  if (year <= y) return y;
  // Walk forward to the step just before `year` (steps are few; at most ~30).
  for (let n = nextStart(y, step); n < year; n = nextStart(n, step)) y = n;
  return y;
}

/** The years covered by the step starting at `year` (clipped to the range). */
export function stepWindow(year: number, range: YearRange): YearRange {
  return {
    from: Math.max(year, range.from),
    to: Math.min(range.to, nextStart(year, stepFor(range)) - 1),
  };
}

export function isActive(
  start: number,
  end: number | null,
  mode: PlaybackMode,
  window: YearRange,
): boolean {
  return mode === 'during' ? overlapsRange(start, end, window.from, window.to) : start <= window.to;
}

interface TimedProps {
  start_year: number;
  end_year: number;
}

/** Map points active at the playhead (features carry start_year / end_year from the API). */
export function activePoints<P extends TimedProps>(
  data: FeatureCollection<Point, P>,
  mode: PlaybackMode,
  window: YearRange,
): FeatureCollection<Point, P> {
  return {
    type: 'FeatureCollection',
    features: data.features.filter((f: Feature<Point, P>) =>
      isActive(f.properties.start_year, f.properties.end_year, mode, window),
    ),
  };
}

export const formatWindow = (w: YearRange) =>
  w.from === w.to ? formatYear(w.from) : `${formatYear(w.from)} – ${formatYear(w.to)}`;
