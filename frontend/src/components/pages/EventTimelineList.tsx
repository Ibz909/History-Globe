import { Link } from 'react-router';
import { ticks, type TimeView } from '../../features/timeline/scale';
import type { HistoricalDate } from '../../types/event';
import type { CategoryId } from '../../types/event';
import { formatEventDate } from '../../utils/eventDates';
import { CategoryBadge } from '../ui/CategoryBadge';
import { cx } from '../ui/cx';

export interface TimelineItem {
  id: string;
  title: string;
  category: CategoryId;
  start: HistoricalDate;
  end: HistoricalDate | null;
  /** Small label above the title (e.g. "Part of"). */
  note?: string;
}

/** The years shown: the items' span with a little room either side (never zero-width). */
function spanOf(items: readonly TimelineItem[]): TimeView {
  const starts = items.map((e) => e.start.year);
  const ends = items.map((e) => e.end?.year ?? e.start.year);
  const lo = Math.min(...starts);
  const hi = Math.max(...ends);
  const pad = Math.max(2, (hi - lo) * 0.04);
  return { start: lo - pad, end: hi + pad };
}

/**
 * A dated list that doubles as a small timeline: each row is a link to the event's page, with a
 * bar (or dot) placed on a shared time axis. The text carries the meaning; the bars are visual.
 */
export function EventTimelineList({
  items,
  current,
  numbered = false,
}: {
  items: readonly TimelineItem[];
  /** Highlighted (e.g. the event whose page this is). */
  current?: string;
  numbered?: boolean;
}) {
  if (items.length === 0) return null;
  const view = spanOf(items);
  const at = (year: number) => `${((year - view.start) / (view.end - view.start)) * 100}%`;
  const axis = ticks(view, 5);
  return (
    <div>
      <div aria-hidden className="relative ml-auto hidden h-6 w-1/2 border-b border-rule sm:block">
        {axis.map((t) => (
          <span
            key={t.year}
            className="absolute bottom-1 -translate-x-1/2 text-[0.7rem] whitespace-nowrap text-ink-muted tabular-nums"
            style={{ left: at(t.year) }}
          >
            {t.label}
          </span>
        ))}
      </div>
      <ol className="divide-y divide-rule border-b border-rule">
        {items.map((e, i) => {
          const end = e.end?.year ?? e.start.year;
          const isCurrent = e.id === current;
          const label = (
            <span className="flex items-start gap-3">
              {numbered && (
                <span className="w-6 shrink-0 font-serif text-lg leading-6 text-bronze tabular-nums">
                  {i + 1}
                </span>
              )}
              <CategoryBadge category={e.category} size="sm" showLabel={false} />
              <span className="min-w-0">
                {e.note && <span className="block text-xs text-ink-muted">{e.note}</span>}
                <span className="block font-semibold text-ink first-letter:uppercase">
                  {e.title}
                </span>
                <span className="text-sm text-ink-muted">{formatEventDate(e.start, e.end)}</span>
              </span>
            </span>
          );
          return (
            <li
              key={e.id}
              className={cx(
                'grid items-center gap-2 py-3 sm:grid-cols-2',
                isCurrent && 'bg-paper-sunken',
              )}
            >
              {isCurrent ? (
                <span aria-current="page" className="px-1">
                  {label}
                </span>
              ) : (
                <Link
                  to={`/events/${e.id}`}
                  className="group rounded-sm px-1 hover:bg-paper-sunken [&_.font-semibold]:group-hover:underline"
                >
                  {label}
                </Link>
              )}
              <span aria-hidden className="relative hidden h-3 sm:block">
                <span className="absolute inset-x-0 top-1/2 h-px bg-rule" />
                <span
                  className={cx(
                    'absolute top-0 h-3 min-w-3 -translate-x-1.5 rounded-full',
                    isCurrent ? 'bg-bronze' : 'bg-ink/70',
                  )}
                  style={{
                    left: at(e.start.year),
                    width: `calc(${((end - e.start.year) / (view.end - view.start)) * 100}% + 0.75rem)`,
                  }}
                />
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
