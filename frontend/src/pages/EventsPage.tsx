import { Map as MapIcon, SlidersHorizontal } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { FilterPanel } from '../components/explorer/FilterPanel';
import { PageShell } from '../components/layout/PageShell';
import { useDocumentTitle } from '../components/layout/useDocumentTitle';
import { Button } from '../components/ui/Button';
import { CategoryBadge } from '../components/ui/CategoryBadge';
import { Eyebrow } from '../components/ui/Eyebrow';
import { EmptyState } from '../components/ui/Notices';
import { useCountries } from '../features/countries/countryIndex';
import { fromSummary } from '../features/events/adapters';
import { groupEvents } from '../features/events/eventGroups';
import {
  NO_FILTERS,
  filterSearch,
  hasFilters,
  parseFilters,
  writeFilters,
  type EventFilters,
} from '../features/filters/filterUrlState';
import { useEvents } from '../services/queries';
import type { CategoryId, HistoricalEvent } from '../types/event';
import { eventDateText } from '../utils/eventDates';
import { useUrlParams } from '../utils/useUrlParams';

/**
 * Every event as a chronological list, grouped by period and century: the accessible, non-map
 * way to browse (SPEC §14) and the Timeline page (SPEC §3). It shares the explorer's URL filters,
 * so the same link works on the map and here.
 */
export function EventsPage() {
  useDocumentTitle('Events');
  const [searchParams, setSearchParams] = useUrlParams();
  const filters = useMemo(() => parseFilters(searchParams), [searchParams]);
  const [filtersOpen, setFiltersOpen] = useState(false); // below lg only; always shown on desktop
  const countries = useCountries();

  const eventsQuery = useEvents(filters);
  const allEventsQuery = useEvents(NO_FILTERS);
  const events = useMemo(() => eventsQuery.data?.items.map(fromSummary) ?? [], [eventsQuery.data]);
  const groups = useMemo(() => groupEvents(events), [events]);
  const categoryCounts = useMemo(() => {
    const counts: Partial<Record<CategoryId, number>> = {};
    for (const e of allEventsQuery.data?.items ?? []) {
      counts[e.category] = (counts[e.category] ?? 0) + 1;
    }
    return counts;
  }, [allEventsQuery.data]);

  const updateFilters = useCallback(
    (patch: Partial<EventFilters>) => {
      setSearchParams((prev) => writeFilters(prev, { ...parseFilters(prev), ...patch }));
    },
    [setSearchParams],
  );
  const resetFilters = useCallback(() => {
    setSearchParams((prev) => writeFilters(prev, NO_FILTERS));
  }, [setSearchParams]);
  const nameOf = useCallback(
    (id: string) => countries?.find((c) => c.id === id)?.name ?? id,
    [countries],
  );

  const total = eventsQuery.data?.total ?? null;
  const filtered = hasFilters(filters);
  const query = filterSearch(filters);

  return (
    <PageShell wide>
      <header className="max-w-2xl space-y-3">
        <Eyebrow>Events</Eyebrow>
        <h1 className="text-4xl lg:text-5xl">Events in order of time</h1>
        <p className="text-lg text-ink-muted">
          Every event in the atlas as a list, from prehistory to today, grouped by period and
          century. Use the filters to narrow it down; the same filters apply on the map.
        </p>
        <p className="text-sm text-ink-muted">
          Periods are conventional and approximate. Events are listed under the year they began.
        </p>
        <p>
          <Link
            to={`/explore${query}`}
            className="inline-flex items-center gap-2 font-semibold text-focus underline underline-offset-2"
          >
            <MapIcon aria-hidden className="size-4" />
            {filtered ? 'View these events on the map' : 'View on the map'}
          </Link>
        </p>
      </header>

      <div className="mt-10 grid gap-8 lg:grid-cols-[20rem_minmax(0,1fr)] lg:gap-12">
        <div>
          <a
            href="#results"
            className="sr-only z-10 bg-ink px-3 py-2 text-paper focus:not-sr-only focus:absolute"
          >
            Skip to results
          </a>
          <div className="lg:hidden">
            <Button
              variant="secondary"
              aria-expanded={filtersOpen}
              aria-controls="event-filters"
              icon={<SlidersHorizontal aria-hidden className="size-4" />}
              onClick={() => {
                setFiltersOpen((open) => !open);
              }}
            >
              {filtersOpen ? 'Hide filters' : filtered ? 'Show filters (active)' : 'Show filters'}
            </Button>
          </div>
          <aside
            id="event-filters"
            aria-label="Filters"
            className={`${filtersOpen ? 'mt-4 block' : 'hidden'} border border-rule bg-paper-raised lg:sticky lg:top-6 lg:mt-0 lg:block lg:h-[calc(100dvh-3rem)]`}
          >
            <FilterPanel
              filters={filters}
              onChange={updateFilters}
              onReset={resetFilters}
              total={total}
              loading={eventsQuery.isFetching && eventsQuery.isPlaceholderData}
              categoryCounts={categoryCounts}
              countryName={nameOf}
            />
          </aside>
        </div>

        <section id="results" aria-label="Results" tabIndex={-1} className="min-w-0 outline-none">
          {eventsQuery.isPending ? (
            <p role="status" className="text-ink-muted">
              Loading events…
            </p>
          ) : eventsQuery.isError ? (
            <EmptyState>Events couldn’t be loaded. Try again later.</EmptyState>
          ) : total === 0 ? (
            <EmptyState>
              No events match these filters.{' '}
              <button
                type="button"
                onClick={resetFilters}
                className="text-focus underline underline-offset-2"
              >
                Reset all filters
              </button>
            </EmptyState>
          ) : (
            <>
              <p className="border-b border-ink pb-3 text-sm text-ink-muted">
                <span className="font-semibold text-ink tabular-nums">{total}</span>{' '}
                {total === 1 ? 'event' : 'events'}
                {filtered ? (total === 1 ? ' matches the filters' : ' match the filters') : ''}
              </p>
              <nav aria-label="Periods" className="py-4">
                <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
                  {groups.map((g) => (
                    <li key={g.period.id}>
                      <a
                        href={`#period-${g.period.id}`}
                        className="text-focus underline underline-offset-2"
                      >
                        {g.period.label}
                      </a>{' '}
                      <span className="text-ink-muted tabular-nums">({g.count})</span>
                    </li>
                  ))}
                </ul>
              </nav>
              {groups.map((g) => (
                <section
                  key={g.period.id}
                  id={`period-${g.period.id}`}
                  aria-labelledby={`period-${g.period.id}-h`}
                  className="scroll-mt-6 pt-6"
                >
                  <h2 id={`period-${g.period.id}-h`} className="text-3xl">
                    {g.period.label}{' '}
                    <span className="font-sans text-base font-normal text-ink-muted">
                      {g.count} {g.count === 1 ? 'event' : 'events'}
                    </span>
                  </h2>
                  {g.centuries.map((c) => (
                    <div key={c.key} className="mt-4">
                      {c.heading && (
                        <h3 className="pb-2 font-sans text-sm font-semibold tracking-[var(--tracking-caps)] text-ink-muted uppercase">
                          {c.heading}
                        </h3>
                      )}
                      <ol className="divide-y divide-rule border-y border-rule">
                        {c.events.map((e) => (
                          <EventRow key={e.id} event={e} mapQuery={query} />
                        ))}
                      </ol>
                    </div>
                  ))}
                </section>
              ))}
            </>
          )}
        </section>
      </div>
    </PageShell>
  );
}

function EventRow({ event, mapQuery }: { event: HistoricalEvent; mapQuery: string }) {
  const mapLink = `/explore${mapQuery ? `${mapQuery}&` : '?'}event=${encodeURIComponent(event.id)}`;
  return (
    <li className="flex flex-col gap-1 py-3 sm:flex-row sm:items-start sm:gap-4">
      <div className="min-w-0 flex-1 space-y-1">
        <p className="font-semibold text-ink first-letter:uppercase">
          <Link
            to={`/events/${encodeURIComponent(event.id)}`}
            className="underline-offset-4 hover:underline hover:decoration-bronze"
          >
            {event.title}
          </Link>
        </p>
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-muted">
          <span>{eventDateText(event)}</span>
          <CategoryBadge category={event.category} size="sm" />
          {event.contentNotice && <span>Content notice</span>}
        </p>
      </div>
      {event.locations.length > 0 && (
        <Link
          to={mapLink}
          aria-label={`Show on map: ${event.title}`}
          className="shrink-0 text-sm text-focus underline underline-offset-2 sm:pt-0.5"
        >
          Show on map
        </Link>
      )}
    </li>
  );
}
