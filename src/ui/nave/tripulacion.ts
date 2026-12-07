// Estilo «La nave»: quién de la tripulación acompaña cada misión y dónde está cada misión en el
// mapa de la Matrix del monitor. Solo ambientación: no cambia reglas ni contenido de las misiones.

import { TUTOR_NAME } from '../../config';
import type { IdAvatar } from '../avatar/variantes';

export interface Tripulante {
  nombre: string;
  papel: string;
  avatar: IdAvatar;
  /** Número de la misión en la que aparece por primera vez (0 = desde el principio). */
  desde: number;
}

export const TRIPULACION: Tripulante[] = [
  { nombre: TUTOR_NAME, papel: 'Operador · te guía', avatar: 'barba', desde: 0 },
  { nombre: 'Trinity', papel: 'En la Matrix', avatar: 'melena', desde: 6 },
  { nombre: 'Niobe', papel: 'Capitana', avatar: 'pelo-corto', desde: 8 },
  { nombre: 'Morfeo', papel: 'Capitán', avatar: 'mono', desde: 10 },
  { nombre: 'Switch', papel: 'Tripulante', avatar: 'pelo-corto', desde: 10 },
];

/** Contacto principal de cada misión (los que salen en su historia; si no, el Tutor). */
const CONTACTO: Record<number, string> = { 6: 'Trinity', 8: 'Niobe', 10: 'Morfeo', 12: 'Switch', 13: 'Trinity' };
export const contactoDe = (numero: number) => CONTACTO[numero] ?? TUTOR_NAME;

/** Puntos del mapa en % del monitor (x, y). Si hay más misiones que puntos, siguen en rejilla. */
const PUNTOS: [number, number][] = [
  [6, 14], [18, 28], [6, 42], [18, 56], [6, 70], [20, 84], [48, 76],
  [58, 62], [40, 48], [56, 34], [44, 20], [70, 22], [70, 48], [88, 86],
];

export function puntoMapa(i: number): [number, number] {
  if (i < PUNTOS.length) return PUNTOS[i];
  const j = i - PUNTOS.length;
  return [10 + (j % 6) * 15, 10 + Math.floor(j / 6) * 12];
}
