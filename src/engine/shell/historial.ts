// Historial de órdenes para las flechas ↑ y ↓ (GDD 7.2). Como doskey: 50 entradas.

export class Historial {
  private entradas: string[] = [];
  private cursor = 0;

  private maximo: number;

  constructor(maximo = 50) {
    this.maximo = maximo;
  }

  agregar(linea: string): void {
    if (linea.trim() === '') return;
    if (this.entradas[this.entradas.length - 1] !== linea) {
      this.entradas.push(linea);
      if (this.entradas.length > this.maximo) this.entradas.shift();
    }
    this.cursor = this.entradas.length;
  }

  /** ↑: orden anterior, o `null` si no hay. Se queda en la primera. */
  anterior(): string | null {
    if (this.entradas.length === 0) return null;
    this.cursor = Math.max(0, this.cursor - 1);
    return this.entradas[this.cursor];
  }

  /** ↓: orden siguiente, o '' al pasar de la última (línea vacía). */
  siguiente(): string | null {
    if (this.cursor >= this.entradas.length) return null;
    this.cursor++;
    return this.cursor === this.entradas.length ? '' : this.entradas[this.cursor];
  }

  todas(): readonly string[] {
    return this.entradas;
  }

  vaciar(): void {
    this.entradas = [];
    this.cursor = 0;
  }
}
