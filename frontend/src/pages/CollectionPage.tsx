import { Compass } from 'lucide-react';
import { useMemo } from 'react';
import { Link, useParams } from 'react-router';
import { ImageFigure } from '../components/explorer/ImageFigure';
import { PageShell } from '../components/layout/PageShell';
import { useDocumentTitle } from '../components/layout/useDocumentTitle';
import { EventTimelineList } from '../components/pages/EventTimelineList';
import { MapPreview } from '../components/pages/MapPreview';
import { Eyebrow } from '../components/ui/Eyebrow';
import { DataNotice, EmptyState, PlaceholderText } from '../components/ui/Notices';
import { fromApiImage, fromSummary } from '../features/events/adapters';
import { useCollection } from '../services/queries';
import { formatYear } from '../utils/years';

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const WORDS_PER_MINUTE = 200;
const linkClass = 'text-focus underline decoration-focus/40 underline-offset-2';

/** One collection (SPEC §13): intro, ordered events, places, image, timeline, journey link. */
export function CollectionPage() {
  const { slug = '' } = useParams();
  const valid = SLUG.test(slug);
  const { data, isError } = useCollection(valid ? slug : null);
  useDocumentTitle(data?.title ?? (isError || !valid ? 'Collection not found' : null));
  const events = useMemo(() => (data?.events ?? []).map(fromSummary), [data]);

  if (!valid || isError) {
    return (
      <PageShell>
        <h1 className="text-3xl">Collection not found</h1>
        <p className="mt-4 text-ink-muted">
          <Link to="/collections" className={linkClass}>
            See all collections
          </Link>
          .
        </p>
      </PageShell>
    );
  }
  if (!data) {
    return (
      <PageShell>
        <p role="status" className="text-ink-muted">
          Loading the collection…
        </p>
      </PageShell>
    );
  }

  const points = events.flatMap((e) => e.locations.slice(0, 1).map((l) => ({ ...e, ...l })));
  const first = data.events[0];
  const start = first?.location
    ? `&c=${first.location.lng},${first.location.lat}&z=5&proj=flat`
    : '';
  const intro = data.intro.trim();
  const minutes = intro ? Math.max(1, Math.round(intro.split(/\s+/).length / WORDS_PER_MINUTE)) : 0;
  return (
    <PageShell wide>
      <article className="grid gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1fr)_26rem]">
        <div className="min-w-0 space-y-10">
          <header className="space-y-4">
            <Eyebrow>
              <Link to="/collections" className="underline-offset-2 hover:underline">
                Collections
              </Link>
            </Eyebrow>
            <h1 className="text-4xl lg:text-5xl">{data.title}</h1>
            <p className="text-xl text-ink-muted">{data.subtitle}</p>
            <p className="text-sm text-ink-muted">
              {data.event_count} events
              {data.start_year !== null && data.end_year !== null && (
                <>
                  {' '}
                  · {formatYear(data.start_year)} – {formatYear(data.end_year)}
                </>
              )}{' '}
              · {points.length} on the map
              {minutes > 0 && <> · {minutes} min read</>}
            </p>
            <div className="flex flex-wrap items-center gap-3">
              {data.event_count > 0 && (
                <Link
                  to={`/explore?journey=${data.slug}&step=1${start}`}
                  className="inline-flex h-11 items-center gap-2 rounded-md bg-ink px-5 font-semibold text-paper hover:bg-ink/85"
                >
                  <Compass aria-hidden className="size-4" />
                  Start the journey
                </Link>
              )}
              <DataNotice short />
            </div>
            {data.status !== 'verified' && (
              <p className="border-l-2 border-bronze pl-3 text-sm text-ink-muted">
                This selection of events was drafted and has not yet been reviewed by the editor.
              </p>
            )}
          </header>

          <section className="space-y-2">
            <h2 className="text-2xl">Introduction</h2>
            {intro ? (
              <div className="space-y-3 font-serif text-lg leading-relaxed">
                {intro.split(/\n\s*\n/).map((para) => (
                  <p key={para.slice(0, 40)}>{para}</p>
                ))}
              </div>
            ) : (
              <PlaceholderText what="introduction" />
            )}
          </section>

          <section className="space-y-3">
            <h2 className="text-2xl">The events, in order</h2>
            {events.length === 0 ? (
              <EmptyState>No events in this collection are published yet.</EmptyState>
            ) : (
              <EventTimelineList items={events} numbered />
            )}
          </section>

          <section className="space-y-2 border-t border-rule pt-4 text-sm">
            <h2 className="font-sans text-sm font-semibold">Sources</h2>
            <p className="text-ink-muted">
              Event dates and places come from Wikidata (CC0); each event’s page links its record.
              Images are from Wikimedia Commons, credited where shown and listed on{' '}
              <Link to="/sources" className={linkClass}>
                Sources &amp; credits
              </Link>
              .
            </p>
          </section>
        </div>

        <aside className="space-y-6" aria-label="Image and map">
          {data.image && <ImageFigure image={fromApiImage(data.image, data.title)} />}
          {points.length > 0 && (
            <figure className="space-y-1.5">
              <MapPreview points={points} />
              <figcaption className="text-xs text-ink-muted">
                {points.length} of {events.length} events have a mapped point (modern borders).
              </figcaption>
            </figure>
          )}
        </aside>
      </article>
    </PageShell>
  );
}
