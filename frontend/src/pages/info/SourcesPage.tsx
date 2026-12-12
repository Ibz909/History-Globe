import { Link } from 'react-router';
import { PageShell, Prose } from '../../components/layout/PageShell';
import { useDocumentTitle } from '../../components/layout/useDocumentTitle';
import { Eyebrow } from '../../components/ui/Eyebrow';
import { EmptyState } from '../../components/ui/Notices';
import { useCredits } from '../../services/queries';

const link = 'text-focus underline decoration-focus/40 underline-offset-2';

/** Data sources, software and every image credit (SPEC §3, §8). */
export function SourcesPage() {
  useDocumentTitle('Sources & credits');
  const credits = useCredits();
  return (
    <PageShell>
      <Eyebrow>Sources &amp; credits</Eyebrow>
      <h1 className="mt-3 mb-8 text-4xl">Sources and credits</h1>
      <Prose>
        <h2>Data</h2>
        <ul>
          <li>
            <a href="https://www.wikidata.org/">Wikidata</a>: event titles, dates, places, people
            involved and links between events. CC0 1.0 (public domain dedication).
          </li>
          <li>
            <a href="https://www.naturalearthdata.com/">Natural Earth</a> 5.1.1: countries, borders,
            coastlines, cities and place names for the map. Public domain.
          </li>
          <li>
            <a href="https://github.com/Seshat-Global-History-Databank/cliopatria">Cliopatria</a>{' '}
            v0.2.2 (Seshat Global History Databank): historical borders, 3400 BCE – 2024 CE.{' '}
            <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Modified: only
            top-level states are drawn, years are converted and shapes simplified for the map.
          </li>
          <li>
            <a href="https://pleiades.stoa.org/">Pleiades</a> (ISAW, New York University), release
            v4.1: ancient place names, shown up to AD 640.{' '}
            <a href="https://creativecommons.org/licenses/by/3.0/">CC BY 3.0</a>. Modified:
            settlements with a precise location and dated records only, one point and name per
            place.
          </li>
          <li>
            <a href="https://commons.wikimedia.org/">Wikimedia Commons</a>: images, each under its
            own licence and credited below and wherever it appears.
          </li>
          <li>Wikipedia: linked from each event for further reading; no text is used.</li>
        </ul>
        <h2>Fonts and software</h2>
        <ul>
          <li>
            Source Serif 4 and Source Sans 3 by Adobe, SIL Open Font License 1.1. The site and map
            labels use trimmed or converted copies under neutral names (HG Serif, HG Sans), as the
            licence requires.
          </li>
          <li>
            Space Grotesk by The Space Grotesk Project Authors, SIL Open Font License 1.1, for the
            TimeByGlobe name.
          </li>
          <li>
            MapLibre GL JS and PMTiles (BSD-3-Clause); React, React Router, TanStack Query, Zustand
            and Tailwind CSS (MIT); Lucide icons (ISC). The full list is in the project’s{' '}
            <code>THIRD_PARTY_NOTICES.md</code>.
          </li>
        </ul>
        <h2>Image credits</h2>
        <p>
          Every image shown on the site, with its creator, licence and source file. Licences are
          described on <Link to="/licensing">Copyright &amp; licensing</Link>.
        </p>
      </Prose>
      <div className="mt-6">
        {credits.isPending ? (
          <p role="status" className="text-sm text-ink-muted">
            Loading credits…
          </p>
        ) : credits.isError ? (
          <EmptyState>Credits couldn’t be loaded. Try again later.</EmptyState>
        ) : credits.data.length === 0 ? (
          <EmptyState>No images are published yet.</EmptyState>
        ) : (
          <>
            <p className="mb-3 text-sm text-ink-muted">{credits.data.length} images</p>
            <ul className="divide-y divide-rule border-y border-rule text-sm">
              {credits.data.map(({ event_id, event_title, image }) => (
                <li key={`${event_id}-${image.file}`} className="space-y-0.5 py-3">
                  <Link
                    to={`/events/${event_id}`}
                    className="inline-block min-h-6 font-semibold text-ink first-letter:uppercase hover:underline"
                  >
                    {event_title}
                  </Link>
                  <p className="text-ink-muted">
                    <a href={image.page_url} target="_blank" rel="noopener" className={link}>
                      {image.file.replace(/^File:/, '')}
                    </a>{' '}
                    · {image.creator} ·{' '}
                    {image.licence_url ? (
                      <a
                        href={image.licence_url}
                        target="_blank"
                        rel="noopener license"
                        className={link}
                      >
                        {image.licence}
                      </a>
                    ) : (
                      image.licence
                    )}
                    {image.share_alike && ' · share-alike'}
                  </p>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </PageShell>
  );
}
