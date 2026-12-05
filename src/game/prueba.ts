// La Prueba final (GDD 12): calificación, nivel alcanzado e intentos.

import { BASE_PRUEBA, TAREAS_PRUEBA } from '../content/prueba';
import { NUMERO_PRUEBA } from '../content/missions';
import type { TareaPrueba } from '../content/missions/types';
import { Shell, Vfs, politicaDeMision, rutaAbsoluta } from '../engine';

/** Peso de cada tarea según su nivel (GDD 12.5: ajustable tras el piloto). */
export const PESOS_NIVEL: Record<TareaPrueba['nivel'], number> = { 1: 1, 2: 2, 3: 3, 4: 4, 5: 5 };

export const PUNTOS_MAXIMOS = TAREAS_PRUEBA.reduce((s, t) => s + PESOS_NIVEL[t.nivel], 0);

/** Entradas del historial de comandos por intento (GDD 12.2). */
export const MAX_HISTORIAL = 500;

export type EstadoIntento = 'en_curso' | 'finalizado' | 'abandonado';

export interface EntradaHistorial {
  /** ms desde 1970 */
  t: number;
  tarea: string;
  cmd: string;
  ok: boolean;
}

export interface IntentoPrueba {
  id: string;
  inicio: number;
  fin: number | null;
  estado: EstadoIntento;
  tareaActual: string;
  tareasCompletadas: string[];
  nivelAlcanzado: number;
  puntos: number;
  nota: number;
  historial: EntradaHistorial[];
  /** Veces que se pulsó "Reiniciar tarea" (se registra, GDD 12.1). */
  reinicios: number;
}

export function puntos(completadas: readonly string[]): number {
  return TAREAS_PRUEBA.filter((t) => completadas.includes(t.id)).reduce((s, t) => s + PESOS_NIVEL[t.nivel], 0);
}

/** nota = round(puntos / PUNTOS_MAXIMOS × 10, 1) (GDD 12.2). */
export function nota(completadas: readonly string[]): number {
  return Math.round((puntos(completadas) / PUNTOS_MAXIMOS) * 100) / 10;
}

/** Niveles completos (0 a 5): lo único que ve el alumno. */
export function nivelAlcanzado(completadas: readonly string[]): number {
  let n = 0;
  for (const nivel of [1, 2, 3, 4, 5] as const) {
    if (TAREAS_PRUEBA.filter((t) => t.nivel === nivel).every((t) => completadas.includes(t.id))) n = nivel;
    else break;
  }
  return n;
}

/** Las tareas van en orden: la actual es la primera sin completar (null si están todas). */
export function siguienteTarea(completadas: readonly string[]): TareaPrueba | null {
  return TAREAS_PRUEBA.find((t) => !completadas.includes(t.id)) ?? null;
}

export function nuevoIntento(id: string, ahora: number): IntentoPrueba {
  return {
    id,
    inicio: ahora,
    fin: null,
    estado: 'en_curso',
    tareaActual: TAREAS_PRUEBA[0].id,
    tareasCompletadas: [],
    nivelAlcanzado: 0,
    puntos: 0,
    nota: 0,
    historial: [],
    reinicios: 0,
  };
}

/** Marca una tarea como completada y recalcula puntos, nota y nivel. */
export function completarTarea(i: IntentoPrueba, id: string): IntentoPrueba {
  const tareasCompletadas = i.tareasCompletadas.includes(id) ? i.tareasCompletadas : [...i.tareasCompletadas, id];
  const siguiente = siguienteTarea(tareasCompletadas);
  return {
    ...i,
    tareasCompletadas,
    tareaActual: siguiente?.id ?? id,
    puntos: puntos(tareasCompletadas),
    nota: nota(tareasCompletadas),
    nivelAlcanzado: nivelAlcanzado(tareasCompletadas),
    ...(siguiente ? {} : { estado: 'finalizado' as const, fin: Date.now() }),
  };
}

export function anotar(i: IntentoPrueba, e: EntradaHistorial): IntentoPrueba {
  return i.historial.length >= MAX_HISTORIAL ? i : { ...i, historial: [...i.historial, e] };
}

/**
 * Escenario de una tarea: base de la Prueba + su `setup`. Todos los comandos disponibles.
 * `esperar`: los tests pasan una espera instantánea (`ping`, `systeminfo`).
 */
export function escenarioTarea(t: TareaPrueba, esperar?: (ms: number) => Promise<void>): Shell {
  const vfs = new Vfs(BASE_PRUEBA);
  if (t.setup) vfs.aplicarSemilla(t.setup);
  if (!vfs.esCarpeta(rutaAbsoluta(t.cwd))) vfs.crearCarpeta(rutaAbsoluta(t.cwd), true);
  const shell = new Shell({ vfs, cwdInicial: t.cwd, politica: politicaDeMision(NUMERO_PRUEBA), esperar });
  if (t.promptInicial) shell.formatoPrompt = t.promptInicial;
  return shell;
}

/** Duración legible de un intento. */
export function duracion(i: Pick<IntentoPrueba, 'inicio' | 'fin'>, ahora = Date.now()): string {
  const min = Math.round(((i.fin ?? ahora) - i.inicio) / 60000);
  return min < 60 ? `${min} min` : `${Math.floor(min / 60)} h ${min % 60} min`;
}

/** Intento leído de Firestore (o del navegador), con valores por defecto si falta algo. */
export function intentoDesdeDoc(id: string, d: Record<string, unknown>): IntentoPrueba {
  const n = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) ? x : 0);
  const estado = d.estado === 'finalizado' || d.estado === 'abandonado' ? d.estado : 'en_curso';
  return {
    id,
    inicio: n(d.inicio),
    fin: typeof d.fin === 'number' ? d.fin : null,
    estado,
    tareaActual: typeof d.tareaActual === 'string' ? d.tareaActual : TAREAS_PRUEBA[0].id,
    tareasCompletadas: Array.isArray(d.tareasCompletadas) ? d.tareasCompletadas.filter((x): x is string => typeof x === 'string') : [],
    nivelAlcanzado: n(d.nivelAlcanzado),
    puntos: n(d.puntos),
    nota: n(d.nota),
    historial: Array.isArray(d.historial) ? (d.historial as EntradaHistorial[]).slice().sort((a, b) => a.t - b.t) : [],
    reinicios: n(d.reinicios),
  };
}
