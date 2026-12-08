/**
 * Which year the historical borders layer shows (Phase 9). Cliopatria gives each polity's
 * territory for spans of years; the map shows the polities whose span contains one year.
 */
import { formatYear } from '../../utils/years';

/** Cliopatria v0.2.2 covers 3400 BCE – 2024 CE (astronomical years). */
export const CLIOPATRIA_COVERAGE = { from: -3399, to: 2024 } as const;

/**
 * Ancient place names (Pleiades) show up to AD 640, where Pleiades ends Late Antiquity. Many of
 * its places are attested later too, but the layer is meant for the ancient world.
 */
export const ANCIENT_PLACES_END = 640;

export type BordersYearSource = 'event' | 'playback' | 'range';

export interface BordersYear {
  year: number;
  source: BordersYearSource;
}

/**
 * The selected event's start year wins; otherwise the playback step; otherwise the start of the
 * chosen time range. Nothing chosen: no year (the map shows no historical borders).
 */
export function bordersYear(input: {
  eventStart: number | null;
  playYear: number | null;
  rangeFrom: number | null;
}): BordersYear | null {
  if (input.eventStart !== null) return { year: input.eventStart, source: 'event' };
  if (input.playYear !== null) return { year: input.playYear, source: 'playback' };
  if (input.rangeFrom !== null) return { year: input.rangeFrom, source: 'range' };
  return null;
}

export function inCoverage(year: number): boolean {
  return year >= CLIOPATRIA_COVERAGE.from && year <= CLIOPATRIA_COVERAGE.to;
}

const SOURCE_TEXT: Record<BordersYearSource, string> = {
  event: 'the selected event',
  playback: 'playback',
  range: 'the start of the time range',
};

/** Short legend text for the layer, e.g. "Borders c. 1066 CE (approximate)". */
export function bordersCaption(by: BordersYear | null): { title: string; detail: string } {
  if (by === null) {
    return {
      title: 'Choose a year on the timeline to see borders',
      detail: 'Select an event, play the timeline or set a time range.',
    };
  }
  if (!inCoverage(by.year)) {
    return {
      title: `No historical borders for ${formatYear(by.year)}`,
      detail: `Cliopatria covers ${formatYear(CLIOPATRIA_COVERAGE.from)} – ${formatYear(CLIOPATRIA_COVERAGE.to)}.`,
    };
  }
  return {
    title: `Borders ${formatYear(by.year, { approximate: true })} (approximate)`,
    detail: `Year from ${SOURCE_TEXT[by.source]}.`,
  };
}

/** "c. 1066 CE – 1071 CE" for one Cliopatria span. */
export function spanText(from: number, to: number): string {
  return from === to
    ? formatYear(from, { approximate: true })
    : `${formatYear(from, { approximate: true })} – ${formatYear(to)}`;
}
