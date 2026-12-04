import { Suspense, lazy } from 'react';
import { Route, Routes } from 'react-router';
import { Hub } from './Hub';

// El terminal (xterm.js y el motor) se carga solo al entrar en una misión o en el Laboratorio.
const PantallaMision = lazy(() => import('./Mision').then((m) => ({ default: m.PantallaMision })));
const Laboratorio = lazy(() => import('./Laboratorio').then((m) => ({ default: m.Laboratorio })));

export function App() {
  return (
    <Suspense fallback={<p className="pagina">Cargando…</p>}>
      <Routes>
        <Route path="/mision/:id" element={<PantallaMision />} />
        <Route path="/laboratorio" element={<Laboratorio />} />
        <Route path="*" element={<Hub />} />
      </Routes>
    </Suspense>
  );
}
