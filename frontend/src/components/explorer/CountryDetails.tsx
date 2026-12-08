import { ArrowRight, Filter, ZoomIn } from 'lucide-react';
import { Link } from 'react-router';
import type { Country } from '../../features/countries/countryIndex';
import type { HistoricalEvent } from '../../types/event';
import { eventDateText } from '../../utils/eventDates';
import { Button } from '../ui/Button';
import { CategoryBadge } from '../ui/CategoryBadge';
import { EmptyState } from '../ui/Notices';

interface CountryDetailsProps {
  code: string;
  country: Country | null;
  /** Events within this country's present-day borders. */
  events: readonly HistoricalEvent[];
  onSelectEvent: (id: string) => void;
  onZoomTo: (country: Country) => void;
  /** Filter the map/list to this country (null when it is already the active filter). */
  onFilter: ((country: Country) => void) | null;
  loading: boolean;
  /** True when other filters (period, category…) narrow the list below. */
  filtered: boolean;
}

/** SPEC §6: keep the modern state, events within its present borders and earlier polities apart. */
export function CountryDetails({
  code,
  country,
  events,
  onSelectEvent,
  onZoomTo,
  onFilter,
  loading,
  filtered,
}: CountryDetailsProps) {
  const name = country?.name ?? null;
  const here = events; // already this country's events (from /countries/{id}/events)
  const dependent = country && country.type !== 'Sovereign country' && country.sovereign !== name;
  return (
    <article className="space-y-6">
      <header className="space-y-3">
        <p className="text-xs font-semibold tracking-[var(--tracking-caps)] text-bronze uppercase">
          Country · modern borders
        </p>
        <h2 className="text-2xl">{name ?? code}</h2>
        {country && (
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
            {country.nameLong !== country.name && (
              <>
                <dt className="text-ink-muted">Full name</dt>
                <dd>{country.nameLong}</dd>
              </>
            )}
            <dt className="text-ink-muted">Region</dt>
            <dd>
              {country.subregion}, {country.continent}
            </dd>
            {dependent && (
              <>
                <dt className="text-ink-muted">Status (Natural Earth)</dt>
                <dd>
                  {country.type}, {country.sovereign}
                </dd>
              </>
            )}
          </dl>
        )}
        <div className="flex flex-wrap gap-2">
          <Button
            disabled={!country}
            icon={<ZoomIn aria-hidden className="size-4" />}
            onClick={() => {
              if (country) onZoomTo(country);
            }}
          >
            Zoom to
          </Button>
          <Button
            disabled={!country || onFilter === null}
            icon={<Filter aria-hidden className="size-4" />}
            onClick={() => {
              if (country && onFilter) onFilter(country);
            }}
          >
            {onFilter === null ? 'Filtered to this country' : 'Filter to this country'}
          </Button>
          <Link
            to={`/countries/${code}`}
            className="inline-flex h-9 items-center gap-1 text-sm font-semibold text-focus underline underline-offset-2"
          >
            Full page
            <ArrowRight aria-hidden className="size-4" />
          </Link>
        </div>
      </header>

      <section className="space-y-2">
        <h3 className="text-lg">The modern state</h3>
        <EmptyState />
      </section>

      <section className="space-y-2">
        <h3 className="text-lg">Events within its present-day borders</h3>
        {filtered && (
          <p className="text-xs text-ink-muted">Showing events that match the active filters.</p>
        )}
        {loading ? (
          <p className="text-sm text-ink-muted">Loading events…</p>
        ) : here.length === 0 ? (
          <EmptyState>
            {filtered
              ? 'No events here match the active filters.'
              : 'No events here in the current dataset yet.'}
          </EmptyState>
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
