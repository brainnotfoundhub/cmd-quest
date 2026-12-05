// Progreso del alumno guardado en el navegador (F4, sin cuentas). En la F5 pasa a Firestore
// (GDD 17); aquí se guarda en localStorage con la clave `cmdq:local:progreso` (GDD 18).

import { rangoDe } from './rangos';

export interface RetoSuperado {
  xp: number;
  fallos: number;
  pistas: number;
  /** Tiempo de trabajo hasta superarlo (ms). Falta en lo guardado antes de las estadísticas. */
  ms?: number;
}

/** Estadística de un paso del tutorial (la primera vez que se completa). */
export interface PasoTutorialHecho {
  fallos: number;
  ms: number;
}

export interface ProgresoMision {
  tutorialHecho: boolean;
  retos: Record<string, RetoSuperado>;
  completada: boolean;
  estrellas: number;
  /** Pasos del tutorial: id → fallos y tiempo (estadísticas del profesor). */
  pasos?: Record<string, PasoTutorialHecho>;
}

export interface Progreso {
  version: 1;
  misiones: Record<string, ProgresoMision>;
  /** Logros conseguidos: id → fecha (ms desde 1970). GDD 5.4. */
  logros?: Record<string, number>;
  /** Mejor nivel alcanzado en la Prueba (0..5), lo ve el alumno (F8). */
  mejorNivelPrueba?: number;
  /** Intento de la Prueba sin terminar, para retomarlo en otro PC (GDD 12.1). */
  pruebaEnCurso?: PruebaEnCurso | null;
}

export interface PruebaEnCurso {
  intento: string;
  inicio: number;
  tareasCompletadas: string[];
  reinicios: number;
  /** Entradas de historial ya guardadas (máximo 500 por intento). */
  historial: number;
}

const CLAVE = 'cmdq:local:progreso';

export function progresoVacio(): Progreso {
  return { version: 1, misiones: {}, logros: {}, mejorNivelPrueba: 0, pruebaEnCurso: null };
}

export function cargarProgreso(almacen: Pick<Storage, 'getItem'> | null = almacenLocal()): Progreso {
  try {
    const texto = almacen?.getItem(CLAVE);
    if (!texto) return progresoVacio();
    const p = JSON.parse(texto) as Progreso;
    return p?.version === 1 && p.misiones ? p : progresoVacio();
  } catch {
    return progresoVacio();
  }
}

export function guardarProgreso(p: Progreso, almacen: Pick<Storage, 'setItem'> | null = almacenLocal()): void {
  try {
    almacen?.setItem(CLAVE, JSON.stringify(p));
  } catch {
    // Sin espacio o almacenamiento bloqueado: el progreso se pierde al recargar.
  }
}

function almacenLocal(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

export function progresoDe(p: Progreso, id: string): ProgresoMision {
  return p.misiones[id] ?? { tutorialHecho: false, retos: {}, completada: false, estrellas: 0 };
}

export function xpMision(m: ProgresoMision): number {
  return Object.values(m.retos).reduce((s, r) => s + r.xp, 0);
}

export function xpTotal(p: Progreso): number {
  return Object.values(p.misiones).reduce((s, m) => s + xpMision(m), 0);
}

/** Nombre del rango por misiones completadas (GDD 5.3). */
export function rango(p: Progreso, numeroDe: (id: string) => number): string {
  return rangoDe(p, numeroDe).nombre;
}
