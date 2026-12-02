import { ArrowRight, ExternalLink } from 'lucide-react';
import { useMemo } from 'react';
import { Link, useParams } from 'react-router';
import { PageShell } from '../components/layout/PageShell';
import { useDocumentTitle } from '../components/layout/useDocumentTitle';
import { EventTimelineList } from '../components/pages/EventTimelineList';
import { MapPreview } from '../components/pages/MapPreview';
import { Eyebrow } from '../components/ui/Eyebrow';
import { DataNotice, EmptyState } from '../components/ui/Notices';
import { useCountries } from '../features/countries/countryIndex';
import { fromSummary } from '../features/events/adapters';
import { NO_FILTERS } from '../features/filters/filterUrlState';
import { useCountryEvents } from '../services/queries';

const CODE = /^[A-Z0-9]{3}$/;
const linkClass = 'text-focus underline decoration-focus/40 underline-offset-2';

/**
 * A shareable page for one modern country (SPEC §3, §6). Keeps three things apart: the modern
 * state, events within its present-day borders, and earlier polities on that land.
 */
export function CountryPage() {
  const { id: raw = '' } = useParams();
  const id = raw.toUpperCase();
  const countries = useCountries();
  const country = countries?.find((c) => c.id === id) ?? null;
  const missing = !CODE.test(id) || (countries !== null && country === null);
  const query = useCountryEvents(country ? id : null, NO_FILTERS);
  const events = useMemo(
    () =>
      (query.data?.items ?? [])
        .map(fromSummary)
        .sort((a, b) => a.start.year - b.start.year || a.title.localeCompare(b.title)),
    [query.data],
  );
  useDocumentTitle(country?.name ?? (missing ? 'Country not found' : null));

  if (missing) {
    return (
      <PageShell>
        <h1 className="text-3xl">Country not found</h1>
        <p className="mt-4 text-ink-muted">
          There is no country with the code <code>{raw}</code> on this map.{' '}
          <Link to="/explore" className={linkClass}>
            Explore the map
          </Link>
          .
        </p>
      </PageShell>
    );
  }
  if (!country) {
    return (
      <PageShell>
        <p role="status" className="text-ink-muted">
          Loading the country…
        </p>
      </PageShell>
    );
  }

  const points = events.flatMap((e) => e.locations.slice(0, 1).map((l) => ({ ...e, ...l })));
  const dependent = country.type !== 'Sovereign country' && country.sovereign !== country.name;
  const total = query.data?.total ?? null;
  return (
    <PageShell wide>
      <article className="grid gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1fr)_28rem]">
        <div className="min-w-0 space-y-10">
          <header className="space-y-4">
            <Eyebrow>Country · modern borders</Eyebrow>
            <h1 className="text-4xl lg:text-5xl">{country.name}</h1>
            <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1">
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
              {country.aliases.length > 0 && (
                <>
                  <dt className="text-ink-muted">Other names</dt>
                  <dd>{country.aliases.join(' · ')}</dd>
                </>
              )}
            </dl>
            <Link
              to={`/explore?sel=${country.id}&c=${country.label[0]},${country.label[1]}&z=4`}
              className="inline-flex h-11 items-center gap-2 rounded-md bg-ink px-5 font-semibold text-paper hover:bg-ink/85"
            >
              Open in the explorer
              <ArrowRight aria-hidden className="size-4" />
            </Link>
          </header>

          <section className="space-y-2">
            <h2 className="text-2xl">The modern state</h2>
            <EmptyState />
          </section>

          <section className="space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h2 className="text-2xl">Events within its present-day borders</h2>
              <DataNotice short />
            </div>
            {query.isPending ? (
              <p className="text-sm text-ink-muted">Loading events…</p>
            ) : query.isError ? (
              <EmptyState>Events couldn’t be loaded. Try again later.</EmptyState>
            ) : events.length === 0 ? (
              <EmptyState>No events here in the current dataset yet.</EmptyState>
            ) : (
              <>
                <p className="text-sm text-ink-muted">
                  {total} {total === 1 ? 'event' : 'events'} linked to {country.name} today: by
                  Wikidata’s country, or by a mapped point inside today’s borders.
                </p>
                <EventTimelineList items={events} />
              </>
            )}
          </section>

          <section className="space-y-2">
            <h2 className="text-2xl">Earlier states and peoples on this land</h2>
            <EmptyState />
          </section>

          <section className="space-y-2 border-t border-rule pt-4 text-sm">
            <h2 className="font-sans text-sm font-semibold">Sources</h2>
            <ul className="space-y-1">
              <li>
                Name, region and borders: Natural Earth 5.1.1, 1:10m Admin 0 countries (public
                domain), default worldview.
              </li>
              {country.wikidata && (
                <li>
                  <a
                    href={`https://www.wikidata.org/wiki/${country.wikidata}`}
                    target="_blank"
                    rel="noopener"
                    className={`inline-flex items-center gap-1 ${linkClass}`}
                  >
                    Wikidata {country.wikidata}
                    <ExternalLink aria-hidden className="size-3.5" />
                    <span className="sr-only">(opens in a new tab)</span>
                  </a>
                </li>
              )}
            </ul>
          </section>
        </div>

        <aside aria-label="Map" className="lg:pt-2">
          <figure className="space-y-1.5 lg:sticky lg:top-6">
            <MapPreview
              points={points}
              bounds={country.bbox}
              className="aspect-square w-full overflow-hidden border border-rule"
            />
            <figcaption className="text-xs text-ink-muted">
              Modern borders (Natural Earth), with the listed events that have a mapped point.
            </figcaption>
          </figure>
        </aside>
      </article>
    </PageShell>
  );
}
