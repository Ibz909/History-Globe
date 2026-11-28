import { Route, Routes } from 'react-router';
import { DesignSystemPage } from '../pages/DesignSystemPage';
import { ExplorerPage } from '../pages/ExplorerPage';
import { HomePage } from '../pages/HomePage';

export function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/explore" element={<ExplorerPage />} />
      <Route path="/design-system" element={<DesignSystemPage />} />
    </Routes>
  );
}
