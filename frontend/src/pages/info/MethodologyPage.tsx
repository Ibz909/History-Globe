import { Link } from 'react-router';
import { PageShell, Prose } from '../../components/layout/PageShell';
import { useDocumentTitle } from '../../components/layout/useDocumentTitle';
import { Eyebrow } from '../../components/ui/Eyebrow';

export function MethodologyPage() {
  useDocumentTitle('Data methodology');
  return (
    <PageShell>
      <Eyebrow>Data methodology</Eyebrow>
      <h1 className="mt-3 mb-8 text-4xl">How the data is made</h1>
      <Prose>
        <p>What the atlas contains, where each fact comes from, and what it does not claim.</p>
        <h2>Choosing events</h2>
        <ul>
          <li>
            Events come from a curated list of names, never from broad automatic queries. Each name
            is matched to a Wikidata item using Wikidata’s own search; an exact title match wins.
          </li>
          <li>
            Matches that are clearly the wrong kind of thing (a film, a video game, a town with the
            same name) are refused. Corrections must come from the same search results, so no
            identifier is typed from memory.
          </li>
          <li>
            The list aims for balance: every inhabited continent, every period and every category,
            with no more than about 30% of events from Europe. A coverage report measures this on
            every run.
          </li>
        </ul>
        <h2>Facts</h2>
        <ul>
          <li>
            Titles, dates, coordinates, countries, people involved and links between events come
            only from Wikidata (CC0). Every event links to its Wikidata record.
          </li>
          <li>
            The Wikipedia article is linked for further reading only; no text is copied from it.
          </li>
          <li>
            Summaries and “why it matters” sections are drafted with AI from the sources listed
            under them, and every sentence links to what it is based on. Each one says whether the
            editor has checked it. Events without written text show only their recorded facts.
          </li>
        </ul>
        <h2>Dates</h2>
        <ul>
          <li>Years are shown as BCE and CE. There is no year 0: 1 BCE is followed by 1 CE.</li>
          <li>
            The calendar is kept as Wikidata records it. Julian dates are labelled and not
            converted, so the October Revolution stays 25 October 1917 (Julian).
          </li>
          <li>
            Precision is kept: a date known only to the decade or century is shown that way, and
            “c.” marks approximate dates. When sources disagree, every recorded date is listed.
          </li>
        </ul>
        <h2>Places</h2>
        <ul>
          <li>
            An event appears on the map only if Wikidata gives it coordinates. Broad events such as
            wars or movements often have none; they stay off the map rather than being given a
            falsely precise point, and still appear in lists and on the timeline.
          </li>
          <li>
            Countries are today’s countries (Natural Earth). States that no longer exist are listed
            separately, as the historical context of an event.
          </li>
        </ul>
        <h2>Historical borders</h2>
        <ul>
          <li>
            The optional historical borders layer shows the states recorded by Cliopatria for one
            year: the selected event’s start year, otherwise the playback year, otherwise the start
            of the time range. Its authors describe these maps as one version of past territory;
            borders were often uncertain or contested, so they are always labelled approximate.
          </li>
          <li>
            Land with no state recorded for that year is left blank. Today’s borders stay on the
            map, dimmed, and today’s country names are hidden so they are not mistaken for past
            ones.
          </li>
          <li>
            Ancient place names come from the Pleiades gazetteer and are shown only up to AD 640,
            each for the years in which Pleiades records it.
          </li>
        </ul>
        <h2>Categories and periods</h2>
        <ul>
          <li>Each event’s main category is an editorial choice.</li>
          <li>
            Periods (Prehistory, Ancient, Medieval, Early modern, Modern, Contemporary) are
            conventional, approximate and differ between regions.
          </li>
        </ul>
        <h2>Images</h2>
        <p>
          The image shown is the one Wikidata links to the event. Its licence is read from the
          file’s own record on Wikimedia Commons, and only public-domain, CC0, CC BY and CC BY-SA
          files are used. See <Link to="/licensing">Copyright &amp; licensing</Link>.
        </p>
        <h2>Collections</h2>
        <p>
          Collections group events already in the atlas, in date order. Their selection is reviewed
          by the editor before publication, and their introductions are written by the editor.
        </p>
        <h2>Review</h2>
        <p>
          Every imported record and every drafted text starts as unverified. Only the editor can
          mark an event as verified, after checking it against its sources. This site is a preview
          that also shows unverified events, and says so.
        </p>
        <h2>Known limits</h2>
        <p>
          Wikidata is incomplete and sometimes wrong. Some events lack coordinates or exact dates,
          and some regions and periods (such as the Americas before 1500) are thinly covered. The
          atlas reports these gaps rather than filling them.
        </p>
      </Prose>
    </PageShell>
  );
}
