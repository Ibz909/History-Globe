import { describe, expect, it } from 'vitest';
import type { HistoricalDate } from '../src/types/event';
import {
  calendarNote,
  eventDateText,
  formatEventDate,
  formatHistoricalDate,
} from '../src/utils/eventDates';

const d = (
  year: number,
  precision: HistoricalDate['precision'],
  month: number | null = null,
  day: number | null = null,
  calendar: HistoricalDate['calendar'] = 'gregorian',
): HistoricalDate => ({ year, month, day, precision, calendar });

describe('formatHistoricalDate', () => {
  it('formats each precision', () => {
    expect(formatHistoricalDate(d(1066, 'day', 10, 14, 'julian'))).toBe('14 October 1066 CE');
    expect(formatHistoricalDate(d(325, 'month', 5))).toBe('May 325 CE');
    expect(formatHistoricalDate(d(-489, 'year'))).toBe('490 BCE');
    expect(formatHistoricalDate(d(1934, 'decade'))).toBe('1930s CE');
    expect(formatHistoricalDate(d(-449, 'century'))).toBe('5th century BCE');
    expect(formatHistoricalDate(d(1201, 'century'))).toBe('13th century CE');
    expect(formatHistoricalDate(d(1911, 'century'))).toBe('20th century CE');
    expect(formatHistoricalDate(d(-71859, 'ten-thousand-years'))).toBe('c. 70,000 BCE');
    expect(formatHistoricalDate(d(-149999, 'hundred-thousand-years'))).toBe('c. 200,000 BCE');
  });
});

describe('formatEventDate', () => {
  it('collapses same-era year ranges and omits redundant ends', () => {
    expect(formatEventDate(d(1791, 'year'), d(1804, 'year'))).toBe('1791–1804 CE');
    expect(formatEventDate(d(1929, 'day', 10, 24), d(1929, 'day', 10, 24))).toBe(
      '24 October 1929 CE',
    );
    expect(formatEventDate(d(-9, 'year'), d(9, 'year'))).toBe('10 BCE – 9 CE');
  });

  it('notes the Julian calendar for day-precise dates', () => {
    expect(calendarNote(d(1066, 'day', 10, 14, 'julian'))).toBe('Julian calendar');
    expect(calendarNote(d(325, 'month', 5, null, 'julian'))).toBeNull();
  });
});

describe('eventDateText', () => {
  it('flags dates that differ between sources', () => {
    const start = d(-489, 'day', 9, 12, 'julian');
    expect(eventDateText({ start, end: null, dateDisputed: true })).toBe(
      '12 September 490 BCE · sources differ',
    );
    expect(eventDateText({ start, end: null, dateDisputed: false })).toBe('12 September 490 BCE');
  });
});
