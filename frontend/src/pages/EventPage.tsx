import { ArrowRight, MapPin, MapPinOff } from 'lucide-react';
import { useMemo } from 'react';
import { Link, useParams } from 'react-router';
import { EventSources } from '../components/explorer/EventSources';
import { DateCorrectionNote, EventText, VerifiedBadge } from '../components/explorer/EventText';
import { ImageFigure } from '../components/explorer/ImageFigure';
import { PageShell } from '../components/layout/PageShell';
import { useDocumentTitle } from '../components/layout/useDocumentTitle';
import { EventTimelineList, type TimelineItem } from '../components/pages/EventTimelineList';
import { MapPreview } from '../components/pages/MapPreview';
import { CategoryBadge } from '../components/ui/CategoryBadge';
import { DataNotice, EmptyState } from '../components/ui/Notices';
import { fromDetail } from '../features/events/adapters';
import { useEvent, useRelated } from '../services/queries';
import type { ApiRelated } from '../types/api';
import { calendarNote, formatEventDate, formatHistoricalDate } from '../utils/eventDates';

const QID = /^Q[1-9][0-9]*$/;

const RELATION: Record<ApiRelated['relation'], string> = {
  part_of: 'Part of',
  has_part: 'Includes',
  follows: 'Came after',
  followed_by: 'Followed by',
};

const linkClass = 'text-focus underline decoration-focus/40 underline-offset-2';

/** A shareable page for one event (SPEC §3): overview, image, places, related events, sources. */
export function EventPage() {
  const { id = '' } = useParams();
  const valid = QID.test(id);
  const query = useEvent(valid ? id : null);
  const related = useRelated(valid && query.isSuccess ? id : null);
  const event = query.data ? fromDetail(query.data) : null;
  useDocumentTitle(event?.title ?? (query.isError || !valid ? 'Event not found' : null));

  const timeline = useMemo<TimelineItem[]>(() => {
    if (!event) return [];
    const others = (related.data ?? []).map(({ relation, event: e }) => ({
      ...e,
      note: RELATION[relation],
    }));
    return [event, ...others].sort((a, b) => a.start.year - b.start.year);
  }, [event, related.data]);

  if (!valid || query.isError) {
    return (
      <PageShell>
        <h1 className="text-3xl">Event not found</h1>
        <p className="mt-4 text-ink-muted">
          There is no event <code>{id}</code> in this atlas.{' '}
          <Link to="/explore" className={linkClass}>
            Explore the map
          </Link>{' '}
          or{' '}
          <Link to="/collections" className={linkClass}>
            browse the collections
          </Link>
          .
        </p>
      </PageShell>
    );
  }
  if (!event || !query.data) {
    return (
      <PageShell>
        <p role="status" className="text-ink-muted">
          Loading the event…
        </p>
      </PageShell>
    );
  }

  const detail = query.data;
  const note = calendarNote(event.start);
  const points = event.locations.map((l) => ({ ...event, ...l }));
  return (
    <PageShell wide>
      <article className="grid gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="min-w-0 space-y-8">
          <header className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <CategoryBadge category={event.category} />
              {event.status === 'verified' ? <VerifiedBadge /> : <DataNotice short />}
            </div>
            <h1 className="text-4xl first-letter:uppercase lg:text-5xl">{event.title}</h1>
            {detail.alt_names.length > 0 && (
              <p className="text-sm text-ink-muted">
                Also known as: {detail.alt_names.join(' · ')}
              </p>
            )}
            {event.contentNotice && (
              <p className="border-l-2 border-danger pl-3 text-sm">
                <span className="font-semibold">Content notice.</span> This entry concerns violence
                and loss of life.
              </p>
            )}
            <dl className="space-y-2">
              <div>
                <dt className="sr-only">Date</dt>
                <dd className="font-serif text-xl font-semibold">
                  {formatEventDate(event.start, event.end)}
                  {note && (
                    <span className="font-sans text-sm font-normal text-ink-muted"> · {note}</span>
                  )}
                </dd>
                {event.dateCorrection && (
                  <dd className="text-sm text-ink-muted">
                    <DateCorrectionNote
                      correction={event.dateCorrection}
                      citations={event.citations}
                    />
                  </dd>
                )}
                {event.dateDisputed && (
                  <dd className="text-sm text-ink-muted">
                    Sources give different dates for this event
                    {event.dateVariants && event.dateVariants.length > 1
                      ? `: ${event.dateVariants.map((d) => formatHistoricalDate(d)).join(' · ')}`
                      : '.'}
                  </dd>
                )}
              </div>
              <div className="flex items-start gap-2 text-ink-muted">
                <dt className="sr-only">Place</dt>
                {event.locations.length > 0 ? (
                  <MapPin aria-hidden className="mt-1 size-4 shrink-0" />
                ) : (
                  <MapPinOff aria-hidden className="mt-1 size-4 shrink-0" />
                )}
                <dd>
                  {event.locationNames.length > 0
                    ? event.locationNames.join(' · ')
                    : event.locations.length > 0
                      ? 'Place name not recorded'
                      : 'Location not recorded: no single mapped point for this event.'}
                  {detail.countries.length > 0 && (
                    <span className="block">
                      Today in{' '}
                      {detail.countries.map((c, i) => (
                        <span key={c.id}>
                          {i > 0 && ', '}
                          <Link to={`/countries/${c.id}`} className={linkClass}>
                            {c.name}
                          </Link>
                        </span>
                      ))}{' '}
                      (modern borders)
                    </span>
                  )}
                </dd>
              </div>
            </dl>
            <Link
              to={`/explore?event=${event.id}`}
              className="inline-flex h-11 items-center gap-2 rounded-md bg-ink px-5 font-semibold text-paper hover:bg-ink/85"
            >
              Open in the explorer
              <ArrowRight aria-hidden className="size-4" />
            </Link>
          </header>

          {event.wikidataDescription && (
            <section className="space-y-1">
              <h2 className="font-sans text-xs font-semibold tracking-[var(--tracking-caps)] text-ink-muted uppercase">
                Wikidata description
              </h2>
              <p className="font-serif text-xl leading-relaxed first-letter:uppercase">
                {event.wikidataDescription}
              </p>
            </section>
          )}
          <EventText event={event} heading="h2" />

          {(detail.participants.length > 0 || detail.historical_context.length > 0) && (
            <section className="space-y-2">
              <h2 className="text-2xl">People and states involved</h2>
              <dl className="space-y-1 text-ink-muted">
                {detail.participants.length > 0 && (
                  <div>
                    <dt className="inline font-semibold text-ink">Involved: </dt>
                    <dd className="inline">
                      {detail.participants.map((p) => p.label).join(' · ')}
                    </dd>
                  </div>
                )}
                {detail.historical_context.length > 0 && (
                  <div>
                    <dt className="inline font-semibold text-ink">At the time: </dt>
                    <dd className="inline">
                      {detail.historical_context.map((h) => h.label).join(' · ')}
                    </dd>
                  </div>
                )}
              </dl>
              <p className="text-xs text-ink-muted">As recorded on Wikidata.</p>
            </section>
          )}

          <section className="space-y-3">
            <h2 className="text-2xl">Related events</h2>
            {related.isPending ? (
              <p className="text-sm text-ink-muted">Loading related events…</p>
            ) : timeline.length > 1 ? (
              <EventTimelineList items={timeline} current={event.id} />
            ) : (
              <EmptyState>No related events in the current dataset yet.</EmptyState>
            )}
          </section>

          <EventSources event={event} heading="h2" />
        </div>

        <aside className="space-y-6" aria-label="Image and map">
          <ImageFigure image={event.image} />
          {points.length > 0 && (
            <figure className="space-y-1.5">
              <MapPreview points={points} selected={event.id} />
              <figcaption className="text-xs text-ink-muted">
                Mapped point{points.length > 1 ? 's' : ''} from Wikidata, on modern borders.
              </figcaption>
            </figure>
          )}
        </aside>
      </article>
    </PageShell>
  );
}
