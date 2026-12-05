// Entrada y salida del motor. La UI (xterm.js, F4) implementa `Salida` y `Entrada`.

export type Flujo = 'stdout' | 'stderr' | 'aula';

/** Destino final de lo que se ve en pantalla. El texto usa `\n` como salto de línea. */
export interface Salida {
  escribir(texto: string, flujo: Flujo): void;
  /** `cls` */
  limpiar(): void;
}

/** Teclado del alumno, para las órdenes que preguntan (S/N, `pause`, `set /p`…). */
export interface Entrada {
  leerLinea(): Promise<string | null>;
  leerTecla(): Promise<string | null>;
  /** Abandona la lectura pendiente, que devuelve `null` (`choice /t` cuando vence el tiempo). */
  cancelar?(): void;
}

/** Lo que una orden lee como entrada estándar: el teclado, un fichero (`<`) o una tubería. */
export interface Lector {
  /** `null` = fin de la entrada. */
  leerLinea(): Promise<string | null>;
  /** Todo lo que queda (para `sort`, `more`, `find`…). */
  leerTodo(): Promise<string>;
  /** Una tecla (`pause`). De un fichero o una tubería se consume una línea. */
  leerTecla(): Promise<string | null>;
}

export function lectorDeTexto(texto: string): Lector {
  const lineas = texto === '' ? [] : texto.replace(/\n$/, '').split('\n');
  let i = 0;
  return {
    leerLinea: async () => (i < lineas.length ? lineas[i++] : null),
    leerTecla: async () => (i < lineas.length ? lineas[i++].slice(0, 1) : null),
    leerTodo: async () => {
      const resto = lineas.slice(i);
      i = lineas.length;
      return resto.length ? resto.join('\n') + '\n' : '';
    },
  };
}

export function lectorDeEntrada(entrada: Entrada | undefined): Lector {
  return {
    leerLinea: async () => (entrada ? entrada.leerLinea() : null),
    leerTecla: async () => (entrada ? entrada.leerTecla() : null),
    leerTodo: async () => {
      // En consola real esto espera a Ctrl+Z. Lo dejamos para F2 (sort/find sin fichero).
      return '';
    },
  };
}

/** Salida que guarda todo en memoria. Útil en tests y para tuberías y redirecciones. */
export class SalidaCapturada implements Salida {
  texto = '';
  stdout = '';
  stderr = '';
  aula = '';
  limpiezas = 0;

  escribir(texto: string, flujo: Flujo): void {
    this.texto += texto;
    this[flujo] += texto;
  }

  limpiar(): void {
    this.texto = '';
    this.limpiezas++;
  }
}

/**
 * Limita las líneas que llegan a la pantalla para que un bucle que imprime no bloquee
 * el navegador (GDD 7.1). Se reinicia con `reiniciar()` antes de cada orden.
 */
export class SalidaLimitada implements Salida {
  private lineas = 0;
  private cortada = false;

  private destino: Salida;
  private maxLineas: number;
  private avisoCorte: string;

  constructor(destino: Salida, maxLineas = 5000, avisoCorte = '') {
    this.destino = destino;
    this.maxLineas = maxLineas;
    this.avisoCorte = avisoCorte;
  }

  reiniciar(): void {
    this.lineas = 0;
    this.cortada = false;
  }

  get haCortado(): boolean {
    return this.cortada;
  }

  escribir(texto: string, flujo: Flujo): void {
    if (this.cortada) return;
    const nuevas = (texto.match(/\n/g) ?? []).length;
    if (this.lineas + nuevas > this.maxLineas) {
      const permitidas = this.maxLineas - this.lineas;
      const partes = texto.split('\n').slice(0, permitidas);
      if (partes.length) this.destino.escribir(partes.join('\n') + '\n', flujo);
      if (this.avisoCorte) this.destino.escribir(this.avisoCorte + '\n', 'aula');
      this.cortada = true;
      return;
    }
    this.lineas += nuevas;
    this.destino.escribir(texto, flujo);
  }

  limpiar(): void {
    this.destino.limpiar();
  }
}

/**
 * Ctrl+C. La UI llama a `pedir()`; el intérprete Batch lo atiende entre líneas y pregunta
 * `¿Desea terminar el trabajo por lotes (S/N)?`. Las lecturas de teclado pendientes deben
 * devolver `null` cuando se pide.
 */
export class Interrupcion {
  private pedida = false;
  pedir(): void {
    this.pedida = true;
  }
  get pendiente(): boolean {
    return this.pedida;
  }
  atender(): void {
    this.pedida = false;
  }
}

/** Ventana del Bloc de notas del aula (GDD 8.1). La implementa la UI (F4). */
export interface Editor {
  /** Abre el editor y resuelve al cerrarlo. `guardar` escribe en el VFS. */
  abrir(datos: {
    /** Ruta completa, p. ej. `C:\Scripts\hola.bat`. */
    ruta: string;
    nombre: string;
    contenido: string;
    guardar(texto: string): 'ok' | 'ACCESO_DENEGADO';
  }): Promise<void>;
}
