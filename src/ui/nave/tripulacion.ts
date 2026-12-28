// Estilo «La nave»: quién de la tripulación acompaña cada misión y dónde está cada misión en el
// mapa de la Matrix del monitor. Solo ambientación: no cambia reglas ni contenido de las misiones.

import type { IdAvatar } from '../avatar/personajes';
import { HISTORIA, PERSONAJES } from './historia';

export interface Tripulante {
  nombre: string;
  papel: string;
  avatar: IdAvatar;
  /** Número de la misión en la que aparece por primera vez (1 = desde el principio). */
  desde: number;
}

export const TRIPULACION: Tripulante[] = [
  { nombre: 'Morfeo', papel: 'Capitán', avatar: 'morfeo', desde: 1 },
  { nombre: 'Tanque', papel: 'Operador · te guía', avatar: 'tanque', desde: 1 },
  { nombre: 'Switch', papel: 'Tripulante', avatar: 'switch', desde: 3 },
  { nombre: 'Apoc', papel: 'Tripulante', avatar: 'apoc', desde: 4 },
  { nombre: 'Mouse', papel: 'Programador', avatar: 'mouse', desde: 5 },
  { nombre: 'Trinity', papel: 'Infiltración', avatar: 'trinity', desde: 6 },
  { nombre: 'Cypher', papel: 'Tripulante', avatar: 'cypher', desde: 11 },
];

/** Contacto de cada misión: quien la presenta en su escena (si no hay escena, Tanque). */
export const contactoDe = (numero: number) => {
  const l = HISTORIA[numero]?.inicio;
  return PERSONAJES[l?.[l.length - 1]?.quien ?? 'tanque'].nombre;
};

/** Puntos del mapa en % del monitor (x, y). Si hay más misiones que puntos, siguen en rejilla. */
const PUNTOS: [number, number][] = [
  [6, 14], [18, 28], [6, 42], [18, 56], [6, 70], [20, 84], [48, 76],
  [58, 62], [40, 48], [56, 34], [40, 20], [66, 22], [68, 53], [88, 86],
];

export function puntoMapa(i: number): [number, number] {
  if (i < PUNTOS.length) return PUNTOS[i];
  const j = i - PUNTOS.length;
  return [10 + (j % 6) * 15, 10 + Math.floor(j / 6) * 12];
}
