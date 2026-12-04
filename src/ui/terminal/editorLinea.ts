// Edición de la línea que se está escribiendo en el terminal (GDD 7.2). No depende de xterm:
// devuelve las secuencias de escape que hay que escribir. Tiene en cuenta que la línea puede
// ocupar varias filas de pantalla. Ctrl+Z se guarda como \x1a y se ve como `^Z`, como en CMD.

// oxlint-disable-next-line no-control-regex
const visible = (t: string) => t.replace(/\x1a/g, '^Z');

export class EditorLinea {
  texto = '';
  cursor = 0;
  private cols: number;
  /** Columna de pantalla donde empieza la línea (tras el prompt). */
  private colInicio: number;

  constructor(cols: number, colInicio: number) {
    this.cols = Math.max(1, cols);
    this.colInicio = colInicio % this.cols;
  }

  private ancho(i: number): number {
    return visible(this.texto.slice(0, i)).length;
  }

  /** Movimiento relativo del cursor entre dos posiciones (en caracteres visibles). */
  private mover(desde: number, hasta: number): string {
    const a = this.colInicio + desde;
    const b = this.colInicio + hasta;
    const fa = Math.floor(a / this.cols);
    const fb = Math.floor(b / this.cols);
    let s = '';
    if (fb < fa) s += `\x1b[${fa - fb}A`;
    if (fb > fa) s += `\x1b[${fb - fa}B`;
    s += '\r';
    const cb = b % this.cols;
    if (cb > 0) s += `\x1b[${cb}C`;
    return s;
  }

  /** Cambia texto y cursor y devuelve lo que hay que escribir para que la pantalla coincida. */
  private cambiar(texto: string, cursor: number): string {
    const antes = this.ancho(this.cursor);
    let s = this.mover(antes, 0) + '\x1b[J';
    this.texto = texto;
    this.cursor = Math.max(0, Math.min(cursor, texto.length));
    const v = visible(texto);
    s += v;
    // Al llenar justo la fila, el cursor se queda "pendiente" en la última columna: se baja.
    if (v.length > 0 && (this.colInicio + v.length) % this.cols === 0) s += ' \r';
    s += this.mover(v.length, this.ancho(this.cursor));
    return s;
  }

  insertar(t: string): string {
    return this.cambiar(this.texto.slice(0, this.cursor) + t + this.texto.slice(this.cursor), this.cursor + t.length);
  }

  borrarAtras(): string {
    if (this.cursor === 0) return '';
    return this.cambiar(this.texto.slice(0, this.cursor - 1) + this.texto.slice(this.cursor), this.cursor - 1);
  }

  suprimir(): string {
    if (this.cursor >= this.texto.length) return '';
    return this.cambiar(this.texto.slice(0, this.cursor) + this.texto.slice(this.cursor + 1), this.cursor);
  }

  izquierda(): string {
    return this.cursor > 0 ? this.cambiar(this.texto, this.cursor - 1) : '';
  }

  derecha(): string {
    return this.cursor < this.texto.length ? this.cambiar(this.texto, this.cursor + 1) : '';
  }

  inicio(): string {
    return this.cambiar(this.texto, 0);
  }

  fin(): string {
    return this.cambiar(this.texto, this.texto.length);
  }

  /** Sustituye toda la línea (historial, Tab, Esc). */
  poner(texto: string): string {
    return this.cambiar(texto, texto.length);
  }

  /** Lleva el cursor al final de la línea (antes de pulsar Enter). */
  alFinal(): string {
    return this.mover(this.ancho(this.cursor), this.ancho(this.texto.length));
  }

  /** Columna de pantalla en la que queda el final de la línea. */
  columnaFinal(): number {
    return (this.colInicio + visible(this.texto).length) % this.cols;
  }
}
