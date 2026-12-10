import { lazy, Suspense, type ReactNode } from 'react';
import { Route, Routes } from 'react-router';
import { ExplorerPage } from '../pages/ExplorerPage';
import { HomePage } from '../pages/HomePage';

// Pages other than Home and the explorer get their own chunks.
const page = <K extends string>(load: () => Promise<Record<K, () => ReactNode>>, name: K) =>
  lazy(() => load().then((m) => ({ default: m[name] })));

const EventPage = page(() => import('../pages/EventPage'), 'EventPage');
const EventsPage = page(() => import('../pages/EventsPage'), 'EventsPage');
const CountryPage = page(() => import('../pages/CountryPage'), 'CountryPage');
const CollectionsPage = page(() => import('../pages/CollectionsPage'), 'CollectionsPage');
const CollectionPage = page(() => import('../pages/CollectionPage'), 'CollectionPage');
const AboutPage = page(() => import('../pages/info/AboutPage'), 'AboutPage');
const SourcesPage = page(() => import('../pages/info/SourcesPage'), 'SourcesPage');
const MethodologyPage = page(() => import('../pages/info/MethodologyPage'), 'MethodologyPage');
const LicensingPage = page(() => import('../pages/info/LicensingPage'), 'LicensingPage');
const PrivacyPage = page(() => import('../pages/info/PrivacyPage'), 'PrivacyPage');
const ReportIssuePage = page(() => import('../pages/info/ReportIssuePage'), 'ReportIssuePage');
const NotFoundPage = page(() => import('../pages/NotFoundPage'), 'NotFoundPage');
// Internal reference page: not needed by visitors.
const DesignSystemPage = page(() => import('../pages/DesignSystemPage'), 'DesignSystemPage');

export function App() {
  return (
    <Suspense fallback={null}>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/explore" element={<ExplorerPage />} />
        <Route path="/events" element={<EventsPage />} />
        <Route path="/events/:id" element={<EventPage />} />
        <Route path="/countries/:id" element={<CountryPage />} />
        <Route path="/collections" element={<CollectionsPage />} />
        <Route path="/collections/:slug" element={<CollectionPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/sources" element={<SourcesPage />} />
        <Route path="/methodology" element={<MethodologyPage />} />
        <Route path="/licensing" element={<LicensingPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/report" element={<ReportIssuePage />} />
        <Route path="/design-system" element={<DesignSystemPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
