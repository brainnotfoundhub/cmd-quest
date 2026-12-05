// Aviso de "sin conexión" (GDD 19.4, pantalla de errores): el avance se guarda al volver la red.

import { useEffect, useState } from 'react';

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
