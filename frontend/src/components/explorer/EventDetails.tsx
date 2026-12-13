import type { ReactNode } from 'react';
import { ArrowRight, Crosshair, MapPin, MapPinOff } from 'lucide-react';
import { Link } from 'react-router';
import { Button } from '../ui/Button';
import { EventSources } from './EventSources';
import { DateCorrectionNote, EventText, VerifiedBadge } from './EventText';
import { ImageFigure } from './ImageFigure';
import type { HistoricalEvent } from '../../types/event';
import { calendarNote, formatEventDate, formatHistoricalDate } from '../../utils/eventDates';
import { CategoryBadge } from '../ui/CategoryBadge';

interface EventDetailsProps {
  event: HistoricalEvent;
  loading?: boolean;
  /** Related events section (rendered by the page, which owns the data). */
  related?: ReactNode;
  /** Shown when the event has a point: centres the map on it. */
  onShowOnMap?: () => void;
}

export function EventDetails({ event, loading = false, related, onShowOnMap }: EventDetailsProps) {
  const note = calendarNote(event.start);
  const where = [...new Set([...event.locationNames, ...event.modernCountries])];
  return (
    <article className="space-y-6">
      {event.contentNotice && (
        <p className="border-l-2 border-danger pl-3 text-sm text-ink">
          <span className="font-semibold">Content notice.</span> This entry concerns violence and
          loss of life.
        </p>
      )}
      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <CategoryBadge category={event.category} />
          {event.status === 'verified' && <VerifiedBadge />}
        </div>
        <h2 className="text-2xl first-letter:uppercase">{event.title}</h2>
        <dl className="space-y-1.5 text-sm">
          <div className="flex gap-2">
            <dt className="sr-only">Date</dt>
            <dd className="text-ink">
              <span className="font-semibold">{formatEventDate(event.start, event.end)}</span>
              {note && <span className="text-ink-muted"> · {note}</span>}
              {event.dateCorrection && (
                <span className="mt-1 block text-ink-muted">
                  <DateCorrectionNote
                    correction={event.dateCorrection}
                    citations={event.citations}
                  />
                </span>
              )}
              {event.dateDisputed && (
                <span className="mt-1 block text-ink-muted">
                  Sources give different dates for this event
                  {event.dateVariants && event.dateVariants.length > 1
                    ? `: ${event.dateVariants.map((d) => formatHistoricalDate(d)).join(' · ')}`
                    : '.'}
                </span>
              )}
            </dd>
          </div>
          <div className="flex items-start gap-2 text-ink-muted">
            <dt className="sr-only">Location</dt>
            {event.locations.length > 0 ? (
              <MapPin aria-hidden className="mt-0.5 size-4 shrink-0" />
            ) : (
              <MapPinOff aria-hidden className="mt-0.5 size-4 shrink-0" />
            )}
            <dd>
              {where.length > 0
                ? where.join(' · ')
                : loading
                  ? 'Loading…'
                  : 'Location not recorded'}
              {event.locations.length === 0 && (
                <span className="block">No single mapped point for this event.</span>
              )}
            </dd>
          </div>
          {event.participants && event.participants.length > 0 && (
            <div className="text-ink-muted">
              <dt className="inline">Involved: </dt>
              <dd className="inline">{event.participants.join(' · ')}</dd>
            </div>
          )}
          {event.historicalContext && event.historicalContext.length > 0 && (
            <div className="text-ink-muted">
              <dt className="inline">At the time: </dt>
              <dd className="inline">{event.historicalContext.join(' · ')}</dd>
            </div>
          )}
        </dl>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {onShowOnMap && event.locations.length > 0 && (
            <Button icon={<Crosshair aria-hidden className="size-4" />} onClick={onShowOnMap}>
              Show on map
            </Button>
          )}
          <Link
            to={`/events/${event.id}`}
            className="inline-flex h-9 items-center gap-1 text-sm font-semibold text-focus underline underline-offset-2"
          >
            Full page
            <ArrowRight aria-hidden className="size-4" />
          </Link>
        </div>
      </header>

      <ImageFigure image={loading ? undefined : event.image} />

      {event.wikidataDescription && (
        <section className="space-y-1">
          <h3 className="font-sans text-xs font-semibold tracking-[var(--tracking-caps)] text-ink-muted uppercase">
            Wikidata description
          </h3>
          <p className="font-serif text-lg leading-relaxed text-ink first-letter:uppercase">
            {event.wikidataDescription}
          </p>
        </section>
      )}

      <EventText event={event} />
      {related && (
        <section className="space-y-2">
          <h3 className="text-lg">Related events</h3>
          {related}
        </section>
      )}

      <EventSources event={event} />
    </article>
  );
}
