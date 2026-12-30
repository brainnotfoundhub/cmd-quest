// Alerta roja: reto de clase en directo. Reglas puras: tiempo, objetivo de la clase, XP y logros.
//
// Nadie "cierra" la partida: cualquier navegador que lea la alerta y sus participantes llega al
// mismo resultado, aunque el profesor haya cerrado el panel.

import type { IdLogro } from './logros';

export const XP_ORDEN = 50;
export const XP_NAVE = 25;
export const PORCENTAJE_INICIAL = 70;
export const OPCIONES_PORCENTAJE = [50, 60, 70, 80, 90, 100] as const;
export const OPCIONES_MINUTOS = [2, 3, 4, 5, 7, 10] as const;
/** Al empezar, los avisos van llegando poco a poco: no se decide nada hasta pasado este tiempo. */
export const MARGEN_INICIAL_MS = 20_000;

/** Una alerta ya con la hora del servidor (ms). */
export interface Alerta {
  id: string;
  /** Id del reto en `src/content/alertas.ts`. */
  reto: string;
  inicio: number;
  /** Segundos. */
  duracion: number;
  /** % de los conectados que tiene que cumplir la orden. */
  porcentaje: number;
  /** El profesor la terminó antes de tiempo. */
  cerradaEn: number | null;
  resumen: ResumenAlerta | null;
}

export interface ResumenAlerta {
  conectados: number;
  superados: number;
  salvada: boolean;
}

export interface Participante {
  uid: string;
  /** Los testers juegan, pero no cuentan para la clase. */
  cuenta: boolean;
  entrada: number;
  hechoEn: number | null;
}

export const finDe = (a: Pick<Alerta, 'inicio' | 'duracion' | 'cerradaEn'>) => Math.min(a.inicio + a.duracion * 1000, a.cerradaEn ?? Infinity);
export const enMarcha = (a: Alerta, ahora: number) => ahora < finDe(a);
/** Segundos que quedan, para el reloj. */
export const quedan = (a: Alerta, ahora: number) => Math.max(0, Math.ceil((finDe(a) - ahora) / 1000));
export const reloj = (segundos: number) => `${Math.floor(segundos / 60)}:${String(segundos % 60).padStart(2, '0')}`;

export function objetivoDe(conectados: number, porcentaje: number): number {
  return Math.max(1, Math.ceil((conectados * porcentaje) / 100));
}

export interface EstadoClase {
  conectados: number;
  superados: number;
  objetivo: number;
  /** Una vez salvada, sigue salvada aunque se conecte más gente después. */
  salvada: boolean;
  /** Momento en que se salvó. */
  salvadaEn: number | null;
}

/** Cómo va la clase, solo con los que cuentan. */
export function estadoClase(a: Alerta, participantes: readonly Participante[], ahora: number): EstadoClase {
  const clase = participantes.filter((p) => p.cuenta);
  const entradas = clase.map((p) => p.entrada);
  const hechos = clase.flatMap((p) => (p.hechoEn === null ? [] : [p.hechoEn]));
  const conectados = clase.length;
  const primero = a.inicio + MARGEN_INICIAL_MS;
  // La proporción solo mejora cuando alguien cumple la orden, así que basta mirar esos momentos.
  // Si la alerta acaba antes del margen, se decide al acabar.
  const decidir = Math.min(primero, finDe(a));
  const momentos = [decidir, ...hechos.filter((t) => t > decidir).sort((x, y) => x - y)];
  const salvadaEn = momentos.find((t) => {
    if (t > ahora) return false;
    const n = hechos.filter((h) => h <= t).length;
    return n > 0 && n >= objetivoDe(entradas.filter((e) => e <= t).length, a.porcentaje);
  });
  return { conectados, superados: hechos.length, objetivo: objetivoDe(conectados, a.porcentaje), salvada: salvadaEn !== undefined, salvadaEn: salvadaEn ?? null };
}

/** Lo que enseña el proyector en un momento dado. */
export interface Guion {
  /** Milisegundos del contador. Si Zion se salva, se queda parado en lo que sobraba. */
  quedaMs: number;
  /** Parte del tiempo gastada, de 0 a 1. */
  p: number;
  fin: 'gana' | 'pierde' | null;
  /** Segundos desde el final. */
  f: number;
}

export function guionDe(a: Alerta, salvadaEn: number | null, ahora: number): Guion {
  const total = a.duracion * 1000;
  const fin = salvadaEn !== null ? 'gana' : enMarcha(a, ahora) ? null : 'pierde';
  const desde = salvadaEn ?? finDe(a);
  const hasta = fin ? desde : ahora;
  const quedaMs = Math.max(0, Math.min(total, a.inicio + total - hasta));
  const gastado = 1 - quedaMs / total;
  const f = fin ? Math.max(0, (ahora - desde) / 1000) : 0;
  return {
    quedaMs: fin === 'pierde' ? 0 : quedaMs,
    // Si el profesor la termina antes, las máquinas que faltaban entran en un par de segundos.
    p: fin === 'pierde' ? gastado + (1 - gastado) * Math.min(1, f / 2) : gastado,
    fin,
    f,
  };
}

/** XP y retos de clase de un alumno. Cada reto puntúa una sola vez: se guarda su mejor resultado. */
export interface RetosClase {
  superadas: Record<string, number>;
}
export const RETOS_VACIO: RetosClase = { superadas: {} };

export const xpRetos = (r: RetosClase) => Object.values(r.superadas).reduce((s, x) => s + x, 0);

export function conAlertaSuperada(r: RetosClase, reto: string, salvada: boolean): RetosClase {
  const xp = XP_ORDEN + (salvada ? XP_NAVE : 0);
  return (r.superadas[reto] ?? 0) >= xp ? r : { superadas: { ...r.superadas, [reto]: xp } };
}

/** Logros al cumplir la orden (`r` ya incluye el reto recién superado). */
export function logrosDeAlerta(r: RetosClase, errores: number, total: number): IdLogro[] {
  const n = Object.keys(r.superadas).length;
  const l: IdLogro[] = ['primera_alerta'];
  if (errores === 0) l.push('sangre_fria');
  if (n >= 5) l.push('siempre_guardia');
  if (n >= total) l.push('guardian_zion');
  return l;
}

/** Orden en que se encienden los cuadros: siempre el mismo y sin relación con ningún alumno. */
export function ordenCuadros(n: number): number[] {
  const lista = Array.from({ length: n }, (_, i) => i);
  let semilla = 7919 + n;
  for (let i = n - 1; i > 0; i--) {
    semilla = (semilla * 48271) % 2147483647;
    const j = semilla % (i + 1);
    [lista[i], lista[j]] = [lista[j], lista[i]];
  }
  return lista;
}
