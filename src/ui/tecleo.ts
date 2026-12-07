// Lógica del texto que aparece poco a poco en el bocadillo del Tutor (sin DOM, para probarla).
import type { TutorialStep } from '../content/missions/types';

/** Caracteres por segundo: rápido de leer, pero se nota que «habla». */
export const VELOCIDAD_TECLEO = 110;

/** Cuántos caracteres de cada trozo se ven cuando ya se han mostrado `n` en total. */
export function repartir(longitudes: readonly number[], n: number): number[] {
  let quedan = Math.max(0, Math.floor(n));
  return longitudes.map((l) => {
    const v = Math.min(l, quedan);
    quedan -= v;
    return v;
  });
}

/** Caracteres que se ven tras `ms` milisegundos. */
export function caracteresEn(ms: number, velocidad = VELOCIDAD_TECLEO): number {
  return Math.floor((Math.max(0, ms) * velocidad) / 1000);
}

const MAX_TITULO = 24;

/** Nombre corto del paso en la lista del panel. */
export function tituloPaso(p: TutorialStep): string {
  if (p.titulo) return p.titulo;
  const c = p.comandoSugerido;
  if (!c) return 'Práctica';
  return c.length <= MAX_TITULO ? c : `${c.slice(0, MAX_TITULO - 1).trimEnd()}…`;
}
