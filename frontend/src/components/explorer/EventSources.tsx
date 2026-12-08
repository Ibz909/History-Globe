import { ExternalLink } from 'lucide-react';
import type { HistoricalEvent } from '../../types/event';

const link =
  'inline-flex items-center gap-1 text-focus underline decoration-focus/40 underline-offset-2 hover:decoration-focus';

/** Where the event's facts come from (Wikidata, CC0) and further reading. */
export function EventSources({
  event,
  heading: Heading = 'h3',
}: {
  event: HistoricalEvent;
  heading?: 'h2' | 'h3';
}) {
  return (
    <section className="space-y-2 border-t border-rule pt-4">
      <Heading className="font-sans text-sm font-semibold">Sources</Heading>
      <ul className="text-sm">
        <li>
          <a href={event.sourceUrl} target="_blank" rel="noopener" className={link}>
            Wikidata {event.wikidataId}
            <ExternalLink aria-hidden className="size-3.5" />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
          <span className="text-ink-muted"> — CC0</span>
        </li>
        {event.wikipediaUrl && (
          <li>
            <a href={event.wikipediaUrl} target="_blank" rel="noopener" className={link}>
              Wikipedia article
              <ExternalLink aria-hidden className="size-3.5" />
              <span className="sr-only">(opens in a new tab)</span>
            </a>
            <span className="text-ink-muted"> — reference only</span>
          </li>
        )}
      </ul>
    </section>
  );
}
