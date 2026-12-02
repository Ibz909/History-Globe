import { Link } from 'react-router';
import { PageShell } from '../components/layout/PageShell';
import { useDocumentTitle } from '../components/layout/useDocumentTitle';
import { CoverImage } from '../components/pages/CoverImage';
import { Eyebrow } from '../components/ui/Eyebrow';
import { EmptyState } from '../components/ui/Notices';
import { useCollections } from '../services/queries';
import { formatYear } from '../utils/years';

/** Curated collections and guided journeys (SPEC §13). */
export function CollectionsPage() {
  useDocumentTitle('Collections');
  const { data, isPending, isError } = useCollections();
  return (
    <PageShell wide>
      <header className="max-w-2xl space-y-3">
        <Eyebrow>Collections</Eyebrow>
        <h1 className="text-4xl lg:text-5xl">Journeys through the atlas</h1>
        <p className="text-lg text-ink-muted">
          Each collection gathers related events in order. Read it as a timeline, or take the guided
          journey: the map moves, the period changes and each event opens in turn.
        </p>
      </header>

      <div className="mt-10">
        {isPending ? (
          <p role="status" className="text-ink-muted">
            Loading collections…
          </p>
        ) : isError ? (
          <EmptyState>Collections couldn’t be loaded. Try again later.</EmptyState>
        ) : data.length === 0 ? (
          <EmptyState>No collections have been published yet.</EmptyState>
        ) : (
          <ul className="grid gap-x-10 gap-y-12 border-t border-ink pt-8 md:grid-cols-2 xl:grid-cols-3">
            {data.map((c) => (
              <li key={c.slug} className="space-y-3">
                {c.image && <CoverImage image={c.image} alt="" />}
                <h2 className="text-2xl">
                  <Link
                    to={`/collections/${c.slug}`}
                    className="underline-offset-4 hover:underline hover:decoration-bronze"
                  >
                    {c.title}
                  </Link>
                </h2>
                <p className="text-ink-muted">{c.subtitle}</p>
                <p className="text-sm text-ink-muted">
                  {c.event_count} events
                  {c.start_year !== null && c.end_year !== null && (
                    <>
                      {' '}
                      · {formatYear(c.start_year)} – {formatYear(c.end_year)}
                    </>
                  )}
                  {c.status !== 'verified' && ' · selection awaiting review'}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </PageShell>
  );
}
