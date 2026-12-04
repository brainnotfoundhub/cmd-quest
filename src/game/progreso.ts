// Progreso del alumno guardado en el navegador (F4, sin cuentas). En la F5 pasa a Firestore
// (GDD 17); aquí se guarda en localStorage con la clave `cmdq:local:progreso` (GDD 18).

export interface RetoSuperado {
  xp: number;
  fallos: number;
  pistas: number;
}

export interface ProgresoMision {
  tutorialHecho: boolean;
  retos: Record<string, RetoSuperado>;
  completada: boolean;
  estrellas: number;
}

export interface Progreso {
  version: 1;
  misiones: Record<string, ProgresoMision>;
}

const CLAVE = 'cmdq:local:progreso';

export function progresoVacio(): Progreso {
  return { version: 1, misiones: {} };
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

/** Rango por misiones completadas (GDD 5.3). Neo llega con la Prueba (F8). */
export function rango(p: Progreso, numeroDe: (id: string) => number): string {
  const hechas = Object.entries(p.misiones).filter(([, m]) => m.completada).map(([id]) => numeroDe(id));
  const max = (n: number) => hechas.includes(n);
  if (max(12)) return 'Oráculo';
  if (max(10)) return 'Hacker';
  if (max(8)) return 'Operador';
  if (max(5)) return 'Aprendiz';
  if (max(2)) return 'Despierto';
  return 'Novato';
}
