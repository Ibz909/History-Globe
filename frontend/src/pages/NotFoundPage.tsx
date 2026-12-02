import { Link } from 'react-router';
import { PageShell } from '../components/layout/PageShell';
import { useDocumentTitle } from '../components/layout/useDocumentTitle';

export function NotFoundPage() {
  useDocumentTitle('Page not found');
  return (
    <PageShell>
      <h1 className="text-3xl">Page not found</h1>
      <p className="mt-4 text-ink-muted">
        This address doesn’t match a page.{' '}
        <Link to="/explore" className="text-focus underline underline-offset-2">
          Explore the map
        </Link>{' '}
        or{' '}
        <Link to="/" className="text-focus underline underline-offset-2">
          go to the home page
        </Link>
        .
      </p>
    </PageShell>
  );
}
