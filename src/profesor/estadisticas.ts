// Cifras del panel del profesor (GDD 15) a partir del progreso de cada alumno. Sin Firebase.

import { MISIONES } from '../content/missions';
import { EXTRAS } from '../content/missions/extras';
import { contarExtras, esExtra, extraHecho } from '../game/extras';
import { type Progreso, type ProgresoMision, xpTotal } from '../game/progreso';
import { rangoDe } from '../game/rangos';

/** Retos normales de una misión: los extra no cuentan en errores, tiempos ni medias. */
const retosNormales = (retos: ProgresoMision['retos'] | undefined) =>
  Object.entries(retos ?? {})
    .filter(([id]) => !esExtra(id))
    .map(([, r]) => r);

const numeroDe = (id: string) => MISIONES.find((m) => m.id === id)?.numero ?? 0;

export interface CifrasAlumno {
  xp: number;
  rango: string;
  completadas: number;
  estrellas: number;
  /** Estrellas extra (una por reto extra superado), aparte de las normales. */
  extras: number;
  errores: number;
  pistas: number;
}

export function cifrasAlumno(p: Progreso | undefined): CifrasAlumno {
  if (!p) return { xp: 0, rango: 'Novato', completadas: 0, estrellas: 0, extras: 0, errores: 0, pistas: 0 };
  const misiones = Object.values(p.misiones);
  const retos = misiones.flatMap((m) => retosNormales(m.retos));
  return {
    xp: xpTotal(p),
    rango: rangoDe(p, numeroDe).nombre,
    completadas: misiones.filter((m) => m.completada).length,
    estrellas: misiones.reduce((s, m) => s + m.estrellas, 0),
    extras: contarExtras(p),
    errores: retos.reduce((s, r) => s + r.fallos, 0),
    pistas: retos.reduce((s, r) => s + r.pistas, 0),
  };
}

export interface DetalleMision {
  numero: number;
  titulo: string;
  completada: boolean;
  estrellas: number;
  extra: boolean;
  retosHechos: number;
  retos: number;
  xp: number;
  errores: number;
  pistas: number;
  tutorialHecho: boolean;
}

/** Detalle por misión de un alumno (GDD 15, pestaña Progreso). */
export function detalleAlumno(p: Progreso | undefined): DetalleMision[] {
  return MISIONES.map((m) => {
    const pm = p?.misiones[m.id];
    const hechos = m.retos.map((r) => pm?.retos[r.id]).filter((x) => x !== undefined);
    return {
      numero: m.numero,
      titulo: m.titulo,
      completada: pm?.completada ?? false,
      estrellas: pm?.estrellas ?? 0,
      extra: extraHecho(p, m.id),
      retosHechos: hechos.length,
      retos: m.retos.length,
      xp: hechos.reduce((s, r) => s + r.xp, 0),
      errores: hechos.reduce((s, r) => s + r.fallos, 0),
      pistas: hechos.reduce((s, r) => s + r.pistas, 0),
      tutorialHecho: pm?.tutorialHecho ?? false,
    };
  });
}

/** Cuántos alumnos han completado cada misión (sección Misiones). */
export function completadasPorMision(progresos: (Progreso | undefined)[]): Record<number, number> {
  const r: Record<number, number> = {};
  for (const m of MISIONES) r[m.numero] = progresos.filter((p) => p?.misiones[m.id]?.completada).length;
  return r;
}

/** Cuántos alumnos han superado el reto extra de cada misión. */
export function extrasPorMision(progresos: (Progreso | undefined)[]): Record<number, number> {
  return Object.fromEntries(MISIONES.map((m) => [m.numero, progresos.filter((p) => extraHecho(p, m.id)).length]));
}

/** Ranking (GDD 14): XP descendente; empate por misiones completadas y después por alias. */
export function ordenarRanking<T extends { xp: number; misionesCompletadas: number; alias: string }>(filas: T[]): T[] {
  return [...filas].sort((a, b) => b.xp - a.xp || b.misionesCompletadas - a.misionesCompletadas || a.alias.localeCompare(b.alias, 'es'));
}

export type TipoRanking = 'misiones' | 'retos' | 'total';
interface FilaMisiones {
  uid: string;
  alias: string;
  xp: number;
  rango: string;
  misionesCompletadas: number;
}
export interface FilaTresRankings extends FilaMisiones {
  xpMisiones: number;
  xpRetos: number;
  superadas: number;
}

/** Una fila por alumno con la XP del ranking elegido en `xp`, ya ordenadas. En el de retos, solo quien tiene alguno. */
export function rankingDe(
  tipo: TipoRanking,
  misiones: readonly FilaMisiones[],
  retos: readonly { uid: string; alias: string; xp: number; superadas: number }[],
): FilaTresRankings[] {
  const filas = new Map<string, FilaTresRankings>();
  for (const m of misiones) filas.set(m.uid, { ...m, xpMisiones: m.xp, xpRetos: 0, superadas: 0 });
  for (const r of retos) {
    const base = filas.get(r.uid) ?? { uid: r.uid, alias: r.alias, xp: 0, rango: 'novato', misionesCompletadas: 0, xpMisiones: 0 };
    filas.set(r.uid, { ...base, xpRetos: r.xp, superadas: r.superadas });
  }
  const todas = [...filas.values()];
  if (tipo === 'misiones') return ordenarRanking(todas.filter((f) => misiones.some((m) => m.uid === f.uid)));
  if (tipo === 'retos') return ordenarRanking(todas.filter((f) => f.xpRetos > 0).map((f) => ({ ...f, xp: f.xpRetos })));
  return ordenarRanking(todas.map((f) => ({ ...f, xp: f.xpMisiones + f.xpRetos })));
}

/**
 * Lo que ve un alumno del ranking ya ordenado: los `top` primeros (0 = todos) y, si su fila
 * se queda fuera, esa fila aparte con su puesto (1 = primero).
 */
export function recortarRanking<T extends { uid: string }>(
  filas: readonly T[],
  top: number,
  uid: string | null,
): { visibles: T[]; propia: { fila: T; puesto: number } | null } {
  if (top <= 0 || filas.length <= top) return { visibles: [...filas], propia: null };
  const visibles = filas.slice(0, top);
  const i = uid === null ? -1 : filas.findIndex((f) => f.uid === uid);
  return { visibles, propia: i >= top ? { fila: filas[i], puesto: i + 1 } : null };
}

// ── Estadísticas (fallos y tiempos) ─────────────────────────────────────────────────────────

/** Media de los valores que hay; null si no hay ninguno. */
export function media(valores: readonly number[]): number | null {
  return valores.length ? valores.reduce((s, v) => s + v, 0) / valores.length : null;
}

/** «45 s», «12 min», «1 h 05 min»; «—» sin dato. */
export function duracion(ms: number | null | undefined): string {
  if (ms === null || ms === undefined) return '—';
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s} s`;
  const min = Math.round(s / 60);
  if (min < 60) return `${min} min`;
  return `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, '0')} min`;
}

export interface CeldaAlumnoMision {
  /** Fallos en el tutorial y en los retos superados. */
  fallos: number;
  pistas: number;
  /** Tiempo de trabajo (tutorial + retos superados); null si no hay datos de tiempo. */
  ms: number | null;
  completada: boolean;
  /** Ha hecho algo en la misión. */
  empezada: boolean;
}

/** Fallos y tiempo de un alumno en una misión. */
export function celdaAlumnoMision(p: Progreso | undefined, misionId: string): CeldaAlumnoMision {
  const pm = p?.misiones[misionId];
  const retos = retosNormales(pm?.retos);
  const pasos = Object.values(pm?.pasos ?? {});
  const tiempos = [...retos.map((r) => r.ms), ...pasos.map((x) => x.ms)].filter((x): x is number => x !== undefined);
  return {
    fallos: retos.reduce((s, r) => s + r.fallos, 0) + pasos.reduce((s, x) => s + x.fallos, 0),
    pistas: retos.reduce((s, r) => s + r.pistas, 0),
    ms: tiempos.length ? tiempos.reduce((s, v) => s + v, 0) : null,
    completada: pm?.completada ?? false,
    empezada: !!pm && (pm.tutorialHecho || retos.length > 0 || pasos.length > 0),
  };
}

export interface FilaEtapa {
  id: string;
  /** «Paso 3 · dir», «Reto 2 · …». */
  nombre: string;
  tipo: 'paso' | 'reto';
  /** Alumnos con dato (hechos). */
  hechos: number;
  fallosMedios: number | null;
  pistasMedias: number | null;
  msMedio: number | null;
}

export interface EstadisticaMision {
  id: string;
  numero: number;
  titulo: string;
  completadas: number;
  alumnos: number;
  /** Medias entre los alumnos que la han completado. */
  fallosMedios: number | null;
  pistasMedias: number | null;
  msMedio: number | null;
  etapas: FilaEtapa[];
}

type MisionDeMapa = (typeof MISIONES)[number];

/** Pasos del tutorial, retos y reto extra de una misión, en orden y con el nombre que se enseña. */
function etapasDe(m: MisionDeMapa, titulosPaso: (pasoId: string) => string): Pick<FilaEtapa, 'id' | 'nombre' | 'tipo'>[] {
  return [
    ...m.tutorial.map((t, k) => ({ id: t.id, nombre: `Paso ${k + 1} · ${titulosPaso(t.id)}`, tipo: 'paso' as const })),
    ...m.retos.map((r, k) => ({ id: r.id, nombre: `Reto ${k + 1} · ${r.titulo}${r.jefe ? ' (jefe)' : ''}`, tipo: 'reto' as const })),
    { id: EXTRAS[m.id].id, nombre: `Extra · ${EXTRAS[m.id].titulo}`, tipo: 'reto' as const },
  ];
}

/** Resumen por misión y desglose por paso del tutorial y por reto. */
export function estadisticasMisiones(progresos: (Progreso | undefined)[], titulosPaso: (pasoId: string) => string): EstadisticaMision[] {
  return MISIONES.map((m) => {
    const celdas = progresos.map((p) => celdaAlumnoMision(p, m.id)).filter((c) => c.completada);
    const etapas = etapasDe(m, titulosPaso).map((x): FilaEtapa => {
      const misiones = progresos.map((p) => p?.misiones[m.id]);
      if (x.tipo === 'paso') {
        const datos = misiones.map((pm) => pm?.pasos?.[x.id]).filter((d) => d !== undefined);
        return { ...x, hechos: datos.length, fallosMedios: media(datos.map((d) => d.fallos)), pistasMedias: null, msMedio: media(datos.map((d) => d.ms)) };
      }
      const datos = misiones.map((pm) => pm?.retos[x.id]).filter((d) => d !== undefined);
      return {
        ...x,
        hechos: datos.length,
        fallosMedios: media(datos.map((d) => d.fallos)),
        pistasMedias: media(datos.map((d) => d.pistas)),
        msMedio: media(datos.map((d) => d.ms).filter((ms) => ms !== undefined)),
      };
    });
    return {
      id: m.id,
      numero: m.numero,
      titulo: m.titulo,
      completadas: celdas.length,
      alumnos: progresos.length,
      fallosMedios: media(celdas.map((c) => c.fallos)),
      pistasMedias: media(celdas.map((c) => c.pistas)),
      msMedio: media(celdas.map((c) => c.ms).filter((x): x is number => x !== null)),
      etapas,
    };
  });
}

export interface EtapaPersona {
  id: string;
  nombre: string;
  tipo: 'paso' | 'reto';
  hecho: boolean;
  /** null si no se ha hecho o se hizo antes de guardarse este dato. */
  fallos: number | null;
  pistas: number | null;
  ms: number | null;
}

export interface MisionPersona extends CeldaAlumnoMision {
  id: string;
  numero: number;
  titulo: string;
  etapas: EtapaPersona[];
}

/** El mismo desglose que `estadisticasMisiones`, con los datos de una sola persona. */
export function desglosePersona(p: Progreso | undefined, titulosPaso: (pasoId: string) => string): MisionPersona[] {
  return MISIONES.map((m) => {
    const pm = p?.misiones[m.id];
    return {
      id: m.id,
      numero: m.numero,
      titulo: m.titulo,
      ...celdaAlumnoMision(p, m.id),
      etapas: etapasDe(m, titulosPaso).map((x) => {
        if (x.tipo === 'paso') {
          const d = pm?.pasos?.[x.id];
          return { ...x, hecho: !!d || (pm?.tutorialHecho ?? false), fallos: d?.fallos ?? null, pistas: null, ms: d?.ms ?? null };
        }
        const d = pm?.retos[x.id];
        return { ...x, hecho: !!d, fallos: d?.fallos ?? null, pistas: d?.pistas ?? null, ms: d?.ms ?? null };
      }),
    };
  });
}
