import type { HistoricalEvent } from '../../types/event';
import { eventDateText } from '../../utils/eventDates';
import { CategoryBadge } from '../ui/CategoryBadge';

/** Chronological list: the accessible, non-map way to browse the same events (SPEC §14). */
export function EventList({
  events,
  onSelectEvent,
}: {
  events: readonly HistoricalEvent[];
  onSelectEvent: (id: string) => void;
}) {
  return (
    <ol className="divide-y divide-rule border-y border-rule">
      {events.map((e) => (
        <li key={e.id}>
          <button
            type="button"
            onClick={() => {
              onSelectEvent(e.id);
            }}
            className="flex min-h-14 w-full items-start gap-3 py-3 text-left hover:bg-paper-sunken"
          >
            <CategoryBadge category={e.category} size="sm" showLabel={false} />
            <span>
              <span className="block font-semibold text-ink first-letter:uppercase">{e.title}</span>
              <span className="text-sm text-ink-muted">{eventDateText(e)}</span>
            </span>
          </button>
        </li>
      ))}
    </ol>
  );
}
