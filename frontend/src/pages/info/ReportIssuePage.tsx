import { PageShell, Prose } from '../../components/layout/PageShell';
import { useDocumentTitle } from '../../components/layout/useDocumentTitle';
import { Eyebrow } from '../../components/ui/Eyebrow';
import { REPO_URL } from '../../app/site';

const TEMPLATES = [
  ['inaccuracy.yml', 'A historical inaccuracy', 'A wrong date, name, category or description.'],
  [
    'geography.yml',
    'A geography problem',
    'An event in the wrong place, or a border or label issue.',
  ],
  ['attribution.yml', 'A missing or wrong credit', 'An image or source credited incorrectly.'],
  ['copyright.yml', 'A copyright concern', 'Material you believe should not be used here.'],
  ['broken-link.yml', 'A broken link or page', 'Something that does not load or work.'],
] as const;

export function ReportIssuePage() {
  useDocumentTitle('Report an issue');
  return (
    <PageShell>
      <Eyebrow>Report an issue</Eyebrow>
      <h1 className="mt-3 mb-8 text-4xl">Report an issue</h1>
      <Prose>
        <p>
          Corrections are welcome. Issues are tracked on GitHub, with a short form for each kind of
          problem. Please include the page address (it identifies the event, place and period) and,
          where you can, a source.
        </p>
        <p className="border-l-2 border-bronze pl-3 text-sm text-ink-muted">
          The project’s GitHub repository is private for now, so these forms only work for people
          with access. They will open to everyone when the site is published.
        </p>
      </Prose>
      <ul className="mt-6 divide-y divide-rule border-y border-rule">
        {TEMPLATES.map(([file, title, body]) => (
          <li key={file}>
            <a
              href={`${REPO_URL}/issues/new?template=${file}`}
              target="_blank"
              rel="noopener"
              className="group block py-4"
            >
              <span className="block font-semibold text-ink group-hover:underline">{title}</span>
              <span className="text-sm text-ink-muted">{body}</span>
              <span className="sr-only"> (opens GitHub in a new tab)</span>
            </a>
          </li>
        ))}
      </ul>
    </PageShell>
  );
}
