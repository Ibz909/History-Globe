import { Filter, ZoomIn } from 'lucide-react';
import type { HistoricalEvent } from '../../types/event';
import { eventDateText } from '../../utils/eventDates';
import { Button } from '../ui/Button';
import { CategoryBadge } from '../ui/CategoryBadge';
import { EmptyState } from '../ui/Notices';

interface CountryDetailsProps {
  code: string;
  name: string | null;
  events: readonly HistoricalEvent[];
  onSelectEvent: (id: string) => void;
}

/** SPEC §6: keep the modern state, events within its present borders and earlier polities apart. */
export function CountryDetails({ code, name, events, onSelectEvent }: CountryDetailsProps) {
  const here = name ? events.filter((e) => e.modernCountries.includes(name)) : [];
  return (
    <article className="space-y-6">
      <header className="space-y-3">
        <p className="text-xs font-semibold tracking-[var(--tracking-caps)] text-bronze uppercase">
          Country · modern borders
        </p>
        <h2 className="text-2xl">{name ?? code}</h2>
        <div className="flex flex-wrap gap-2">
          <Button disabled icon={<ZoomIn aria-hidden className="size-4" />}>
            Zoom to
          </Button>
          <Button disabled icon={<Filter aria-hidden className="size-4" />}>
            Filter to this country
          </Button>
        </div>
        <p className="text-xs text-ink-muted">Zoom and filter arrive with the map engine.</p>
      </header>

      <section className="space-y-2">
        <h3 className="text-lg">The modern state</h3>
        <EmptyState />
      </section>

      <section className="space-y-2">
        <h3 className="text-lg">Events within its present-day borders</h3>
        {here.length === 0 ? (
          <EmptyState>No sample events here yet.</EmptyState>
        ) : (
          <ul className="divide-y divide-rule border-y border-rule">
            {here.map((e) => (
              <li key={e.id}>
                <button
                  type="button"
                  onClick={() => {
                    onSelectEvent(e.id);
                  }}
                  className="flex w-full items-start gap-3 py-3 text-left hover:bg-paper-sunken"
                >
                  <CategoryBadge category={e.category} size="sm" showLabel={false} />
                  <span>
                    <span className="block font-semibold text-ink first-letter:uppercase">
                      {e.title}
                    </span>
                    <span className="text-sm text-ink-muted">{eventDateText(e)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-2">
        <h3 className="text-lg">Earlier states and peoples on this land</h3>
        <EmptyState />
      </section>
    </article>
  );
}
