import type { HistoricalEvent } from '../../types/event';
import { ordinal } from '../../utils/eventDates';
import { toHistorical } from '../../utils/years';
import { PERIOD_PRESETS, periodOf, type PeriodPreset } from './periods';

/**
 * The Events page's chronological grouping (SPEC §3 Timeline, §14 list view): period, then
 * century. Prehistory has no centuries (its dates are millennia apart and approximate).
 */
export interface CenturyGroup {
  /** "15th century CE"; null for prehistory, which is not split. */
  heading: string | null;
  key: string;
  events: HistoricalEvent[];
}

export interface PeriodGroup {
  period: PeriodPreset;
  count: number;
  centuries: CenturyGroup[];
}

/** The century an astronomical year falls in: 1–100 CE is the 1st century CE, 100–1 BCE the 1st BCE. */
export function centuryOf(astro: number): { key: string; label: string } {
  const { year, era } = toHistorical(astro);
  const n = Math.ceil(year / 100);
  return { key: `${era}${n}`, label: `${ordinal(n)} century ${era}` };
}

/** Earliest first, by start year, month and day, then title. */
export function byDate(a: HistoricalEvent, b: HistoricalEvent): number {
  return (
    a.start.year - b.start.year ||
    (a.start.month ?? 0) - (b.start.month ?? 0) ||
    (a.start.day ?? 0) - (b.start.day ?? 0) ||
    a.title.localeCompare(b.title, 'en')
  );
}

export function groupEvents(events: readonly HistoricalEvent[]): PeriodGroup[] {
  const groups = new Map<string, PeriodGroup>();
  for (const event of [...events].sort(byDate)) {
    const period = periodOf(event.start.year);
    if (!period) continue; // presets cover every year; kept for the type checker
    let group = groups.get(period.id);
    if (!group) {
      group = { period, count: 0, centuries: [] };
      groups.set(period.id, group);
    }
    group.count += 1;
    const century =
      period.start === null ? { key: 'all', label: null } : centuryOf(event.start.year);
    const last = group.centuries.at(-1);
    if (last?.key === century.key) last.events.push(event);
    else group.centuries.push({ heading: century.label, key: century.key, events: [event] });
  }
  // Keep the presets' order (sorting by date already does, but be explicit).
  return PERIOD_PRESETS.flatMap((p) => groups.get(p.id) ?? []);
}
