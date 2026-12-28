import { useEffect, useState } from 'react';
import type { ServicioFirebase } from '../../firebase/servicio';
import type { Alerta } from '../../game/alerta';

/** Desfase del reloj del PC del profesor con el servidor, medido una vez por alerta sin terminar. */
export function useRelojProfesor(servicio: ServicioFirebase, alerta: Alerta | null): number {
  const [desfase, setDesfase] = useState(0);
  const id = alerta && !alerta.resumen && alerta.cerradaEn === null ? alerta.id : null;
  useEffect(() => {
    if (!id) return;
    let vivo = true;
    servicio.alertas
      .relojProfesor(id)
      .then((d) => {
        if (vivo) setDesfase(d);
      })
      .catch((e: unknown) => console.warn('Reloj de la alerta', e));
    return () => {
      vivo = false;
    };
  }, [servicio, id]);
  return desfase;
}
