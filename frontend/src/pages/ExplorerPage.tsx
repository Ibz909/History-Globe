import { ChevronRight, Search } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { CountryDetails } from '../components/explorer/CountryDetails';
import { EventDetails } from '../components/explorer/EventDetails';
import { EventList } from '../components/explorer/EventList';
import { FilterPanel } from '../components/explorer/FilterPanel';
import { MobileSheet } from '../components/explorer/MobileSheet';
import { SidePanel } from '../components/explorer/SidePanel';
import { Timeline } from '../components/explorer/Timeline';
import { TopNav, Wordmark } from '../components/layout/TopNav';
import { MapView, type SelectedCountry } from '../components/map/MapView';
import { CategoryBadge } from '../components/ui/CategoryBadge';
import { IconButton } from '../components/ui/IconButton';
import { SampleDataNotice } from '../components/ui/Notices';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { findFixtureEvent, fixtureEvents } from '../fixtures';
import {
  parseMapUrlState,
  writeMapUrlState,
  type MapUrlState,
  type ProjectionMode,
} from '../utils/mapUrlState';
import { eventDateText } from '../utils/eventDates';

const PROJECTIONS = [
  { value: 'flat', label: '2D Map' },
  { value: 'globe', label: '3D Globe' },
] as const satisfies readonly { value: ProjectionMode; label: string }[];

export function ExplorerPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const urlState = useMemo(() => parseMapUrlState(searchParams), [searchParams]);
  const [initialView] = useState(() => ({ center: urlState.center, zoom: urlState.zoom }));
  const [countryInfo, setCountryInfo] = useState<SelectedCountry | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(true);
  const [sheetExpanded, setSheetExpanded] = useState(false);

  const update = useCallback(
    (patch: Partial<MapUrlState>) => {
      setSearchParams((prev) => writeMapUrlState(prev, { ...parseMapUrlState(prev), ...patch }), {
        replace: true,
      });
    },
    [setSearchParams],
  );

  // Camera changes are frequent: debounce URL writes and use replace (no history spam).
  const viewTimer = useRef<number | undefined>(undefined);
  const handleViewChange = useCallback(
    (center: [number, number], zoom: number) => {
      window.clearTimeout(viewTimer.current);
      viewTimer.current = window.setTimeout(() => {
        update({ center, zoom });
      }, 250);
    },
    [update],
  );
  useEffect(
    () => () => {
      window.clearTimeout(viewTimer.current);
    },
    [],
  );

  const selectCountry = useCallback(
    (id: string) => {
      update({ country: id, event: null });
      setSheetExpanded(true);
    },
    [update],
  );
  const selectEvent = useCallback(
    (id: string) => {
      update({ event: id, country: null });
      setSheetExpanded(true);
    },
    [update],
  );
  const clearSelection = useCallback(() => {
    update({ country: null, event: null });
  }, [update]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') clearSelection();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, [clearSelection]);

  const event = findFixtureEvent(urlState.event);
  const country = urlState.country;
  const countryName = countryInfo?.id === country ? countryInfo.name : null;

  const details = event ? (
    <EventDetails event={event} />
  ) : country ? (
    <CountryDetails
      code={country}
      name={countryName}
      events={fixtureEvents}
      onSelectEvent={selectEvent}
    />
  ) : null;

  const projectionToggle = (
    <SegmentedControl
      label="Map projection"
      options={PROJECTIONS}
      value={urlState.projection}
      onChange={(projection) => {
        update({ projection });
      }}
    />
  );

  return (
    <div className="hg-explorer flex h-dvh flex-col overflow-hidden bg-paper">
      <h1 className="sr-only">Explore — History Globe</h1>
      <div className="hidden lg:block">
        <TopNav />
      </div>

      <div className="relative flex min-h-0 flex-1">
        {/* Desktop: collapsible left panel */}
        {filtersOpen ? (
          <aside
            aria-label="Search and filters"
            className="hidden w-80 shrink-0 border-r border-rule bg-paper-raised lg:block"
          >
            <FilterPanel
              events={fixtureEvents}
              onCollapse={() => {
                setFiltersOpen(false);
              }}
            />
          </aside>
        ) : (
          <div className="hidden w-14 shrink-0 flex-col items-center gap-2 border-r border-rule bg-paper-raised pt-3 lg:flex">
            <IconButton
              label="Show filters"
              onClick={() => {
                setFiltersOpen(true);
              }}
            >
              <ChevronRight aria-hidden className="size-4" />
            </IconButton>
            <IconButton
              label="Search"
              onClick={() => {
                setFiltersOpen(true);
              }}
            >
              <Search aria-hidden className="size-4" />
            </IconButton>
          </div>
        )}

        <main className="relative min-w-0 flex-1">
          <MapView
            initialCenter={initialView.center}
            initialZoom={initialView.zoom}
            projection={urlState.projection}
            selectedCountry={country}
            selectedEvent={event?.id ?? null}
            events={fixtureEvents}
            onViewChange={handleViewChange}
            onSelectCountry={selectCountry}
            onSelectEvent={selectEvent}
            onSelectedCountryResolved={setCountryInfo}
            controlsClassName="right-3 top-16 lg:top-4 lg:right-4"
          />

          {/* Mobile top bar (over the map) */}
          <div className="absolute inset-x-0 top-0 z-20 flex h-14 items-center gap-2 border-b border-rule bg-paper/95 px-3 lg:hidden">
            <Wordmark compact />
            <SampleDataNotice short className="ml-auto" />
            <IconButton label="Search (not active yet)" disabled>
              <Search aria-hidden className="size-5" />
            </IconButton>
          </div>

          <div className="absolute top-[4.25rem] left-3 z-10 lg:top-4 lg:left-1/2 lg:-translate-x-1/2">
            {projectionToggle}
          </div>

          {/* Mobile: bottom sheet with peek, compact timeline and details */}
          <div className="lg:hidden">
            <MobileSheet
              expanded={sheetExpanded}
              onExpandedChange={setSheetExpanded}
              peek={
                event ? (
                  <span className="flex items-center gap-2">
                    <CategoryBadge category={event.category} size="sm" showLabel={false} />
                    <span className="min-w-0">
                      <span className="block truncate font-serif text-base font-semibold first-letter:uppercase">
                        {event.title}
                      </span>
                      <span className="block text-xs text-ink-muted">{eventDateText(event)}</span>
                    </span>
                  </span>
                ) : country ? (
                  <span className="block truncate font-serif text-base font-semibold">
                    {countryName ?? country}
                  </span>
                ) : (
                  <span className="text-sm text-ink-muted">
                    <span className="font-semibold text-ink">{fixtureEvents.length}</span> sample
                    events · browse by date
                  </span>
                )
              }
              footer={
                <Timeline
                  compact
                  events={fixtureEvents}
                  selectedEvent={event?.id ?? null}
                  onSelectEvent={selectEvent}
                />
              }
            >
              {details ? (
                <div className="space-y-4">
                  <button
                    type="button"
                    onClick={clearSelection}
                    className="h-11 text-sm font-semibold text-focus underline underline-offset-2"
                  >
                    Back to all events
                  </button>
                  {details}
                </div>
              ) : (
                <EventList events={fixtureEvents} onSelectEvent={selectEvent} />
              )}
            </MobileSheet>
          </div>
        </main>

        {/* Desktop: one contextual panel at a time */}
        {details && (
          <div className="hidden lg:flex">
            <SidePanel label={event ? 'Event details' : 'Country details'} onClose={clearSelection}>
              {details}
            </SidePanel>
          </div>
        )}
      </div>

      <div className="hidden lg:block">
        <Timeline
          events={fixtureEvents}
          selectedEvent={event?.id ?? null}
          onSelectEvent={selectEvent}
        />
      </div>
    </div>
  );
}
