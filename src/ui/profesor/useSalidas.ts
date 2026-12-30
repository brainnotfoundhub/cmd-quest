// Salidas en directo para el panel. Solo se escuchan con el panel abierto: nunca en el proyector ni en
// el mapa, donde los nombres quedarían a la vista de la clase.

import { useEffect, useState } from 'react';
import { type ServicioFirebase, esPermisoDenegado } from '../../firebase/servicio';
import type { Salida } from '../../game/vigilancia';

export interface EstadoSalidas {
  /** `null` mientras se leen. */
  salidas: Salida[] | null;
  /** Lo que hay que sumar al reloj de este PC para tener la hora del servidor. */
  desfase: number;
  error: string | null;
  /** Días que se ven, contando hoy. */
  dias: number;
  verDias(n: number): void;
  verTesters: boolean;
  setVerTesters(v: boolean): void;
}

export function useSalidas(servicio: ServicioFirebase | null, activo: boolean): EstadoSalidas {
  const [salidas, setSalidas] = useState<Salida[] | null>(null);
  const [desfase, setDesfase] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [dias, verDias] = useState(1);
  const [verTesters, setVerTesters] = useState(true);

  useEffect(() => {
    if (!servicio || !activo) return;
    const desde = new Date();
    desde.setHours(0, 0, 0, 0);
    desde.setDate(desde.getDate() - (dias - 1));
    return servicio.salidas.escuchar(
      desde.getTime(),
      (s, d) => {
        setSalidas(s);
        setError(null);
        if (d !== null) setDesfase(d);
      },
      (e) => {
        console.error(e);
        setError(
          esPermisoDenegado(e)
            ? 'Faltan las reglas nuevas de Firestore: pega el contenido de firebase/firestore.rules en la consola de Firebase, publícalo y recarga esta página.'
            : 'No se han podido leer las salidas. Recarga la página.',
        );
      },
    );
  }, [servicio, activo, dias]);

  useEffect(() => {
    servicio?.salidas.borrarAntiguas().catch((e: unknown) => console.warn('Salidas antiguas sin borrar', e));
  }, [servicio]);

  return { salidas, desfase, error, dias, verDias, verTesters, setVerTesters };
}
