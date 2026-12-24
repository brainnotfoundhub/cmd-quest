// Estado de un script .bat en ejecución (GDD 9).

import type { RutaAbs } from '../path/rutas';

export interface MarcoBatch {
  ruta: RutaAbs;
  lineas: string[];
  /** Línea siguiente a ejecutar. */
  pc: number;
  /** %0 a %9. %0 es el nombre tal como se escribió (capturado). */
  params: string[];
  /** El script (o la subrutina de `call :etiqueta`) ha terminado. */
  fin: boolean;
  /** Cuántos `goto` ha hecho (un `goto` dentro de un `for` lo corta; los del .bat llamado no cuentan). */
  saltos?: number;
}

/** Índice de la línea de la etiqueta `:nombre`, o -1. Sin distinguir mayúsculas. */
export function buscarEtiqueta(lineas: string[], nombre: string): number {
  const buscada = nombre.replace(/^:/, '').toLowerCase();
  return lineas.findIndex((l) => {
    const m = /^[ \t]*:([^ \t:+=;,]+)/.exec(l);
    return m !== null && m[1].toLowerCase() === buscada;
  });
}

/** Separa los argumentos de un script conservando las comillas (`%2` = `"dos con espacios"`). */
export function argumentosConComillas(texto: string): string[] {
  return texto.match(/"[^"]*"?|[^\s"]+(?:"[^"]*"?[^\s"]*)*/g) ?? [];
}
