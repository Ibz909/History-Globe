import data from '../../../../data/reference/periods.json';

/**
 * Period presets (SPEC §7), shared with the data pipeline via data/reference/periods.json.
 * Boundaries are conventional, approximate and region-dependent; the UI labels them as such.
 * Astronomical years (1 BCE = 0); half-open ranges start ≤ year < end; null = open-ended.
 */
export interface PeriodPreset {
  id: string;
  label: string;
  start: number | null;
  end: number | null;
}

export const PERIOD_PRESETS: readonly PeriodPreset[] = data.periods;

export function periodOf(year: number): PeriodPreset | undefined {
  return PERIOD_PRESETS.find(
    (p) => (p.start === null || year >= p.start) && (p.end === null || year < p.end),
  );
}
