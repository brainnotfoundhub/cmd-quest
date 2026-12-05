// Rangos temáticos (GDD 5.3): se ganan por misiones completadas, no por XP. Neo, con la Prueba.

import type { Progreso } from './progreso';

/** Nivel de la Prueba que da el rango Neo (GDD 5.3, ajustable). */
export const NIVEL_NEO = 5;

export interface Rango {
  id: 'novato' | 'despierto' | 'aprendiz' | 'operador' | 'hacker' | 'oraculo' | 'neo';
  nombre: string;
  /** Misión que hay que completar para conseguirlo (0: desde el inicio; null: la Prueba). */
  mision: number | null;
  como: string;
}

export const RANGOS: readonly Rango[] = [
  { id: 'novato', nombre: 'Novato', mision: 0, como: 'Rango de inicio.' },
  { id: 'despierto', nombre: 'Despierto', mision: 2, como: 'Completa la misión 2.' },
  { id: 'aprendiz', nombre: 'Aprendiz', mision: 5, como: 'Completa la misión 5.' },
  { id: 'operador', nombre: 'Operador', mision: 8, como: 'Completa la misión 8.' },
  { id: 'hacker', nombre: 'Hacker', mision: 10, como: 'Completa la misión 10.' },
  { id: 'oraculo', nombre: 'Oráculo', mision: 13, como: 'Completa la misión 13.' },
  { id: 'neo', nombre: 'Neo', mision: null, como: `Llega al nivel ${NIVEL_NEO} de la Prueba.` },
];

/** Rango actual: el más alto conseguido. */
export function rangoDe(p: Progreso, numeroDe: (id: string) => number): Rango {
  if ((p.mejorNivelPrueba ?? 0) >= NIVEL_NEO) return RANGOS[RANGOS.length - 1];
  const hechas = new Set(
    Object.entries(p.misiones)
      .filter(([, m]) => m.completada)
      .map(([id]) => numeroDe(id)),
  );
  let actual = RANGOS[0];
  for (const r of RANGOS) if (r.mision !== null && (r.mision === 0 || hechas.has(r.mision))) actual = r;
  return actual;
}

/** ¿Tiene ya ese rango (o uno superior)? */
export function tieneRango(actual: Rango, r: Rango): boolean {
  return RANGOS.indexOf(actual) >= RANGOS.indexOf(r);
}
