// Fondo animado de las pantallas de navegación (mapa, perfil, ranking, panel). Más tenue y lento
// que el del login para no distraer; nunca en misiones, Laboratorio ni Prueba.

import { useLocation } from 'react-router';
import { CodigoCayendo } from './CodigoCayendo';
import { esPantallaDeTrabajo } from './rutas';

export function Fondo() {
  const { pathname } = useLocation();
  if (esPantallaDeTrabajo(pathname)) return null;
  return <CodigoCayendo fps={10} opacidad={0.07} />;
}
