// Fallos, pistas, XP y estrellas (GDD 5.1, 5.2, 6.3 y 6.4).

export const XP_RETO = 10;
export const XP_JEFE = 25;
export const XP_BONUS = 5;

/** Fallos para desbloquear cada pista y para el aviso de preguntar al profesor. */
export const FALLOS_PISTA1 = 3;
export const FALLOS_PISTA2 = 6;
export const FALLOS_PROFESOR = 8;
/** Órdenes seguidas sin error que no hacen avanzar el reto y cuentan como un fallo. */
export const ORDENES_SIN_AVANCE = 4;
/** Lo mismo en los retos de investigar (`explorar`): mirar carpetas y leer ficheros es parte del reto. */
export const ORDENES_SIN_AVANCE_EXPLORAR = 12;

/** Seguimiento de un reto en curso. */
export class SeguimientoReto {
  fallos = 0;
  /** Pistas abiertas por el alumno (0, 1 o 2). Desbloquear sin abrir no cuenta. */
  pistasAbiertas = 0;
  private sinAvance = 0;
  private mejorAvance = 0;
  private readonly margen: number;

  constructor(explorar = false) {
    this.margen = explorar ? ORDENES_SIN_AVANCE_EXPLORAR : ORDENES_SIN_AVANCE;
  }

  /** Anota una orden. `conError`: terminó con un error del emulador. `avance`: objetivos cumplidos. */
  registrar(conError: boolean, avance: number): void {
    if (avance > this.mejorAvance) {
      this.mejorAvance = avance;
      this.sinAvance = 0;
      if (!conError) return;
    }
    if (conError) {
      this.fallos++;
      this.sinAvance = 0;
      return;
    }
    if (++this.sinAvance >= this.margen) {
      this.fallos++;
      this.sinAvance = 0;
    }
  }

  /** El reto empieza de nuevo: lo avanzado ya no cuenta, pero los fallos y las pistas se mantienen. */
  empezarDeNuevo(): void {
    this.sinAvance = 0;
    this.mejorAvance = 0;
  }

  get pista1Desbloqueada(): boolean {
    return this.fallos >= FALLOS_PISTA1;
  }

  /** La pista 2 se desbloquea al 6.º fallo y solo se puede abrir tras la 1. */
  get pista2Desbloqueada(): boolean {
    return this.fallos >= FALLOS_PISTA2 && this.pistasAbiertas >= 1;
  }

  get avisoProfesor(): boolean {
    return this.fallos >= FALLOS_PROFESOR;
  }

  abrirPista(n: 1 | 2): boolean {
    if (n === 1 && this.pista1Desbloqueada && this.pistasAbiertas === 0) this.pistasAbiertas = 1;
    else if (n === 2 && this.pista2Desbloqueada && this.pistasAbiertas === 1) this.pistasAbiertas = 2;
    else return false;
    return true;
  }
}

/** XP de un reto superado: 10 o 25 (jefe), +5 "a la primera" (sin fallos ni pistas abiertas). */
export function xpReto(jefe: boolean, fallos: number, pistas: number): number {
  return (jefe ? XP_JEFE : XP_RETO) + (fallos === 0 && pistas === 0 ? XP_BONUS : 0);
}

/** Estrellas de una misión completada (GDD 5.2). */
export function estrellas(pistasAbiertas: number, fallos: number): 1 | 2 | 3 {
  if (pistasAbiertas === 0 && fallos <= 3) return 3;
  if (pistasAbiertas <= 2 || fallos <= 8) return 2;
  return 1;
}
