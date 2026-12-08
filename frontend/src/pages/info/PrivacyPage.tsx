import { Link } from 'react-router';
import { PageShell, Prose } from '../../components/layout/PageShell';
import { useDocumentTitle } from '../../components/layout/useDocumentTitle';
import { Eyebrow } from '../../components/ui/Eyebrow';

export function PrivacyPage() {
  useDocumentTitle('Privacy');
  return (
    <PageShell>
      <Eyebrow>Privacy</Eyebrow>
      <h1 className="mt-3 mb-8 text-4xl">Privacy</h1>
      <Prose>
        <p>
          History Globe has no accounts, no advertising and no analytics or tracking, and sets no
          cookies. It does not ask for or collect personal information.
        </p>
        <h2>What is stored on your device</h2>
        <p>
          Your map settings (the map style, and whether borders, labels, cities and event markers
          are shown) are saved in your browser’s local storage under <code>hg-map-settings</code>,
          so they stay the same next time. They never leave your device. Clearing your browser’s
          site data removes them.
        </p>
        <p>
          Everything else you choose (the place, the period, filters, the selected event) is kept in
          the page address, so you can bookmark or share it. Nothing is saved on a server.
        </p>
        <h2>Images from Wikimedia</h2>
        <p>
          Event images are loaded directly from Wikimedia’s servers (
          <code>upload.wikimedia.org</code> and <code>thumb.wikimedia.org</code>). When an image is
          shown, your browser contacts Wikimedia, which receives your IP address, your browser’s
          user agent and the address of this site (not the page you are on). The Wikimedia
          Foundation’s{' '}
          <a href="https://foundation.wikimedia.org/wiki/Policy:Privacy_policy">privacy policy</a>{' '}
          applies to those requests. Pages without images make no such requests.
        </p>
        <h2>Everything else is served from this site</h2>
        <p>
          The map, its labels, the fonts and the event data all come from History Globe’s own
          server; no other third party is contacted. Links to Wikidata, Wikipedia and Wikimedia
          Commons take you to those sites, under their own policies.
        </p>
        <h2>Server logs</h2>
        <p>
          Like most websites, the server hosting History Globe may keep routine technical logs of
          requests (such as IP address and time). The site is not yet publicly hosted; this page
          will say who the host is and how long logs are kept once it is.
        </p>
        <h2>Questions</h2>
        <p>
          See <Link to="/report">Report an issue</Link> for how to get in touch.
        </p>
      </Prose>
    </PageShell>
  );
}
