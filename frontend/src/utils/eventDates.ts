import type { HistoricalDate } from '../types/event';
import { formatYear, toHistorical } from './years';

// Static month names: historical dates never go through JS Date.
const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

const month = (m: number | null) => (m && m >= 1 && m <= 12 ? MONTHS[m - 1] : null);

/** "14 October 1066 CE", "May 325 CE", "490 BCE", "1930s CE", "5th century BCE". */
export function formatHistoricalDate(date: HistoricalDate): string {
  const { year: y, era } = toHistorical(date.year);
  switch (date.precision) {
    case 'day': {
      const m = month(date.month);
      return m && date.day ? `${date.day} ${m} ${formatYear(date.year)}` : formatYear(date.year);
    }
    case 'month': {
      const m = month(date.month);
      return m ? `${m} ${formatYear(date.year)}` : formatYear(date.year);
    }
    case 'year':
      return formatYear(date.year);
    case 'decade':
      return `${Math.floor(y / 10) * 10}s ${era}`;
    case 'century': {
      const c = Math.ceil(y / 100);
      return `${ordinal(c)} century ${era}`;
    }
    case 'ten-thousand-years':
    case 'hundred-thousand-years': {
      // Show the stored year rounded to the stated precision, always as approximate.
      const step = date.precision === 'ten-thousand-years' ? 10_000 : 100_000;
      const rounded = Math.max(step, Math.round(y / step) * step);
      return `c. ${new Intl.NumberFormat('en-GB').format(rounded)} ${era}`;
    }
    case 'millennium': {
      const k = Math.ceil(y / 1000);
      return `${ordinal(k)} millennium ${era}`;
    }
  }
}

/** Range text; omits the end when it adds nothing. */
export function formatEventDate(start: HistoricalDate, end: HistoricalDate | null): string {
  const first = formatHistoricalDate(start);
  if (!end) return first;
  const last = formatHistoricalDate(end);
  if (last === first) return first;
  if (start.precision === 'year' && end.precision === 'year') {
    const a = toHistorical(start.year);
    const b = toHistorical(end.year);
    if (a.era === b.era) return `${a.year}–${b.year} ${a.era}`;
  }
  return `${first} – ${last}`;
}

export function calendarNote(date: HistoricalDate): string | null {
  return date.calendar === 'julian' && date.precision === 'day' ? 'Julian calendar' : null;
}

export function ordinal(n: number): string {
  const rem100 = n % 100;
  if (rem100 >= 11 && rem100 <= 13) return `${n}th`;
  return `${n}${{ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] ?? 'th'}`;
}

/** Date text for compact listings; flags dates that differ between sources. */
export function eventDateText(event: {
  start: HistoricalDate;
  end: HistoricalDate | null;
  dateDisputed: boolean;
}): string {
  const text = formatEventDate(event.start, event.end);
  return event.dateDisputed ? `${text} · sources differ` : text;
}
