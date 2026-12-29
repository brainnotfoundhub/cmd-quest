import type { CodigoError } from '../errors/codigos';
import type { Editor, Entrada, Interrupcion, Lector } from '../io/io';
import type { Letra, RutaAbs, ResultadoRuta } from '../path/rutas';
import type { Reloj, Vfs } from '../vfs/vfs';
import type { Entorno } from './entorno';
import type { Maquina } from '../sistema/maquina';
import type { EstadoComando } from './politica';

export interface Escritor {
  escribir(texto: string): void;
  /** Escribe el texto y un salto de línea. */
  linea(texto?: string): void;
}

/** Lo que recibe cada orden interna. */
/**
 * Algo que pasó durante una línea y que interesa al juego (logros, GDD 5.4):
 * un .bat lanzado desde la consola, una respuesta a `¿Está seguro (S/N)?` o un Ctrl+C que termina un .bat.
 */
export type HechoLinea =
  | { t: 'script'; ruta: string }
  | { t: 'confirmacion'; orden: string; si: boolean }
  | { t: 'interrupcion' }
  /** `taskkill` cerró un proceso (misión 13). */
  | { t: 'proceso'; imagen: string };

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
  /** Anota un hecho de la línea para el juego. */
  anotar(h: HechoLinea): void;
  /** Espera simulada (p. ej. `systeminfo`). En los tests no espera. */
  esperar(ms: number): Promise<void>;
  senal?: AbortSignal;
  estado: EstadoShell;
  /** Nota del simulador ([Aula]) que no es un error (no cuenta como fallo). */
  nota(texto: string): void;
  /** Aviso del simulador ([Aula]) con su código para el Tutor. */
  aviso(codigo: CodigoError, texto: string): void;
  /** Escribe un mensaje de error de Windows en stderr y lo anota para el Tutor. */
  error(codigo: CodigoError, mensaje: string): void;
  /** Resuelve una ruta escrita contra el directorio actual. */
  resolver(texto: string): ResultadoRuta;
  /**
   * Ejecuta una orden ya expandida en el mismo contexto (lo que va tras `do` en `for`,
   * tras la condición en `if` o tras `call`). `eco`: se muestra con el prompt si ECHO está
   * activado y no empieza por `@`. `llamada`: un .bat vuelve al terminar (`call`).
   */
  ejecutar(texto: string, opciones?: { eco?: boolean; llamada?: boolean }): Promise<void>;
  /** Solo dentro de un .bat. */
  lote?: AccesoLote;
  /** Ctrl+C pedido por el alumno. */
  interrupcion?: Interrupcion;
  /** Ventana de `notepad` (la pone la UI). */
  editor?: Editor;
  /** ¿Puede usarse ya esta orden en la misión? (`copy con`). */
  permitido(nombre: string): EstadoComando;
  /** Avisa de que se ha guardado un fichero (`notepad`, `copy con`): dispara la validación. */
  ficheroGuardado(ruta: RutaAbs): void;
  /** Código de salida de la orden (ERRORLEVEL). Sin llamarlo: 0 si va bien y 1 si hubo un error. */
  codigoSalida(n: number): void;
  /** Red, procesos y apagado simulados. */
  maquina: Maquina;
}

/** Control del script .bat en curso (goto, call :etiqueta, exit). */
export interface AccesoLote {
  /** Salta a la línea siguiente a `:etiqueta`. `false` si no existe. */
  saltar(etiqueta: string): boolean;
  /** `marco`: acaba este script o subrutina (`exit /b`). `todo`: acaba todos (`exit`, error de sintaxis). */
  terminar(que: 'marco' | 'todo'): void;
  /** `call :etiqueta args`: ejecuta desde la etiqueta hasta el final y vuelve. `false` si no existe. */
  llamarEtiqueta(etiqueta: string, args: string[]): Promise<boolean>;
  /** Cuenta los saltos (`for` deja de iterar si un `goto` salta). */
  readonly saltos: number;
  /** El script sigue en marcha. */
  activo(): boolean;
}

export interface EstadoShell {
  unidadActual: Letra;
  cwd(unidad: Letra): string[];
  ponerCwd(unidad: Letra, partes: string[]): void;
  rutaActual(): RutaAbs;
  eco: boolean;
  formatoPrompt: string;
  /** Consola abierta con «Ejecutar como administrador»: `date` y `time` pueden cambiar el reloj. */
  administrador: boolean;
  /** Pide a la UI limpiar la pantalla. */
  limpiarPantalla(): void;
  /** Pide cerrar el terminal (`exit`). */
  salir(): void;
  /** Variables definidas (con las fijas de Windows). */
  entorno: Entorno;
  /** ERRORLEVEL actual. */
  nivelError: number;
}

export interface ComandoInterno {
  nombres: string[];
  /** Ejecuta otras órdenes (`if`, `for`, `call`): `&&` y `||` miran la última que ejecutó. */
  contenedor?: boolean;
  /** Si va bien, no cambia ERRORLEVEL: capturado con `echo`; `rem`, `pause`, `set`, `prompt`, `rd` y `goto` según la documentación. */
  conservaNivel?: boolean;
  ejecutar(ctx: ContextoOrden): void | Promise<void>;
}
