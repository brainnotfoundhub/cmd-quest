// Aviso de "sin conexión" (GDD 19.4, pantalla de errores): el avance se guarda al volver la red.

import { useEffect, useState } from 'react';
import { ES_DESARROLLO, ES_GAMIFICACION } from '../config';

export function AvisoConexion() {
  const [enLinea, setEnLinea] = useState(() => navigator.onLine);
  useEffect(() => {
    const si = () => setEnLinea(true);
    const no = () => setEnLinea(false);
    window.addEventListener('online', si);
    window.addEventListener('offline', no);
    return () => {
      window.removeEventListener('online', si);
      window.removeEventListener('offline', no);
    };
  }, []);
  if (enLinea) return null;
  return (
    <p className="aviso-conexion" role="alert">
      Sin conexión. Puedes seguir; tu avance se guardará cuando vuelva la red.
    </p>
  );
}

/** Aviso fijo en la versión de desarrollo (rama `dev`): usa el mismo Firebase que la versión principal. */
export function AvisoDesarrollo() {
  if (!ES_DESARROLLO) return null;
  return (
    <p className="aviso-desarrollo" role="note">
      {ES_GAMIFICACION ? 'Pruebas de gamificación' : 'Versión de desarrollo'} · los datos son los mismos que en la versión principal
    </p>
  );
}
