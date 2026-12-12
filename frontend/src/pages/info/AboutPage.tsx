import { Link } from 'react-router';
import { PageShell, Prose } from '../../components/layout/PageShell';
import { useDocumentTitle } from '../../components/layout/useDocumentTitle';
import { Eyebrow } from '../../components/ui/Eyebrow';

export function AboutPage() {
  useDocumentTitle('About');
  return (
    <PageShell>
      <Eyebrow>About</Eyebrow>
      <h1 className="mt-3 mb-8 text-4xl">About TimeByGlobe</h1>
      <Prose>
        <p className="font-serif text-xl text-ink">Explore the world through time.</p>
        <p>
          TimeByGlobe is an interactive historical atlas. It answers, for each event: what happened,
          where, when, and how it connects to other events, places and periods. Choose a place on
          the globe or the flat map, choose a time on the timeline, and open an event to see its
          date, place, image and sources.
        </p>
        <p>
          It is a rebuild of a university computer science project, made for students, teachers and
          anyone curious about history. It is read-only: there are no accounts and nothing to sign
          up for.
        </p>
        <h2>Where the information comes from</h2>
        <p>
          Every event’s dates and places come from Wikidata, and every image from Wikimedia Commons,
          with its licence checked and its creator credited. The map is built from Natural Earth.
          Nothing is invented: when a fact is missing, the page says so. See{' '}
          <Link to="/methodology">Data methodology</Link> and{' '}
          <Link to="/sources">Sources &amp; credits</Link>.
        </p>
        <h2>Work in progress</h2>
        <ul>
          <li>
            Records are imported automatically and are marked <em>unverified</em> until the editor
            has reviewed them. A public release will show reviewed records only.
          </li>
          <li>
            Only some events have a written summary and a “why it matters” section so far. These are
            drafted with AI from listed sources, and each one says whether the editor has checked
            it. Collection introductions are still to be written.
          </li>
          <li>
            The map shows today’s borders, even when you are looking at the past, unless you turn on
            the historical borders layer. Those borders are approximate.
          </li>
        </ul>
        <p>
          Spotted a mistake? <Link to="/report">Report an issue</Link>.
        </p>
        <h2>Built with</h2>
        <p>
          React, TypeScript and MapLibre GL JS in the browser; Python, FastAPI and PostgreSQL with
          PostGIS on the server. Fonts are HG Serif and HG Sans, based on Adobe’s Source Serif 4 and
          Source Sans 3; the TimeByGlobe name is set in Space Grotesk. Third-party software and its
          licences are listed in the project’s <code>THIRD_PARTY_NOTICES.md</code>.
        </p>
      </Prose>
    </PageShell>
  );
}
