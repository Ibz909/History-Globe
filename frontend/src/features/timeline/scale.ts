/**
 * Linear, zoomable timeline scale over astronomical years (1 BCE = 0).
 * Ticks sit on round *historical* years (500 BCE, 1 CE, 500 CE…), so no tick can ever be "year 0".
 */
import { formatYear } from '../../utils/years';

export interface TimeView {
  start: number; // astronomical year at the left edge
  end: number; // astronomical year at the right edge (> start)
}

export interface Bounds {
  min: number;
  max: number;
}

export const MIN_SPAN = 20; // years visible at full zoom-in
export const DEFAULT_VIEW: TimeView = { start: -2999, end: 2030 }; // 3000 BCE – today

export const yearToFraction = (year: number, v: TimeView) => (year - v.start) / (v.end - v.start);
export const fractionToYear = (f: number, v: TimeView) => v.start + f * (v.end - v.start);

function clampView(start: number, end: number, b: Bounds): TimeView {
  const span = Math.min(Math.max(end - start, MIN_SPAN), b.max - b.min);
  let s = start;
  if (s < b.min) s = b.min;
  if (s + span > b.max) s = b.max - span;
  return { start: s, end: s + span };
}

/** Zoom by `factor` (< 1 zooms in) keeping `anchor` (a year) under the same point. */
export function zoomView(v: TimeView, factor: number, anchor: number, b: Bounds): TimeView {
  const f = yearToFraction(anchor, v);
  const span = (v.end - v.start) * factor;
  const start = anchor - f * span;
  return clampView(start, start + span, b);
}

export function panView(v: TimeView, years: number, b: Bounds): TimeView {
  return clampView(v.start + years, v.end + years, b);
}

/** A view that shows [from, to] with a little margin. */
export function viewAround(from: number, to: number, b: Bounds): TimeView {
  const pad = Math.max((to - from) * 0.08, MIN_SPAN / 2);
  return clampView(from - pad, to + pad, b);
}

const STEPS = [1, 2, 5];

/** A "nice" tick step (1, 2 or 5 × 10^k years) giving about `target` ticks. */
export function niceStep(span: number, target = 7): number {
  const raw = span / target;
  const power = 10 ** Math.floor(Math.log10(raw));
  for (const s of STEPS) if (s * power >= raw) return s * power;
  return 10 * power;
}

export interface Tick {
  year: number; // astronomical
  label: string;
}

/**
 * Ticks at historical multiples of the step on both sides of the BCE/CE boundary:
 * CE ticks at step, 2·step… and BCE ticks at step BCE, 2·step BCE… (astronomical 1 − n·step).
 * "1 CE" marks the boundary when there is room for it.
 */
export function ticks(v: TimeView, target = 7): Tick[] {
  const step = niceStep(v.end - v.start, target);
  const out: Tick[] = [];
  // CE side: historical year n·step = astronomical n·step
  for (let n = Math.max(1, Math.ceil(v.start / step)); n * step <= v.end; n++) {
    out.push({ year: n * step, label: formatYear(n * step) });
  }
  // BCE side: historical year n·step BCE = astronomical 1 − n·step
  for (let n = Math.max(1, Math.ceil((1 - v.end) / step)); 1 - n * step >= v.start; n++) {
    out.push({ year: 1 - n * step, label: formatYear(1 - n * step) });
  }
  if (
    v.start <= 1 &&
    v.end >= 1 &&
    step > 1 &&
    out.every((t) => Math.abs(t.year - 1) >= step / 2)
  ) {
    out.push({ year: 1, label: formatYear(1) });
  }
  return out.sort((a, b) => a.year - b.year);
}
