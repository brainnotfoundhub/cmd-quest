// Autocompletado con Tab (GDD 7.2): órdenes en la primera palabra y nombres de ficheros y
// carpetas en cualquier palabra. Pulsar Tab otra vez pasa al siguiente candidato.

import { COMANDOS_INTERNOS } from '../../engine/commands';
import type { Shell } from '../../engine';

const ORDENES = [...new Set(COMANDOS_INTERNOS.flatMap((c) => c.nombres))].sort();

export interface Completado {
  /** Texto de la línea antes de la palabra que se completa. */
  antes: string;
  candidatos: string[];
  indice: number;
}

/** Busca candidatos para la última palabra de `linea`. `null` si no hay ninguno. */
export function completar(linea: string, shell: Shell): Completado | null {
  // Inicio de la última palabra, respetando comillas.
  let inicio = 0;
  let comillas = false;
  for (let i = 0; i < linea.length; i++) {
    const c = linea[i];
    if (c === '"') comillas = !comillas;
    else if (!comillas && (c === ' ' || c === '\t' || c === '>' || c === '<' || c === '|')) inicio = i + 1;
  }
  const antes = linea.slice(0, inicio);
  const palabra = linea.slice(inicio).replace(/"/g, '');
  const primera = antes.trim() === '';

  const barra = palabra.lastIndexOf('\\');
  const carpetaEscrita = barra >= 0 ? palabra.slice(0, barra + 1) : /^[A-Za-z]:/.test(palabra) ? palabra.slice(0, 2) : '';
  const prefijo = palabra.slice(carpetaEscrita.length).toLowerCase();

  const candidatos: string[] = [];
  if (primera && carpetaEscrita === '') {
    for (const o of ORDENES) if (o.startsWith(prefijo) && prefijo !== '') candidatos.push(o);
  }
  const r = shell.resolver(carpetaEscrita === '' ? '.' : carpetaEscrita);
  const carpeta = r.ok ? shell.vfs.buscar(r.ruta) : null;
  if (carpeta?.tipo === 'carpeta') {
    for (const n of shell.vfs.listar(carpeta)) {
      if (n.attrs.h || !n.nombre.toLowerCase().startsWith(prefijo)) continue;
      const completo = carpetaEscrita + n.nombre;
      candidatos.push(/[ &]/.test(completo) ? `"${completo}"` : completo);
    }
  }
  return candidatos.length ? { antes, candidatos, indice: 0 } : null;
}
