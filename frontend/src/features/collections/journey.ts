/**
 * Guided journeys in the URL (the URL is the source of truth):
 *   /explore?journey=<collection slug>&step=<1-based step>
 * A step selects its event, sets the time range to the event's period and flies to it.
 */
import { periodOf } from '../events/periods';
import {
  NO_FILTERS,
  presetRange,
  writeFilters,
  type EventFilters,
} from '../filters/filterUrlState';

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const MAX_STEP = 50; // collections hold at most 50 events (importer limit)

export interface JourneyState {
  slug: string;
  /** 1-based. */
  step: number;
}

export function parseJourney(params: URLSearchParams): JourneyState | null {
  const slug = params.get('journey');
  if (!slug || slug.length > 64 || !SLUG.test(slug)) return null;
  const raw = params.get('step');
  const step = raw !== null && /^\d{1,2}$/.test(raw) ? Number(raw) : 1;
  return { slug, step: Math.min(MAX_STEP, Math.max(1, step)) };
}

export function writeJourney(params: URLSearchParams, j: JourneyState | null): URLSearchParams {
  const next = new URLSearchParams(params);
  if (j) {
    next.set('journey', j.slug);
    next.set('step', String(j.step));
  } else {
    next.delete('journey');
    next.delete('step');
  }
  return next;
}

/** The filters a step sets: the event's conventional period, and nothing else that could hide it. */
export function stepFilters(startYear: number): EventFilters {
  const period = periodOf(startYear);
  return { ...NO_FILTERS, ...(period ? presetRange(period) : {}) };
}

/** URL for a step: journey keys, the step's event, and its period as the time range. */
export function stepParams(
  params: URLSearchParams,
  j: JourneyState,
  event: { id: string; startYear: number },
): URLSearchParams {
  const next = writeFilters(writeJourney(params, j), stepFilters(event.startYear));
  next.set('event', event.id);
  next.delete('sel');
  return next;
}
