import { useDocumentTitle } from '../components/layout/useDocumentTitle';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import { SiteFooter } from '../components/layout/SiteFooter';
import { TopNav } from '../components/layout/TopNav';
import { LazyMapView } from '../components/map/LazyMapView';
import { DEFAULT_MAP_SETTINGS } from '../store/mapSettings';
import { CategoryBadge } from '../components/ui/CategoryBadge';
import { Eyebrow } from '../components/ui/Eyebrow';
import { useMemo } from 'react';
import { fromSummary } from '../features/events/adapters';
import { NO_FILTERS } from '../features/filters/filterUrlState';
import { useCollections, useEventPoints, useEvents } from '../services/queries';
import { eventDateText } from '../utils/eventDates';

// Three events spread across time and continents (editorial pick; shown only if present).
const FEATURED_IDS = ['Q31900', 'Q593267', 'Q302519'];

const STEPS = [
  ['Choose a place', 'Spin the globe or switch to a flat map and select any country.'],
  ['Choose a time', 'Set a year or a period on the timeline, from antiquity to today.'],
  ['Read the story', 'Open an event for its date, place, significance and sources.'],
] as const;

export function HomePage() {
  useDocumentTitle(null);
  const { data } = useEvents(NO_FILTERS);
  const points = useEventPoints(NO_FILTERS);
  const collections = useCollections();
  const featured = useMemo(
    () =>
      FEATURED_IDS.flatMap((id) => {
        const e = data?.items.find((x) => x.id === id);
        return e ? [fromSummary(e)] : [];
      }),
    [data],
  );
  return (
    <div className="min-h-dvh bg-paper">
      <TopNav />
      <main>
        <section className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-12 lg:grid-cols-[1fr_1.1fr] lg:py-20">
          <div className="max-w-xl space-y-6">
            <Eyebrow>An interactive historical atlas</Eyebrow>
            <h1 className="text-4xl text-ink lg:text-[4rem] lg:leading-[1.02]">
              Explore world history by place and time.
            </h1>
            <p className="text-lg text-ink-muted">
              Find what happened where, and when. Select a country or an event and follow its links
              to the places and periods around it, with every fact traced to its source.
            </p>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <Link
                to="/explore"
                className="inline-flex h-12 items-center gap-2 rounded-md bg-ink px-6 text-base font-semibold text-paper transition-colors hover:bg-ink/85"
              >
                Start exploring
                <ArrowRight aria-hidden className="size-4" />
              </Link>
              <Link
                to="/events"
                className="font-semibold text-ink underline decoration-bronze underline-offset-4"
              >
                Or browse events as a list
              </Link>
            </div>
          </div>
          {/* Decorative preview: inert (not focusable or clickable); the map credit stays visible. */}
          <div inert className="aspect-square w-full max-w-[38rem] justify-self-center">
            <LazyMapView
              initialCenter={[20, 22]}
              initialZoom={1.75}
              projection="globe"
              selectedCountry={null}
              selectedEvent={null}
              eventPoints={points.data ?? null}
              settings={DEFAULT_MAP_SETTINGS}
              interactive={false}
              autoRotate
            />
          </div>
        </section>

        <section className="border-t border-rule bg-paper-raised">
          <div className="mx-auto max-w-7xl px-5 py-12">
            <div className="mb-6 flex items-baseline justify-between gap-4">
              <h2 className="text-2xl">From the atlas</h2>
              <p className="text-xs text-ink-muted">Unverified Wikidata imports</p>
            </div>
            <ol className="grid gap-x-10 border-t border-ink md:grid-cols-3">
              {featured.map((e) => (
                <li key={e.id} className="border-b border-rule py-5">
                  <Link to={`/events/${e.id}`} className="group block space-y-2">
                    <CategoryBadge category={e.category} size="sm" />
                    <h3 className="text-xl group-hover:underline group-hover:decoration-bronze group-hover:underline-offset-4">
                      {e.title}
                    </h3>
                    <p className="text-sm text-ink-muted">{eventDateText(e)}</p>
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {collections.data && collections.data.length > 0 && (
          <section className="mx-auto max-w-7xl px-5 pt-12">
            <div className="mb-6 flex items-baseline justify-between gap-4">
              <h2 className="text-2xl">Guided journeys</h2>
              <Link
                to="/collections"
                className="text-sm font-semibold text-focus underline underline-offset-2"
              >
                All collections
              </Link>
            </div>
            <ul className="grid gap-x-10 border-t border-ink sm:grid-cols-2 lg:grid-cols-3">
              {collections.data.slice(0, 3).map((c) => (
                <li key={c.slug} className="border-b border-rule py-5">
                  <Link to={`/collections/${c.slug}`} className="group block space-y-1">
                    <h3 className="text-xl group-hover:underline group-hover:decoration-bronze group-hover:underline-offset-4">
                      {c.title}
                    </h3>
                    <p className="text-sm text-ink-muted">
                      {c.subtitle} · {c.event_count} events
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="mx-auto max-w-7xl px-5 py-12">
          <h2 className="mb-6 text-2xl">How it works</h2>
          <ol className="grid gap-8 md:grid-cols-3">
            {STEPS.map(([title, body], i) => (
              <li key={title} className="flex gap-4">
                <span className="font-serif text-3xl leading-none text-bronze tabular-nums">
                  {i + 1}
                </span>
                <span>
                  <span className="block font-semibold text-ink">{title}</span>
                  <span className="text-ink-muted">{body}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
