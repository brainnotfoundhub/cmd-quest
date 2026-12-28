import { useEffect, useState } from 'react';
import type { ServicioFirebase } from '../../firebase/servicio';
import { type Alerta, finDe } from '../../game/alerta';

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
  // De una alerta ya terminada no se mide el reloj, pero seguro que es más tarde que su final: con el
  // PC atrasado, al recargar parecería que sigue en marcha.
  const final = alerta && !id ? finDe(alerta) : null;
  useEffect(() => {
    if (final === null) return;
    const espera = setTimeout(() => setDesfase((d) => Math.max(d, final - Date.now())), 0);
    return () => clearTimeout(espera);
  }, [final]);
  return desfase;
}
