// Cifras del panel del profesor (GDD 15) a partir del progreso de cada alumno. Sin Firebase.

import { MISIONES } from '../content/missions';
import { type Progreso, xpTotal } from '../game/progreso';
import { rangoDe } from '../game/rangos';

const numeroDe = (id: string) => MISIONES.find((m) => m.id === id)?.numero ?? 0;

export interface CifrasAlumno {
  xp: number;
  rango: string;
  completadas: number;
  estrellas: number;
  errores: number;
  pistas: number;
}

export function cifrasAlumno(p: Progreso | undefined): CifrasAlumno {
  if (!p) return { xp: 0, rango: 'Novato', completadas: 0, estrellas: 0, errores: 0, pistas: 0 };
  const misiones = Object.values(p.misiones);
  const retos = misiones.flatMap((m) => Object.values(m.retos));
  return {
    xp: xpTotal(p),
    rango: rangoDe(p, numeroDe).nombre,
    completadas: misiones.filter((m) => m.completada).length,
    estrellas: misiones.reduce((s, m) => s + m.estrellas, 0),
    errores: retos.reduce((s, r) => s + r.fallos, 0),
    pistas: retos.reduce((s, r) => s + r.pistas, 0),
  };
}

export interface DetalleMision {
  numero: number;
  titulo: string;
  completada: boolean;
  estrellas: number;
  retosHechos: number;
  retos: number;
  xp: number;
  errores: number;
  pistas: number;
  tutorialHecho: boolean;
}

/** Detalle por misión de un alumno (GDD 15, sección Alumnos). */
export function detalleAlumno(p: Progreso | undefined): DetalleMision[] {
  return MISIONES.map((m) => {
    const pm = p?.misiones[m.id];
    const hechos = m.retos.map((r) => pm?.retos[r.id]).filter((x) => x !== undefined);
    return {
      numero: m.numero,
      titulo: m.titulo,
      completada: pm?.completada ?? false,
      estrellas: pm?.estrellas ?? 0,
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

/** Ranking (GDD 14): XP descendente; empate por misiones completadas y después por alias. */
export function ordenarRanking<T extends { xp: number; misionesCompletadas: number; alias: string }>(filas: T[]): T[] {
  return [...filas].sort((a, b) => b.xp - a.xp || b.misionesCompletadas - a.misionesCompletadas || a.alias.localeCompare(b.alias, 'es'));
}
