import { Suspense, lazy } from 'react';
import { Route, Routes } from 'react-router';
import { Puerta } from './Acceso';
import { AlertaAlumno } from './alerta/AlertaAlumno';
import { ID_CONTENIDO } from './alerta/comun';
import { Avisos } from './Avisos';
import { Cabecera } from './Cabecera';
import { Fondo } from './Fondo';
import { AvisoConexion, AvisoDesarrollo } from './Conexion';
import { ProveedorDatos } from './datos';
import { Hub } from './Hub';
import { SinCopiar } from './SinCopiar';
import { Vigilancia } from './Vigilancia';

// El terminal (xterm.js y el motor) se carga solo al entrar en una misión o en el Laboratorio.
const PantallaMision = lazy(() => import('./Mision').then((m) => ({ default: m.PantallaMision })));
const PantallaExtra = lazy(() => import('./Extra').then((m) => ({ default: m.PantallaExtra })));
const Laboratorio = lazy(() => import('./Laboratorio').then((m) => ({ default: m.Laboratorio })));
const Perfil = lazy(() => import('./Perfil').then((m) => ({ default: m.Perfil })));
const PantallaPrueba = lazy(() => import('./Prueba').then((m) => ({ default: m.PantallaPrueba })));
const ChuletaComandos = lazy(() => import('./ChuletaComandos').then((m) => ({ default: m.ChuletaComandos })));
const Ranking = lazy(() => import('./Ranking').then((m) => ({ default: m.Ranking })));
const Proyector = lazy(() => import('./alerta/Proyector').then((m) => ({ default: m.Proyector })));
const Transparencias = lazy(() => import('./transparencias/Pantalla').then((m) => ({ default: m.Pantalla })));
const Profesor = lazy(() => import('./Profesor').then((m) => ({ default: m.Profesor })));

export function App() {
  return (
    <ProveedorDatos>
      <Puerta>
        <SinCopiar />
        <Fondo />
        {/* La alerta roja se abre encima y lo deja todo como estaba debajo. */}
        <div id={ID_CONTENIDO} className="contenido">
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
              <Route path="/proyector" element={<Proyector />} />
              <Route path="/transparencias/:mision" element={<Transparencias />} />
              <Route path="*" element={<Hub />} />
            </Routes>
          </Suspense>
        </div>
        <AlertaAlumno />
        <Vigilancia />
        <Avisos />
        <AvisoConexion />
      </Puerta>
      <AvisoDesarrollo />
    </ProveedorDatos>
  );
}
