import { useDocumentTitle } from '../components/layout/useDocumentTitle';
import { ChevronRight, List, Search, SlidersHorizontal } from 'lucide-react';
import { Link } from 'react-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { PlaybackControls } from '../components/explorer/PlaybackControls';
import { CountryDetails } from '../components/explorer/CountryDetails';
import { EventDetails } from '../components/explorer/EventDetails';
import { EventList } from '../components/explorer/EventList';
import { FilterPanel } from '../components/explorer/FilterPanel';
import { GlobalSearch } from '../components/explorer/GlobalSearch';
import { HistoricalLegend } from '../components/explorer/HistoricalLegend';
import { JourneyBar } from '../components/explorer/JourneyBar';
import { MobileSheet } from '../components/explorer/MobileSheet';
import { RelatedEvents } from '../components/explorer/RelatedEvents';
import { SidePanel } from '../components/explorer/SidePanel';
import { Timeline } from '../components/explorer/Timeline';
import { TopNav, Wordmark } from '../components/layout/TopNav';
import { LazyMapView } from '../components/map/LazyMapView';
import { MapSettingsMenu } from '../components/map/MapSettingsMenu';
import type { MapHandle } from '../components/map/MapView';
import { Button } from '../components/ui/Button';
import { CategoryBadge } from '../components/ui/CategoryBadge';
import { IconButton } from '../components/ui/IconButton';
import { DataNotice, EmptyState } from '../components/ui/Notices';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { useCountries, type Country } from '../features/countries/countryIndex';
import { fromDetail, fromSummary } from '../features/events/adapters';
import {
  NO_FILTERS,
  filterSearch,
  hasFilters,
  parseFilters,
  writeFilters,
  type EventFilters,
} from '../features/filters/filterUrlState';
import {
  parseJourney,
  stepFilters,
  stepParams,
  writeJourney,
} from '../features/collections/journey';
import { periodOf } from '../features/events/periods';
import { bordersYear } from '../features/map/historicalBorders';
import {
  useCollection,
  useCountryEvents,
  useEvent,
  useEventPoints,
  useEvents,
  useRelated,
} from '../services/queries';
import { selectMapSettings, useMapSettings } from '../store/mapSettings';
import { usePlayback } from '../store/playback';
import {
  BASE_INTERVAL_MS,
  activePoints,
  firstYear,
  isActive,
  nextYear,
  previousYear,
  stepWindow,
  type YearRange,
} from '../features/timeline/playback';
import type { HistoricalEvent } from '../types/event';
import { DEFAULT_VIEW, viewAround, type TimeView } from '../features/timeline/scale';
import type { ApiEventSummary } from '../types/api';
import type { CategoryId } from '../types/event';
import { eventDateText } from '../utils/eventDates';
import {
  parseMapUrlState,
  writeMapUrlState,
  type MapUrlState,
  type ProjectionMode,
} from '../utils/mapUrlState';
import { useUrlParams } from '../utils/useUrlParams';

const PROJECTIONS = [
  { value: 'flat', label: '2D Map' },
  { value: 'globe', label: '3D Globe' },
] as const satisfies readonly { value: ProjectionMode; label: string }[];

const SHEET_VIEWS = [
  { value: 'list', label: 'List' },
  { value: 'filters', label: 'Filters' },
] as const;

export function ExplorerPage() {
  useDocumentTitle('Explore');
  const [searchParams, setSearchParams] = useUrlParams();
  const urlState = useMemo(() => parseMapUrlState(searchParams), [searchParams]);
  const filters = useMemo(() => parseFilters(searchParams), [searchParams]);
  const [initialView] = useState(() => ({ center: urlState.center, zoom: urlState.zoom }));
  const [filtersOpen, setFiltersOpen] = useState(true);
  const [sheetExpanded, setSheetExpanded] = useState(false);
  const [sheetView, setSheetView] = useState<'list' | 'filters'>('list');
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const mapRef = useRef<MapHandle>(null);
  const settings = useMapSettings(useShallow(selectMapSettings));
  const countries = useCountries();

  // --- data (all filtered views follow the URL filters) ---------------------------------------
  const eventsQuery = useEvents(filters);
  const pointsQuery = useEventPoints(filters);
  const allEventsQuery = useEvents(NO_FILTERS); // category counts for the whole dataset
  const events = useMemo(() => eventsQuery.data?.items.map(fromSummary) ?? [], [eventsQuery.data]);
  const categoryCounts = useMemo(() => {
    const counts: Partial<Record<CategoryId, number>> = {};
    for (const e of allEventsQuery.data?.items ?? []) {
      counts[e.category] = (counts[e.category] ?? 0) + 1;
    }
    return counts;
  }, [allEventsQuery.data]);

  // --- URL updates ----------------------------------------------------------------------------
  const update = useCallback(
    (patch: Partial<MapUrlState>) => {
      setSearchParams((prev) => writeMapUrlState(prev, { ...parseMapUrlState(prev), ...patch }), {
        replace: true,
      });
    },
    [setSearchParams],
  );
  // Filter changes are history entries (Back undoes a filter); camera moves are not.
  const updateFilters = useCallback(
    (patch: Partial<EventFilters>) => {
      setSearchParams((prev) => writeFilters(prev, { ...parseFilters(prev), ...patch }));
    },
    [setSearchParams],
  );
  const resetFilters = useCallback(() => {
    setSearchParams((prev) => writeFilters(prev, NO_FILTERS));
  }, [setSearchParams]);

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

  // --- selection ------------------------------------------------------------------------------
  const selectCountry = useCallback(
    (id: string) => {
      update({ country: id, event: null });
      setSheetExpanded(true);
    },
    [update],
  );
  // Flying to a point is queued until after the next render: opening the side panel narrows the
  // map, and a flight started before that resize lands off-centre.
  const [pendingFocus, setPendingFocus] = useState<{ point: [number, number] } | null>(null);
  useEffect(() => {
    if (!pendingFocus) return;
    // The map is a lazy chunk: on a shared link (e.g. a journey step) it may not exist yet, so
    // wait for it (up to ~10 s of frames) rather than dropping the flight.
    let frame = 0;
    let tries = 0;
    const run = () => {
      const map = mapRef.current;
      if (map) map.focusEvent(pendingFocus.point);
      else if (tries++ < 600) frame = requestAnimationFrame(run);
    };
    frame = requestAnimationFrame(run);
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [pendingFocus]);

  /** Select an event; `point` (when known and the selection came from outside the map) flies there. */
  const selectEvent = useCallback(
    (id: string, point?: [number, number] | null) => {
      update({ event: id, country: null });
      setSheetExpanded(true);
      if (point) setPendingFocus({ point });
    },
    [update],
  );
  const selectEventFromList = useCallback(
    (id: string) => {
      const e = events.find((x) => x.id === id);
      const loc = e?.locations[0];
      selectEvent(id, loc ? [loc.lng, loc.lat] : null);
    },
    [events, selectEvent],
  );
  const [pendingFit, setPendingFit] = useState<{ bbox: Country['bbox'] } | null>(null);
  useEffect(() => {
    if (!pendingFit) return;
    const frame = requestAnimationFrame(() => {
      mapRef.current?.fitBounds(pendingFit.bbox);
    });
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [pendingFit]);
  const goToCountry = useCallback(
    (c: Country) => {
      update({ country: c.id, event: null });
      setPendingFit({ bbox: c.bbox }); // after the panel opens, for the same reason as above
      setMobileSearchOpen(false);
      setSheetExpanded(true);
    },
    [update],
  );
  const goToEvent = useCallback(
    (e: ApiEventSummary) => {
      selectEvent(e.id, e.location ? [e.location.lng, e.location.lat] : null);
      setMobileSearchOpen(false);
    },
    [selectEvent],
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

  // --- panels ---------------------------------------------------------------------------------
  const eventQuery = useEvent(urlState.event);
  const relatedQuery = useRelated(urlState.event);
  // Show the list summary at once; the full record replaces it when it arrives.
  const event = eventQuery.data
    ? fromDetail(eventQuery.data)
    : (events.find((e) => e.id === urlState.event) ?? null);
  const country = urlState.country;
  const countryInfo = (country && countries?.find((c) => c.id === country)) || null;
  const countryName = countryInfo?.name ?? null;
  const countryEventsQuery = useCountryEvents(country, { ...filters, country: null });
  const countryEvents = useMemo(
    () => countryEventsQuery.data?.items.map(fromSummary) ?? [],
    [countryEventsQuery.data],
  );
  // --- timeline + playback ---------------------------------------------------------------------
  const allEvents = allEventsQuery.data?.items;
  const bounds = useMemo(() => {
    const starts = (allEvents ?? []).map((e) => e.start.year);
    const earliest = starts.length ? Math.min(...starts) : -3000;
    return { min: Math.min(-3000, earliest - Math.max(50, Math.abs(earliest) * 0.02)), max: 2030 };
  }, [allEvents]);
  // The timeline's visible span (UI state): it opens on 3000 BCE – today, or on the chosen range.
  const [timelineView, setTimelineView] = useState<TimeView>(() =>
    filters.from !== null || filters.to !== null
      ? viewAround(filters.from ?? -80000, filters.to ?? 2030, { min: -80000, max: 2030 })
      : DEFAULT_VIEW,
  );
  const updateTimelineView = useCallback((update: (v: TimeView) => TimeView) => {
    setTimelineView(update);
  }, []);
  // --- guided journey (SPEC §13) ----------------------------------------------------------------
  const journey = useMemo(() => parseJourney(searchParams), [searchParams]);
  const journeyQuery = useCollection(journey?.slug ?? null);
  const journeyEvents = journeyQuery.data?.events;
  const journeyStep =
    journey && journeyEvents && journeyEvents.length > 0
      ? Math.min(journey.step, journeyEvents.length)
      : null;
  const journeyEvent = journeyStep !== null ? journeyEvents?.[journeyStep - 1] : undefined;
  // Each step is applied once: select its event, set its period, fly there. Changing filters or
  // the selection afterwards is free exploration and is left alone.
  const appliedStep = useRef<string | null>(null);
  useEffect(() => {
    if (!journey || !journeyEvent || journeyStep === null) return;
    const key = `${journey.slug}:${journeyStep}`;
    if (appliedStep.current === key) return;
    // After render, like pendingFocus: the side panel may be about to open and narrow the map.
    const frame = requestAnimationFrame(() => {
      appliedStep.current = key;
      setSearchParams(
        (prev) =>
          stepParams(
            prev,
            { slug: journey.slug, step: journeyStep },
            { id: journeyEvent.id, startYear: journeyEvent.start.year },
          ),
        { replace: true }, // the step change itself is the history entry
      );
      const range = stepFilters(journeyEvent.start.year);
      setTimelineView(
        viewAround(range.from ?? -80000, range.to ?? 2030, { min: -80000, max: 2030 }),
      );
      const loc = journeyEvent.location;
      if (loc) setPendingFocus({ point: [loc.lng, loc.lat] });
    });
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [journey, journeyEvent, journeyStep, setSearchParams]);
  const goToStep = useCallback(
    (step: number) => {
      if (!journey) return;
      setSearchParams((prev) => writeJourney(prev, { slug: journey.slug, step }));
    },
    [journey, setSearchParams],
  );
  const exitJourney = useCallback(() => {
    appliedStep.current = null;
    setSearchParams((prev) => writeJourney(prev, null));
  }, [setSearchParams]);
  const journeyBar = journey ? (
    journeyQuery.isError ? (
      <div
        role="alert"
        className="flex max-w-md items-center justify-between gap-3 rounded-md border border-rule bg-paper-raised px-4 py-3 text-sm shadow-panel"
      >
        <span>This journey isn’t available.</span>
        <Button variant="quiet" onClick={exitJourney}>
          Close
        </Button>
      </div>
    ) : journeyQuery.data && journeyStep !== null ? (
      <JourneyBar
        slug={journey.slug}
        title={journeyQuery.data.title}
        step={journeyStep}
        events={journeyQuery.data.events}
        period={journeyEvent ? (periodOf(journeyEvent.start.year)?.label ?? null) : null}
        onStep={goToStep}
        onExit={exitJourney}
      />
    ) : null
  ) : null;

  // Playback runs over the chosen time range; without one it plays what the timeline shows.
  const derivedRange = useMemo<YearRange | null>(() => {
    if (events.length === 0) return null;
    const from = filters.from ?? Math.round(timelineView.start);
    const to = filters.to ?? Math.min(2030, Math.round(timelineView.end));
    return { from, to: Math.max(from, to) };
  }, [events.length, filters.from, filters.to, timelineView]);
  const playback = usePlayback();
  const { year: playYear, playing, mode, speed } = playback;
  // Fixed while playing or paused, so zooming the timeline doesn't change the steps.
  const playRange = playback.range ?? derivedRange;
  const playWindow = playYear !== null && playRange ? stepWindow(playYear, playRange) : null;

  // Historical borders follow the selected event, else playback, else the range start.
  const bordersAt = urlState.historical
    ? bordersYear({ eventStart: event?.start.year ?? null, playYear, rangeFrom: filters.from })
    : null;
  const historicalLegend = urlState.historical ? <HistoricalLegend at={bordersAt} /> : null;

  // Any change to the range or other filters ends playback (its steps no longer apply).
  const rangeKey = `${filters.from}:${filters.to}:${searchParams.get('cat')}:${searchParams.get('cont')}:${searchParams.get('in')}:${searchParams.get('q')}`;
  const { stop: stopPlayback } = playback;
  useEffect(() => {
    stopPlayback();
  }, [rangeKey, stopPlayback]);

  // Driver: one step per interval while playing; stops at the end of the range.
  useEffect(() => {
    if (!playing || playYear === null || !playRange) return;
    const timer = window.setTimeout(() => {
      const next = nextYear(playYear, playRange);
      if (next === null) usePlayback.getState().setPlaying(false);
      else usePlayback.getState().setYear(next);
    }, BASE_INTERVAL_MS / speed);
    return () => {
      window.clearTimeout(timer);
    };
  }, [playing, playYear, playRange, speed]);

  const activeAt = useCallback(
    (e: HistoricalEvent) =>
      playWindow === null || isActive(e.start.year, e.end?.year ?? null, mode, playWindow),
    [playWindow, mode],
  );
  const mapPoints = useMemo(
    () =>
      pointsQuery.data && playWindow
        ? activePoints(pointsQuery.data, mode, playWindow)
        : (pointsQuery.data ?? null),
    [pointsQuery.data, playWindow, mode],
  );
  const shownEvents = useMemo(
    () => (playWindow ? events.filter(activeAt) : events),
    [events, playWindow, activeAt],
  );

  const controls = (variant: 'full' | 'compact' | 'settings') => (
    <PlaybackControls
      variant={variant}
      window={playWindow}
      range={playRange}
      playing={playing}
      mode={mode}
      speed={speed}
      activeCount={playWindow ? shownEvents.length : null}
      onPlayPause={() => {
        if (!playRange) return;
        if (playYear === null || (!playing && nextYear(playYear, playRange) === null)) {
          playback.start(firstYear(playRange), playRange);
        } else {
          playback.setPlaying(!playing);
        }
      }}
      onRestart={() => {
        if (playRange) playback.start(firstYear(playRange), playRange);
      }}
      onStepBack={() => {
        if (!playRange) return;
        playback.setPlaying(false);
        playback.setYear(
          playYear === null ? firstYear(playRange) : previousYear(playYear, playRange),
        );
      }}
      onStepForward={() => {
        if (!playRange) return;
        if (playYear === null) {
          playback.start(firstYear(playRange), playRange);
          playback.setPlaying(false);
          return;
        }
        playback.setPlaying(false);
        playback.setYear(nextYear(playYear, playRange) ?? playYear);
      }}
      onStop={playback.stop}
      onMode={playback.setMode}
      onSpeed={playback.setSpeed}
    />
  );

  const timeline = (compact: boolean) => (
    <Timeline
      compact={compact}
      events={events}
      selectedEvent={event?.id ?? null}
      onSelectEvent={selectEventFromList}
      range={{ from: filters.from, to: filters.to }}
      onRangeChange={(r) => {
        updateFilters(r);
      }}
      bounds={bounds}
      view={timelineView}
      onViewChange={updateTimelineView}
      playhead={playWindow}
      isActive={playWindow ? activeAt : undefined}
      controls={controls(compact ? 'compact' : 'full')}
    />
  );

  const nameOf = useCallback(
    (id: string) => countries?.find((c) => c.id === id)?.name ?? id,
    [countries],
  );

  const details = event ? (
    <EventDetails
      event={event}
      loading={eventQuery.isPending}
      onShowOnMap={() => {
        const loc = event.locations[0];
        if (loc) setPendingFocus({ point: [loc.lng, loc.lat] });
      }}
      related={
        <RelatedEvents
          related={relatedQuery.data}
          loading={relatedQuery.isPending}
          onSelectEvent={(id) => {
            const r = relatedQuery.data?.find((x) => x.event.id === id)?.event;
            selectEvent(id, r?.location ? [r.location.lng, r.location.lat] : null);
          }}
        />
      }
    />
  ) : urlState.event ? (
    <EmptyState>
      {eventQuery.isError ? 'This event is not available.' : 'Loading the event…'}
    </EmptyState>
  ) : country ? (
    <CountryDetails
      code={country}
      country={countryInfo}
      events={countryEvents}
      loading={countryEventsQuery.isPending}
      filtered={hasFilters({ ...filters, country: null })}
      onSelectEvent={selectEventFromList}
      onZoomTo={(c) => mapRef.current?.fitBounds(c.bbox)}
      onFilter={
        filters.country === country
          ? null
          : (c) => {
              updateFilters({ country: c.id });
            }
      }
    />
  ) : null;

  const total = eventsQuery.data?.total ?? null;
  const loadingResults = eventsQuery.isFetching && eventsQuery.isPlaceholderData;
  const noMatches = total === 0 && hasFilters(filters);

  const filterPanel = (onCollapse?: () => void) => (
    <FilterPanel
      filters={filters}
      onChange={updateFilters}
      onReset={resetFilters}
      total={total}
      loading={loadingResults}
      categoryCounts={categoryCounts}
      countryName={nameOf}
      onCollapse={onCollapse}
    />
  );

  const search = (autoFocus?: boolean) => (
    <GlobalSearch onSelectCountry={goToCountry} onSelectEvent={goToEvent} autoFocus={autoFocus} />
  );

  return (
    <div className="hg-explorer flex h-dvh flex-col overflow-hidden bg-paper">
      <h1 className="sr-only">Explore — TimeByGlobe</h1>
      <div className="hidden lg:block">
        <TopNav search={<div className="w-80 xl:w-96">{search()}</div>} />
      </div>

      <div className="relative flex min-h-0 flex-1">
        {/* Desktop: collapsible left panel */}
        {filtersOpen ? (
          <aside
            aria-label="Filters"
            className="hidden w-80 shrink-0 border-r border-rule bg-paper-raised lg:block"
          >
            <div className="flex h-full flex-col">
              <div className="min-h-0 flex-1">
                {filterPanel(() => {
                  setFiltersOpen(false);
                })}
              </div>
              <Link
                to={`/events${filterSearch(filters)}`}
                className="flex items-center gap-2 border-t border-rule px-5 py-3 text-sm font-semibold text-focus underline underline-offset-2"
              >
                <List aria-hidden className="size-4" />
                {hasFilters(filters) ? 'View these events as a list' : 'View events as a list'}
              </Link>
            </div>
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
              label={hasFilters(filters) ? 'Filters (active)' : 'Filters'}
              onClick={() => {
                setFiltersOpen(true);
              }}
            >
              <SlidersHorizontal aria-hidden className="size-4" />
            </IconButton>
          </div>
        )}

        <main className="relative min-w-0 flex-1">
          <LazyMapView
            ref={mapRef}
            settings={settings}
            extraControls={
              <MapSettingsMenu
                historical={{
                  on: urlState.historical,
                  onChange: (historical) => {
                    update({ historical });
                  },
                }}
              />
            }
            historical={urlState.historical ? { year: bordersAt?.year ?? null } : null}
            initialCenter={initialView.center}
            initialZoom={initialView.zoom}
            projection={urlState.projection}
            selectedCountry={country}
            selectedEvent={event?.id ?? null}
            eventPoints={mapPoints}
            onViewChange={handleViewChange}
            onSelectCountry={selectCountry}
            onSelectEvent={(id) => {
              selectEvent(id);
            }}
            controlsClassName="right-3 top-16 lg:top-4 lg:right-4"
          />

          {/* Mobile top bar (over the map) */}
          <div className="absolute inset-x-0 top-0 z-20 flex h-14 items-center gap-2 border-b border-rule bg-paper/95 px-3 lg:hidden">
            <Wordmark compact />
            <DataNotice short className="ml-auto" />
            <IconButton
              label={mobileSearchOpen ? 'Close search' : 'Search countries and events'}
              aria-expanded={mobileSearchOpen}
              onClick={() => {
                setMobileSearchOpen((o) => !o);
              }}
            >
              <Search aria-hidden className="size-5" />
            </IconButton>
          </div>
          {mobileSearchOpen && (
            <div className="absolute inset-x-0 top-14 z-30 border-b border-rule bg-paper-raised p-3 shadow-panel lg:hidden">
              {search(true)}
            </div>
          )}

          <div className="absolute top-[4.25rem] left-3 z-10 lg:top-4 lg:left-1/2 lg:-translate-x-1/2">
            <SegmentedControl
              label="Map projection"
              options={PROJECTIONS}
              value={urlState.projection}
              onChange={(projection) => {
                update({ projection });
              }}
            />
          </div>

          {(eventsQuery.isError || pointsQuery.isError) && (
            <div
              role="alert"
              className="absolute inset-x-3 top-32 z-20 mx-auto flex max-w-md items-center justify-between gap-3 rounded-md border border-danger/40 bg-paper-raised px-4 py-3 text-sm shadow-panel lg:top-16"
            >
              <span>Event data couldn’t be loaded. The map still works.</span>
              <button
                type="button"
                onClick={() => {
                  void eventsQuery.refetch();
                  void pointsQuery.refetch();
                }}
                className="h-9 shrink-0 font-semibold text-focus underline underline-offset-2"
              >
                Try again
              </button>
            </div>
          )}

          {/* Journey and borders legend stack: under the projection toggle on mobile (journey
              first), bottom-left on desktop (journey at the bottom). */}
          {(journeyBar || historicalLegend) && (
            <div className="absolute top-[7.25rem] right-16 left-3 z-20 flex flex-col items-start gap-2 lg:top-auto lg:right-auto lg:bottom-4 lg:left-4 lg:flex-col-reverse">
              {journeyBar}
              {historicalLegend}
            </div>
          )}

          {noMatches && (
            <div
              role="status"
              className="absolute inset-x-3 top-32 z-10 mx-auto flex max-w-md items-center justify-between gap-3 rounded-md border border-rule bg-paper-raised px-4 py-3 text-sm shadow-panel lg:top-16"
            >
              <span>No events match these filters.</span>
              <Button variant="quiet" onClick={resetFilters}>
                Reset filters
              </Button>
            </div>
          )}

          {/* Mobile: bottom sheet with peek, compact timeline, details / list / filters */}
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
                    <span className="font-semibold text-ink">{total ?? '…'}</span>{' '}
                    {hasFilters(filters) ? 'matching events' : 'events'} · browse or filter
                  </span>
                )
              }
              footer={timeline(true)}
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
                <div className="space-y-3">
                  <section aria-label="Playback settings">{controls('settings')}</section>
                  <SegmentedControl
                    label="Show"
                    options={SHEET_VIEWS}
                    value={sheetView}
                    onChange={setSheetView}
                    className="shadow-none"
                  />
                  {sheetView === 'filters' ? (
                    <div className="-mx-4">{filterPanel()}</div>
                  ) : shownEvents.length > 0 ? (
                    <EventList events={shownEvents} onSelectEvent={selectEventFromList} />
                  ) : (
                    <EmptyState>
                      {noMatches ? 'No events match these filters.' : 'Loading events…'}
                    </EmptyState>
                  )}
                </div>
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

      <div className="hidden lg:block">{timeline(false)}</div>
    </div>
  );
}
