import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router';
import { ExplorerPage } from '../pages/ExplorerPage';
import { HomePage } from '../pages/HomePage';

// Internal reference page: not needed by visitors, so it gets its own chunk.
const DesignSystemPage = lazy(() =>
  import('../pages/DesignSystemPage').then((m) => ({ default: m.DesignSystemPage })),
);

export function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/explore" element={<ExplorerPage />} />
      <Route
        path="/design-system"
        element={
          <Suspense fallback={null}>
            <DesignSystemPage />
          </Suspense>
        }
      />
    </Routes>
  );
}
