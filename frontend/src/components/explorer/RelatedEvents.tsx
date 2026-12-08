import type { ApiRelated } from '../../types/api';
import { formatEventDate } from '../../utils/eventDates';
import { CategoryBadge } from '../ui/CategoryBadge';
import { EmptyState } from '../ui/Notices';

const RELATION: Record<ApiRelated['relation'], string> = {
  part_of: 'Part of',
  has_part: 'Includes',
  follows: 'Came after',
  followed_by: 'Followed by',
};

interface RelatedEventsProps {
  related: ApiRelated[] | undefined;
  loading: boolean;
  onSelectEvent: (id: string) => void;
}

/** Related events that are in this dataset (Wikidata part-of / follows / followed-by links). */
export function RelatedEvents({ related, loading, onSelectEvent }: RelatedEventsProps) {
  if (loading) return <p className="text-sm text-ink-muted">Loading related events…</p>;
  if (!related || related.length === 0) {
    return <EmptyState>No related events in the current dataset yet.</EmptyState>;
  }
  return (
    <ul className="divide-y divide-rule border-y border-rule">
      {related.map(({ relation, event }) => (
        <li key={`${relation}-${event.id}`}>
          <button
            type="button"
            onClick={() => {
              onSelectEvent(event.id);
            }}
            className="flex w-full items-start gap-3 py-3 text-left hover:bg-paper-sunken"
          >
            <CategoryBadge category={event.category} size="sm" showLabel={false} />
            <span>
              <span className="block text-xs text-ink-muted">{RELATION[relation]}</span>
              <span className="block font-semibold text-ink first-letter:uppercase">
                {event.title}
              </span>
              <span className="text-sm text-ink-muted">
                {formatEventDate(event.start, event.end)}
              </span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
