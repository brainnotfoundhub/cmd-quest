// Chuleta de comandos: qué fichas ve el alumno y búsqueda.

import { COMANDOS, type FichaComando } from '../content/comandos';
import { MISIONES } from '../content/missions';
import { misionAccesible } from './acceso';
import type { Progreso } from './progreso';

/**
 * Misión hasta la que se ven los comandos: la última completada o la que toca ahora
 * (la primera abierta sin completar), lo que sea mayor. `todas` (profesor) ve todas.
 */
export function nivelChuleta(progreso: Progreso, desbloqueadoHasta: number, todas: boolean): number {
  if (todas) return MISIONES.length;
  let nivel = 0;
  for (const m of MISIONES) {
    const hecha = progreso.misiones[m.id]?.completada === true;
    if (hecha || misionAccesible(m.numero, desbloqueadoHasta, progreso) === 'ok') nivel = Math.max(nivel, m.numero);
    if (!hecha) break;
  }
  return nivel;
}

/** La ficha con solo las opciones aprendidas hasta `nivel`; null si el comando aún no toca. */
export function fichaHasta(f: FichaComando, nivel: number): FichaComando | null {
  if (f.mision > nivel) return null;
  return f.opciones ? { ...f, opciones: f.opciones.filter((o) => (o.mision ?? f.mision) <= nivel) } : f;
}

export const normalizar = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');

function textoDe(f: FichaComando): string {
  return normalizar(
    [f.nombre, ...(f.alias ?? []), f.resumen, f.paraQue, ...f.sintaxis, ...(f.opciones ?? []).flatMap((o) => [o.o, o.d]), ...(f.ejemplos ?? []).flat()].join(
      '\n',
    ),
  );
}

/** Fichas visibles hasta `nivel` que contienen todas las palabras de `consulta`. */
export function buscarComandos(consulta: string, nivel: number, fichas: readonly FichaComando[] = COMANDOS): FichaComando[] {
  const palabras = normalizar(consulta).split(/\s+/).filter(Boolean);
  return fichas.flatMap((f) => {
    const v = fichaHasta(f, nivel);
    if (!v) return [];
    const texto = textoDe(v);
    return palabras.every((p) => texto.includes(p)) ? [v] : [];
  });
}
