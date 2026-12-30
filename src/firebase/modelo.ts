// Documentos de Firestore (GDD 17.1) y su conversión al modelo del juego. Sin dependencias
// de Firebase para poder probarlo sin red.

import { EMAIL_DOMAIN } from '../config';
import type { Progreso, ProgresoMision, PruebaEnCurso } from '../game/progreso';
import { type ConfigVigilancia, VIGILANCIA_INICIAL } from '../game/vigilancia';

/** `tester`: juega igual que un alumno, pero no sale en el ranking ni cuenta en las medias. */
export type Rol = 'alumno' | 'profesor' | 'tester';
export const ROLES: readonly Rol[] = ['alumno', 'tester', 'profesor'];

export interface UsuarioDoc {
  usuario: string;
  nombre: string;
  apellidos: string;
  alias: string;
  rol: Rol;
  activo: boolean;
  esInicial?: boolean;
  /** Timestamp de Firestore. Cambia al resetear la cuenta: ver `creacionDe`. */
  creadoEn?: unknown;
}

/** Fecha de creación (ms) de una cuenta, que identifica a qué «vida» pertenece un progreso. 0: no consta. */
export function creacionDe(u: Pick<UsuarioDoc, 'creadoEn'> | undefined): number {
  return fecha(u?.creadoEn);
}

export interface ConfigGlobal {
  desbloqueadoHasta: number;
  rankingActivo: boolean;
  /** Cuántos puestos del ranking ven los alumnos; 0 = todos. Los profesores lo ven entero. */
  rankingTop: number;
  /** Misiones cuyo reto extra no ven los alumnos. Vacío: todos activos. */
  extrasDesactivados: number[];
  /** Aviso al profesor de quién deja la ventana del juego. */
  vigilancia: ConfigVigilancia;
}

/** Puestos del ranking que ven los alumnos si el profesor no lo cambia. */
export const RANKING_TOP_INICIAL = 10;
/** Opciones del panel del profesor (0 = todos). Las reglas aceptan de 0 a 100. */
export const OPCIONES_RANKING_TOP = [3, 5, 10, 15, 20, 30, 0] as const;

export const CONFIG_INICIAL: ConfigGlobal = {
  desbloqueadoHasta: 1,
  rankingActivo: false,
  rankingTop: RANKING_TOP_INICIAL,
  extrasDesactivados: [],
  vigilancia: VIGILANCIA_INICIAL,
};

interface RetoDoc {
  xp: number;
  errores: number;
  pistas: number;
  ms?: number;
}

interface MisionDoc {
  tutorialHecho: boolean;
  retos: Record<string, RetoDoc>;
  completada: boolean;
  estrellas: number;
  erroresTotales: number;
  pistasTotales: number;
  /** Pasos del tutorial: id → { f: fallos, ms } (claves cortas: ocupa poco). */
  pasos?: Record<string, { f: number; ms: number }>;
}

export interface ProgresoDoc {
  misiones: Record<string, MisionDoc>;
  xpTotal: number;
  rango: string;
  /** id → fecha en ms (GDD 17.1 habla de timestamp; un número es más simple de fusionar). */
  logros?: Record<string, number>;
  mejorNivelPrueba?: number;
  pruebaEnCurso?: PruebaEnCurso | null;
}

/** `usuario` válido: minúsculas, dígitos, `.`, `_` y `-`; de 3 a 20 caracteres (GDD 3). */
export const PATRON_USUARIO = /^[a-z0-9._-]{3,20}$/;

/** Email interno de Firebase Auth: el alumno nunca lo ve. */
export function emailDe(usuario: string): string {
  return `${usuario.trim().toLowerCase()}@${EMAIL_DOMAIN}`;
}

/** Alias por defecto: nombre + inicial del apellido (GDD 15.1), de 2 a 16 caracteres. */
export function aliasPorDefecto(nombre: string, apellidos: string): string {
  const a = (nombre.trim() + (apellidos.trim()[0] ?? '')).replace(/\s+/g, '');
  return a.slice(0, 16).padEnd(2, '_');
}

const num = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) ? x : 0);

export function progresoDesdeDoc(d: Partial<ProgresoDoc> | undefined): Progreso {
  const misiones: Progreso['misiones'] = {};
  for (const [id, m] of Object.entries(d?.misiones ?? {})) {
    const retos: ProgresoMision['retos'] = {};
    for (const [rid, r] of Object.entries(m?.retos ?? {})) {
      retos[rid] = { xp: num(r?.xp), fallos: num(r?.errores), pistas: num(r?.pistas) };
      if (typeof r?.ms === 'number') retos[rid].ms = num(r.ms);
    }
    misiones[id] = { tutorialHecho: m?.tutorialHecho === true, retos, completada: m?.completada === true, estrellas: num(m?.estrellas) };
    if (m?.pasos && typeof m.pasos === 'object') {
      const pasos: NonNullable<ProgresoMision['pasos']> = {};
      for (const [pid, x] of Object.entries(m.pasos)) pasos[pid] = { fallos: num(x?.f), ms: num(x?.ms) };
      misiones[id].pasos = pasos;
    }
  }
  const logros: Record<string, number> = {};
  for (const [id, t] of Object.entries(d?.logros ?? {})) logros[id] = fecha(t);
  const e = d?.pruebaEnCurso;
  const pruebaEnCurso: PruebaEnCurso | null =
    e && typeof e.intento === 'string'
      ? {
          intento: e.intento,
          inicio: num(e.inicio),
          tareasCompletadas: Array.isArray(e.tareasCompletadas) ? e.tareasCompletadas.filter((x) => typeof x === 'string') : [],
          reinicios: num(e.reinicios),
          historial: num(e.historial),
        }
      : null;
  return { version: 1, misiones, logros, mejorNivelPrueba: num(d?.mejorNivelPrueba), pruebaEnCurso };
}

/** Número o Timestamp de Firestore (si alguien lo escribe a mano en la consola). */
function fecha(t: unknown): number {
  if (typeof t === 'number') return num(t);
  const ms = (t as { toMillis?: () => number } | null)?.toMillis?.();
  return typeof ms === 'number' ? ms : 0;
}

export function progresoADoc(p: Progreso, rango: string): ProgresoDoc {
  const misiones: Record<string, MisionDoc> = {};
  let xpTotal = 0;
  for (const [id, m] of Object.entries(p.misiones)) {
    const retos: Record<string, RetoDoc> = {};
    let erroresTotales = 0;
    let pistasTotales = 0;
    for (const [rid, r] of Object.entries(m.retos)) {
      retos[rid] = { xp: r.xp, errores: r.fallos, pistas: r.pistas };
      if (r.ms !== undefined) retos[rid].ms = Math.round(r.ms);
      xpTotal += r.xp;
      erroresTotales += r.fallos;
      pistasTotales += r.pistas;
    }
    misiones[id] = { tutorialHecho: m.tutorialHecho, retos, completada: m.completada, estrellas: m.estrellas, erroresTotales, pistasTotales };
    if (m.pasos) {
      const pasos: Record<string, { f: number; ms: number }> = {};
      for (const [pid, x] of Object.entries(m.pasos)) pasos[pid] = { f: x.fallos, ms: Math.round(x.ms) };
      misiones[id].pasos = pasos;
    }
  }
  return { misiones, xpTotal, rango, logros: { ...p.logros }, mejorNivelPrueba: p.mejorNivelPrueba ?? 0, pruebaEnCurso: p.pruebaEnCurso ?? null };
}
