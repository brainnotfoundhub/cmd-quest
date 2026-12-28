// Lo que comparten las pantallas de la Alerta roja: participantes en directo y reloj del servidor.

import { useEffect, useState } from 'react';
import type { ServicioFirebase } from '../../firebase/servicio';
import type { Participante } from '../../game/alerta';

/** Todo lo que queda debajo de la alerta (ver App.tsx). */
export const ID_CONTENIDO = 'contenido';

/** ¿Está la alerta encima? Lo de debajo no debe atender al teclado. */
export const contenidoTapado = () => document.getElementById(ID_CONTENIDO)?.inert === true;

/** `null` mientras se leen (o sin `id`). */
export function useParticipantes(servicio: ServicioFirebase | null, id: string | null): Participante[] | null {
  const [estado, setEstado] = useState<{ id: string; lista: Participante[] } | null>(null);
  useEffect(() => {
    if (!servicio || !id) return;
    return servicio.alertas.escucharParticipantes(
      id,
      (lista) => setEstado({ id, lista }),
      (e) => console.warn('Participantes de la alerta', e),
    );
  }, [servicio, id]);
  return estado && estado.id === id ? estado.lista : null;
}

/** Hora del servidor, que se refresca sola varias veces por segundo mientras `activo`. */
export function useAhora(desfase: number, activo: boolean): number {
  const [local, setLocal] = useState(() => Date.now());
  useEffect(() => {
    if (!activo) return;
    const t = setInterval(() => setLocal(Date.now()), 250);
    return () => clearInterval(t);
  }, [activo]);
  return local + desfase;
}
