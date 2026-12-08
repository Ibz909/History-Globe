import { Route, Routes } from 'react-router';
import { ExplorerPage } from '../pages/ExplorerPage';

export function App() {
  return (
    <Routes>
      <Route path="/" element={<ExplorerPage />} />
    </Routes>
  );
}
