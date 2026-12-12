import { Link } from 'react-router';
import { PageShell, Prose } from '../../components/layout/PageShell';
import { useDocumentTitle } from '../../components/layout/useDocumentTitle';
import { Eyebrow } from '../../components/ui/Eyebrow';

export function LicensingPage() {
  useDocumentTitle('Copyright & licensing');
  return (
    <PageShell>
      <Eyebrow>Copyright &amp; licensing</Eyebrow>
      <h1 className="mt-3 mb-8 text-4xl">Copyright and licensing</h1>
      <Prose>
        <p>
          TimeByGlobe uses only material whose licence allows it, and records that licence for every
          item.
        </p>
        <h2>Facts and the map</h2>
        <ul>
          <li>
            Facts from Wikidata are under{' '}
            <a href="https://creativecommons.org/publicdomain/zero/1.0/">CC0 1.0</a>: free to reuse
            without conditions.
          </li>
          <li>
            Natural Earth map data is in the public domain (
            <a href="https://www.naturalearthdata.com/about/terms-of-use/">terms of use</a>).
          </li>
          <li>
            Historical borders come from Cliopatria under{' '}
            <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>, and ancient place
            names from Pleiades under{' '}
            <a href="https://creativecommons.org/licenses/by/3.0/">CC BY 3.0</a>. Both may be reused
            with credit; what was changed is listed on the Sources page.
          </li>
        </ul>
        <h2>Images</h2>
        <p>Images come from Wikimedia Commons and keep their own licences. Only these are used:</p>
        <ul>
          <li>
            <strong>Public domain</strong> and <strong>CC0</strong>: no conditions.
          </li>
          <li>
            <strong>CC BY</strong>: reuse is allowed if you credit the creator, name and link the
            licence, and say if you changed the image.
          </li>
          <li>
            <strong>CC BY-SA</strong>: as CC BY, and anything you make from the image must be shared
            under the same licence.
          </li>
        </ul>
        <p>
          Files with a non-commercial or no-derivatives licence, an unknown licence, or no named
          creator are never used. Some images carry further restrictions (for example trademarks or
          personality rights); these are shown under the image. Each image links to its page on
          Commons, which is the authoritative record of its licence. The full list is on{' '}
          <Link to="/sources">Sources &amp; credits</Link>.
        </p>
        <p>
          The images are displayed from Wikimedia’s servers, unchanged. TimeByGlobe does not store
          copies.
        </p>
        <h2>Fonts</h2>
        <p>
          Source Serif 4 and Source Sans 3 are © Adobe, under the{' '}
          <a href="https://scripts.sil.org/OFL">SIL Open Font License 1.1</a>. This site serves
          trimmed copies renamed HG Serif and HG Sans, as the licence requires for modified fonts,
          under the same licence (
          <a href={`${import.meta.env.BASE_URL}fonts/web/LICENSE-source-serif.md`}>serif licence</a>
          , <a href={`${import.meta.env.BASE_URL}fonts/web/LICENSE-source-sans.md`}>sans licence</a>
          ).
        </p>
        <p>
          The TimeByGlobe name is set in Space Grotesk, © The Space Grotesk Project Authors, under
          the same licence (
          <a href={`${import.meta.env.BASE_URL}fonts/web/LICENSE-space-grotesk.txt`}>
            Space Grotesk licence
          </a>
          ). The site serves a copy cut down to the letters of the name.
        </p>
        <h2>This project</h2>
        <p>
          A licence for TimeByGlobe’s own code and text has not been chosen yet. Until it is, please
          ask before reusing them. The data and images above remain under their own licences either
          way.
        </p>
        <p>
          The TimeByGlobe icon was supplied by the project’s owner, who reserves all rights in it.
        </p>
        <p>
          If you believe something here infringes your rights, please{' '}
          <Link to="/report">report it</Link> and it will be reviewed.
        </p>
      </Prose>
    </PageShell>
  );
}
