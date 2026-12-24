import { Suspense, lazy } from 'react';
import { Route, Routes } from 'react-router';
import { Puerta } from './Acceso';
import { Avisos } from './Avisos';
import { Cabecera } from './Cabecera';
import { Fondo } from './Fondo';
import { AvisoConexion, AvisoDesarrollo } from './Conexion';
import { ProveedorDatos } from './datos';
import { Hub } from './Hub';

// El terminal (xterm.js y el motor) se carga solo al entrar en una misión o en el Laboratorio.
const PantallaMision = lazy(() => import('./Mision').then((m) => ({ default: m.PantallaMision })));
const PantallaExtra = lazy(() => import('./Extra').then((m) => ({ default: m.PantallaExtra })));
const Laboratorio = lazy(() => import('./Laboratorio').then((m) => ({ default: m.Laboratorio })));
const Perfil = lazy(() => import('./Perfil').then((m) => ({ default: m.Perfil })));
const PantallaPrueba = lazy(() => import('./Prueba').then((m) => ({ default: m.PantallaPrueba })));
const ChuletaComandos = lazy(() => import('./ChuletaComandos').then((m) => ({ default: m.ChuletaComandos })));
const Ranking = lazy(() => import('./Ranking').then((m) => ({ default: m.Ranking })));
const Profesor = lazy(() => import('./Profesor').then((m) => ({ default: m.Profesor })));

export function App() {
  return (
    <ProveedorDatos>
      <Puerta>
        <Fondo />
        <Cabecera />
        <Suspense fallback={<p className="pagina">Cargando…</p>}>
          <Routes>
            <Route path="/mision/:id" element={<PantallaMision />} />
            <Route path="/extra/:id" element={<PantallaExtra />} />
            <Route path="/laboratorio" element={<Laboratorio />} />
            <Route path="/profesor" element={<Profesor />} />
            <Route path="/chuleta" element={<ChuletaComandos />} />
            <Route path="/perfil" element={<Perfil />} />
            <Route path="/ranking" element={<Ranking />} />
            <Route path="/prueba" element={<PantallaPrueba />} />
            <Route path="*" element={<Hub />} />
          </Routes>
        </Suspense>
        <Avisos />
        <AvisoConexion />
      </Puerta>
      <AvisoDesarrollo />
    </ProveedorDatos>
  );
}
