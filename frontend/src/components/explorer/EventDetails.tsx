import { ExternalLink, ImageOff, MapPin, MapPinOff } from 'lucide-react';
import type { HistoricalEvent } from '../../types/event';
import { calendarNote, formatEventDate } from '../../utils/eventDates';
import { CategoryBadge } from '../ui/CategoryBadge';
import { EmptyState, PlaceholderText } from '../ui/Notices';

export function EventDetails({ event }: { event: HistoricalEvent }) {
  const note = calendarNote(event.start);
  const where = [...new Set([...event.locationNames, ...event.modernCountries])];
  return (
    <article className="space-y-6">
      <header className="space-y-3">
        <CategoryBadge category={event.category} />
        <h2 className="text-2xl first-letter:uppercase">{event.title}</h2>
        <dl className="space-y-1.5 text-sm">
          <div className="flex gap-2">
            <dt className="sr-only">Date</dt>
            <dd className="text-ink">
              <span className="font-semibold">{formatEventDate(event.start, event.end)}</span>
              {note && <span className="text-ink-muted"> · {note}</span>}
              {event.dateDisputed && (
                <span className="mt-1 block text-ink-muted">
                  Sources give different dates for this event.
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
              {where.length > 0 ? where.join(' · ') : 'Location not recorded'}
              {event.locations.length === 0 && (
                <span className="block">No single mapped point for this event.</span>
              )}
            </dd>
          </div>
        </dl>
      </header>

      <figure className="space-y-1.5">
        <div className="flex aspect-[16/9] items-center justify-center bg-paper-sunken text-ink-muted">
          <ImageOff aria-hidden className="size-6" />
          <span className="sr-only">No image yet</span>
        </div>
        <figcaption className="text-xs text-ink-muted">
          No image yet. Images will show their creator, licence and source here.
        </figcaption>
      </figure>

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

      <section className="space-y-2">
        <h3 className="text-lg">Summary</h3>
        <PlaceholderText what="summary" />
      </section>
      <section className="space-y-2">
        <h3 className="text-lg">Why it matters</h3>
        <PlaceholderText what="significance" />
      </section>
      <section className="space-y-2">
        <h3 className="text-lg">Related events</h3>
        <EmptyState>Related events will be linked here.</EmptyState>
      </section>

      <section className="space-y-2 border-t border-rule pt-4">
        <h3 className="font-sans text-sm font-semibold">Sources</h3>
        <ul className="text-sm">
          <li>
            <a
              href={event.sourceUrl}
              target="_blank"
              rel="noopener"
              className="inline-flex items-center gap-1 text-focus underline decoration-focus/40 underline-offset-2 hover:decoration-focus"
            >
              Wikidata {event.wikidataId}
              <ExternalLink aria-hidden className="size-3.5" />
              <span className="sr-only">(opens in a new tab)</span>
            </a>
            <span className="text-ink-muted"> — CC0</span>
          </li>
        </ul>
      </section>
    </article>
  );
}
