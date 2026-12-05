// Tiempo de trabajo en un paso o reto, para las estadísticas del profesor. Solo cuenta el tiempo
// entre acciones del alumno (órdenes, botones); un hueco largo (se fue, cambió de pestaña) cuenta
// como mucho HUECO_MAXIMO.

export const HUECO_MAXIMO = 3 * 60_000;

export class Cronometro {
  private acumulado = 0;
  private ultimo: number | null;

  /** Sin `ahora`, empieza a contar en la primera marca. */
  constructor(ahora?: number) {
    this.ultimo = ahora ?? null;
  }

  /** El alumno hace algo en el instante `ahora`. */
  marcar(ahora: number): void {
    if (this.ultimo !== null) this.acumulado += Math.min(HUECO_MAXIMO, Math.max(0, ahora - this.ultimo));
    this.ultimo = ahora;
  }

  /** Milisegundos de trabajo hasta la última marca. */
  get ms(): number {
    return this.acumulado;
  }
}
