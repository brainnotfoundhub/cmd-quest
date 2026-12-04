import type { CodigoError } from '../errors/codigos';
import type { Entrada, Lector } from '../io/io';
import type { Letra, RutaAbs, ResultadoRuta } from '../path/rutas';
import type { Reloj, Vfs } from '../vfs/vfs';

export interface Escritor {
  escribir(texto: string): void;
  /** Escribe el texto y un salto de línea. */
  linea(texto?: string): void;
}

/** Lo que recibe cada orden interna. */
export interface ContextoOrden {
  /** Nombre tal como lo escribió el alumno (`CD`, `chdir`…). */
  nombre: string;
  /** Todo lo que va detrás del nombre, sin redirecciones y sin tocar (espacios incluidos). */
  resto: string;
  /** `resto` separado en argumentos, sin comillas. */
  args: string[];
  vfs: Vfs;
  reloj: Reloj;
  stdout: Escritor;
  stderr: Escritor;
  stdin: Lector;
  /** Teclado, para preguntas (S/N). Puede no haberlo (tubería, tests). */
  teclado?: Entrada;
  modo: 'consola' | 'batch';
  /** La salida estándar va a la pantalla (no a un fichero ni a una tubería). */
  salidaAPantalla: boolean;
  /** Filas visibles del terminal (paginado de `more`). */
  altoTerminal: number;
  /**
   * Escribe la pregunta en la salida estándar (como CMD) y lee la respuesta del teclado.
   * `null` si no hay más entrada. La UI se encarga de mostrar lo que teclea el alumno.
   */
  preguntar(texto: string): Promise<string | null>;
  /** Espera simulada (p. ej. `systeminfo`). En los tests no espera. */
  esperar(ms: number): Promise<void>;
  senal?: AbortSignal;
  estado: EstadoShell;
  /** Aviso del simulador ([Aula]) con su código para el Tutor. */
  aviso(codigo: CodigoError, texto: string): void;
  /** Escribe un mensaje de error de Windows en stderr y lo anota para el Tutor. */
  error(codigo: CodigoError, mensaje: string): void;
  /** Resuelve una ruta escrita contra el directorio actual. */
  resolver(texto: string): ResultadoRuta;
}

export interface EstadoShell {
  unidadActual: Letra;
  cwd(unidad: Letra): string[];
  ponerCwd(unidad: Letra, partes: string[]): void;
  rutaActual(): RutaAbs;
  eco: boolean;
  formatoPrompt: string;
  /** Pide a la UI limpiar la pantalla. */
  limpiarPantalla(): void;
  /** Pide cerrar el terminal (`exit`). */
  salir(): void;
}

export interface ComandoInterno {
  nombres: string[];
  ejecutar(ctx: ContextoOrden): void | Promise<void>;
}
