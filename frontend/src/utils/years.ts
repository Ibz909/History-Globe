/**
 * Historical years are stored as astronomical integer years:
 *   1 CE = 1, 1 BCE = 0, 2 BCE = -1, 500 BCE = -499.
 * Conversion to BCE/CE happens only at display time. There is no "year 0" in display.
 * Never use JS Date for historical years.
 */
export type AstronomicalYear = number;
export type Era = 'BCE' | 'CE';

export interface HistoricalYear {
  year: number; // >= 1
  era: Era;
}

function assertInteger(year: number): void {
  if (!Number.isInteger(year)) throw new RangeError(`Year must be an integer, got ${year}`);
}

export function toHistorical(astro: AstronomicalYear): HistoricalYear {
  assertInteger(astro);
  return astro > 0 ? { year: astro, era: 'CE' } : { year: 1 - astro, era: 'BCE' };
}

export function fromHistorical({ year, era }: HistoricalYear): AstronomicalYear {
  assertInteger(year);
  if (year < 1) throw new RangeError('Historical years start at 1 (there is no year 0)');
  return era === 'CE' ? year : 1 - year;
}

const grouped = new Intl.NumberFormat('en-GB', { useGrouping: true });

export interface FormatYearOptions {
  /** Prefix with "c." for approximate dates. */
  approximate?: boolean;
}

/** formatYear(-499) → "500 BCE"; formatYear(1066) → "1066 CE"; formatYear(-9999) → "10,000 BCE". */
export function formatYear(astro: AstronomicalYear, options: FormatYearOptions = {}): string {
  const { year, era } = toHistorical(astro);
  // Group digits only for 5+ digit years, so "1066" is not shown as "1,066".
  const digits = year >= 10_000 ? grouped.format(year) : String(year);
  return `${options.approximate ? 'c. ' : ''}${digits} ${era}`;
}

/** Overlap rule (SPEC §7): an event matches [a, b] if start ≤ b AND (end ?? start) ≥ a. */
export function overlapsRange(
  start: AstronomicalYear,
  end: AstronomicalYear | null,
  rangeStart: AstronomicalYear,
  rangeEnd: AstronomicalYear,
): boolean {
  return start <= rangeEnd && (end ?? start) >= rangeStart;
}

/**
 * Parse a year typed by a person ("500" + "BCE") into an astronomical year.
 * Returns null for empty input; throws RangeError for anything that is not a whole year ≥ 1.
 */
export function parseYearInput(text: string, era: Era): AstronomicalYear | null {
  const trimmed = text.trim().replace(/[,\s]/g, '');
  if (trimmed === '') return null;
  if (!/^\d{1,7}$/.test(trimmed)) throw new RangeError('Enter a whole year, e.g. 500');
  const year = Number(trimmed);
  if (year < 1) throw new RangeError('There is no year 0: use 1 BCE or 1 CE');
  return fromHistorical({ year, era });
}
