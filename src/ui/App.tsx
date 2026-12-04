import { Route, Routes } from 'react-router';
import { Inicio } from './Inicio';

export function App() {
  return (
    <Routes>
      <Route path="*" element={<Inicio />} />
    </Routes>
  );
}
