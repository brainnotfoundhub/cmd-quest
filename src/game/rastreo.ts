// Rastreo de los agentes: los fallos lo suben y cada reto superado lo baja. Si llega al máximo, los
// agentes localizan al alumno y el reto empieza de nuevo. No quita XP ni progreso, y no hay reloj:
// pensar es gratis. Está en los retos de todas las misiones y en los extras; ni en el tutorial ni en La Prueba.

/** Con este nivel, los agentes te localizan. */
export const RASTREO_MAX = 6;
/** Lo que baja el rastreo al superar un reto o, en los extras, al cumplir un objetivo nuevo. */
export const RASTREO_BAJA_RETO = 2;

export interface CambioRastreo {
  nivel: number;
  localizado: boolean;
}

/** Rastreo tras una orden. `fallosNuevos`: fallos que ha sumado (ver `SeguimientoReto`). `superado`: también un objetivo nuevo de un extra. */
export function rastreoTrasOrden(nivel: number, fallosNuevos: number, superado: boolean): CambioRastreo {
  if (superado) return { nivel: Math.max(0, nivel - RASTREO_BAJA_RETO), localizado: false };
  const nuevo = nivel + fallosNuevos;
  // Al volver a entrar se empieza sin rastro: quien va justo no arrastra el castigo.
  return nuevo >= RASTREO_MAX ? { nivel: 0, localizado: true } : { nivel: nuevo, localizado: false };
}
