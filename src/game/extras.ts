// Retos extra (uno por misión, opcionales): cuándo se ven, cuáles están hechos y su logro.
//
// Se guardan entre los retos de su misión con el id `<misión>-extra` y 0 XP: así no cambian el
// ranking, y una versión de la web que no los conozca no los borra al guardar el progreso.

import type { Acceso } from './acceso';
import { type Progreso, type ProgresoMision, progresoDe } from './progreso';

export const idExtra = (misionId: string) => `${misionId}-extra`;
export const esExtra = (retoId: string) => retoId.endsWith('-extra');

/** ¿Lo tiene activo el profesor? Sin configuración (modo local), siempre. */
export function extraActivo(config: { extrasDesactivados: readonly number[] } | null, numero: number): boolean {
  return !config?.extrasDesactivados.includes(numero);
}

/**
 * ¿Ve el alumno la estrella del extra y puede entrar? Solo con la misión completada (antes no sale
 * ni apagada), si puede entrar en ella y el profesor no ha desactivado su extra.
 */
export function extraVisible(o: { acceso: Acceso; activo: boolean; mision: ProgresoMision }): boolean {
  return o.acceso === 'ok' && o.activo && o.mision.completada;
}

export function extraHecho(p: Progreso | undefined, misionId: string): boolean {
  return p?.misiones[misionId]?.retos[idExtra(misionId)] !== undefined;
}

export function contarExtras(p: Progreso | undefined): number {
  return Object.keys(p?.misiones ?? {}).filter((id) => extraHecho(p, id)).length;
}

/** Anota un extra superado. Cuenta la primera vez (repetirlo no cambia las estadísticas). */
export function conExtraHecho(m: ProgresoMision, misionId: string, dato: { fallos: number; ms: number }): ProgresoMision {
  const id = idExtra(misionId);
  return m.retos[id] ? m : { ...m, retos: { ...m.retos, [id]: { xp: 0, fallos: dato.fallos, pistas: 0, ms: dato.ms } } };
}

/** Logro por tener los extras de todas las misiones, contando el que se acaba de superar. */
export function logrosDeExtras(p: Progreso, misiones: readonly string[], recien: string): 'todos_extras'[] {
  return misiones.every((id) => id === recien || progresoDe(p, id).retos[idExtra(id)]) ? ['todos_extras'] : [];
}
