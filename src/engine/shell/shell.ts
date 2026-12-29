// Shell: lee una línea, la expande, la analiza y ejecuta cada orden (GDD 7.1).

import { COMANDOS_INTERNOS } from '../commands';
import { AYUDA } from '../commands/ayuda';
import type { CodigoError } from '../errors/codigos';
import { MSG } from '../i18n/es-ES';
import { type MarcoBatch, argumentosConComillas, buscarEtiqueta } from '../batch/marco';
import {
  type Editor,
  type Entrada,
  type Flujo,
  type Interrupcion,
  type Lector,
  type Salida,
  lectorDeEntrada,
  lectorDeTexto,
} from '../io/io';
import { DELIMITADORES_NOMBRE, type Orden, analizarLinea, dividirNombre, separarArgumentos } from '../parser/parser';
import {
  LETRAS,
  type Letra,
  type RutaAbs,
  formatearRuta,
  quitarComillas,
  resolverRuta,
  rutaAbsoluta,
} from '../path/rutas';
import { type Reloj, Vfs } from '../vfs/vfs';
import { Entorno, PATHEXT, expandirVariables, formatoFecha, formatoHoraLarga } from './entorno';
import { Maquina } from '../sistema/maquina';
import { Historial } from './historial';
import { FUERA_DE_AULA, POLITICA_LIBRE, type Politica } from './politica';
import { PROMPT_POR_DEFECTO, renderizarPrompt } from './prompt';
import type { AccesoLote, ComandoInterno, ContextoOrden, Escritor, EstadoShell, HechoLinea } from './tipos';

export interface OpcionesShell {
  vfs: Vfs;
  /** Directorio inicial, p. ej. `C:\Users\Alumno`. Debe existir. */
  cwdInicial: string;
  politica?: Politica;
  /** Órdenes internas. Por defecto, las implementadas. */
  comandos?: ComandoInterno[];
  usuario?: string;
  equipo?: string;
  /** Espera simulada. Por defecto usa setTimeout; los tests pasan una que no espera. */
  esperar?: (ms: number) => Promise<void>;
  /** Se llama al guardar un fichero con `notepad` o `copy con` (la UI valida el reto, GDD 10.2). */
  alGuardarFichero?: (ruta: RutaAbs) => void;
  /** Máximo de líneas que ejecuta un .bat antes de pararlo (bucles infinitos). */
  maxPasosBatch?: number;
}

export interface ResultadoLinea {
  /** Errores de la línea, para el Tutor y para contar fallos (GDD 6.3). Vacío si fue bien. */
  codigos: CodigoError[];
  /** La línea pidió limpiar la pantalla (`cls`). */
  limpiar: boolean;
  /** La línea pidió cerrar el terminal (`exit`). */
  salir: boolean;
  /** Hechos de la línea para el juego (logros). */
  hechos: HechoLinea[];
}

export interface OpcionesEjecucion {
  salida: Salida;
  teclado?: Entrada;
  senal?: AbortSignal;
  modo?: 'consola' | 'batch';
  /** Por defecto se guarda en el historial en modo consola. */
  guardarEnHistorial?: boolean;
  /** Filas visibles del terminal, para `more`. Por defecto 25. */
  altoTerminal?: number;
  /**
   * `false` si quien llama guarda la salida en vez de mostrarla (como `cmd > fichero`).
   * Cambia los dibujos de `tree` y quita el paginado de `more`. Por defecto `true`.
   */
  salidaEsPantalla?: boolean;
  /** Ctrl+C. Las lecturas de teclado pendientes deben devolver `null` al pedirlo. */
  interrupcion?: Interrupcion;
  /** Ventana de `notepad`. Sin ella, `notepad` avisa de que no está disponible. */
  editor?: Editor;
}

/** Estado común de una ejecución de scripts (los .bat llamados con `call` lo comparten). */
interface EstadoLote {
  terminado: boolean;
  pasos: number;
}

/** Lo que deja una orden para ERRORLEVEL, `&&` y `||`. */
interface ResultadoOrden {
  /** Código de salida explícito. */
  codigo?: number;
  /** `if`, `for`, `call`: cuenta la última orden que ejecutaron. */
  contenedor?: boolean;
  /** Si va bien, ERRORLEVEL no cambia. */
  conservaNivel?: boolean;
}

/** Contexto interno de ejecución de una línea. */
interface Ejec {
  op: OpcionesEjecucion;
  codigos: CodigoError[];
  /** Pantalla real (la pregunta de Ctrl+C no se redirige). */
  consola: Salida;
  marco?: MarcoBatch;
  lote?: EstadoLote;
  /** Entrada estándar heredada (un .bat lanzado con `< f` o en una tubería). */
  stdinBase?: Lector;
  /** La orden la lanza `call`: un .bat vuelve al terminar. */
  llamada?: boolean;
}

/** Órdenes internas de cmd.exe: al mostrarlas con el eco llevan un espacio final (capturado). */
const INTERNAS_CMD = new Set([
  'cd', 'chdir', 'cls', 'copy', 'date', 'del', 'erase', 'dir', 'echo', 'exit', 'for', 'goto', 'if', 'md',
  'mkdir', 'move', 'pause', 'prompt', 'rd', 'rmdir', 'ren', 'rename', 'rem', 'set', 'time', 'type', 'ver', 'call',
]);

const MAX_PASOS_BATCH = 100_000;

const EXTENSIONES = PATHEXT.split(';')
  .slice(0, 4)
  .map((e) => e.toLowerCase()); // .com .exe .bat .cmd (GDD 7.8)

export class Shell implements EstadoShell {
  readonly vfs: Vfs;
  readonly reloj: Reloj;
  readonly entorno = new Entorno();
  readonly historial = new Historial();
  politica: Politica;
  unidadActual: Letra;
  eco = true;
  formatoPrompt = PROMPT_POR_DEFECTO;
  administrador = false;
  private cwds: Record<Letra, string[]>;
  private comandos = new Map<string, ComandoInterno>();
  private usuario: string;
  private equipo: string;
  private peticionLimpiar = false;
  private peticionSalir = false;
  private esperar: (ms: number) => Promise<void>;
  private alGuardarFichero?: (ruta: RutaAbs) => void;
  private maxPasosBatch: number;
  /** Salida de la línea en curso y scripts abiertos (`cls` dentro de un .bat limpia en el acto). */
  private salidaActual: Salida | null = null;
  private scriptsAbiertos = 0;
  private hechos: HechoLinea[] = [];
  /** ERRORLEVEL (GDD 9.9). */
  nivelError = 0;
  /** Órdenes ejecutadas hasta ahora y si la última fue bien (para `if`, `for` y `call` con `&&`). */
  private ordenesHechas = 0;
  private exitoAnterior = true;
  /** Red, procesos y apagado simulados (misión 13). */
  readonly maquina: Maquina;

  constructor(opciones: OpcionesShell) {
    this.vfs = opciones.vfs;
    this.reloj = opciones.vfs.reloj;
    this.politica = opciones.politica ?? POLITICA_LIBRE;
    this.usuario = opciones.usuario ?? 'Alumno';
    this.equipo = opciones.equipo ?? 'AULA-PC';
    this.esperar = opciones.esperar ?? ((ms) => new Promise((r) => setTimeout(r, ms)));
    this.alGuardarFichero = opciones.alGuardarFichero;
    this.maxPasosBatch = opciones.maxPasosBatch ?? MAX_PASOS_BATCH;
    this.maquina = new Maquina({ equipo: this.equipo, usuario: this.usuario });
    for (const c of opciones.comandos ?? COMANDOS_INTERNOS) for (const n of c.nombres) this.comandos.set(n, c);

    const inicio = this.vfs.canonica(rutaAbsoluta(opciones.cwdInicial));
    if (!inicio || !this.vfs.esCarpeta(inicio)) throw new Error(`El directorio inicial no existe: ${opciones.cwdInicial}`);
    this.cwds = Object.fromEntries(LETRAS.map((l) => [l, [] as string[]])) as unknown as Record<Letra, string[]>;
    this.cwds[inicio.unidad] = inicio.partes;
    this.unidadActual = inicio.unidad;

    // Variables fijas de Windows (se ven con `set`).
    const fijas: [string, string][] = [
      ['COMPUTERNAME', this.equipo],
      ['OS', 'Windows_NT'],
      ['PATHEXT', PATHEXT],
      ['SystemDrive', 'C:'],
      ['SystemRoot', 'C:\\Windows'],
      ['USERNAME', this.usuario],
      ['USERPROFILE', `C:\\Users\\${this.usuario}`],
    ];
    for (const [n, v] of fijas) this.entorno.poner(n, v);
  }

  // ---------------------------------------------------------------- estado

  cwd(unidad: Letra): string[] {
    return [...this.cwds[unidad]];
  }

  ponerCwd(unidad: Letra, partes: string[]): void {
    this.cwds[unidad] = [...partes];
  }

  rutaActual(): RutaAbs {
    return { unidad: this.unidadActual, partes: this.cwd(this.unidadActual) };
  }

  limpiarPantalla(): void {
    // Dentro de un script la pantalla se limpia en el momento; en la consola, al acabar la línea.
    if (this.scriptsAbiertos > 0 && this.salidaActual) this.salidaActual.limpiar();
    else this.peticionLimpiar = true;
  }

  salir(): void {
    this.peticionSalir = true;
  }

  resolver(texto: string) {
    return resolverRuta(texto, { unidadActual: this.unidadActual, cwd: (u) => this.cwd(u) });
  }

  /** Texto del prompt (`C:\Users\Alumno>`). La UI deja una línea en blanco antes, como CMD. */
  textoPrompt(): string {
    return renderizarPrompt(this.formatoPrompt, {
      ruta: formatearRuta(this.rutaActual()),
      unidad: this.unidadActual,
      ahora: this.reloj.ahora(),
    });
  }

  /** Valor de una variable, incluidas las dinámicas (GDD 7.9). */
  variable(nombre: string): string | undefined {
    const definida = this.entorno.obtener(nombre);
    if (definida !== undefined) return definida;
    switch (nombre.toLowerCase()) {
      case 'cd': return formatearRuta(this.rutaActual());
      case 'date': return formatoFecha(this.reloj.ahora());
      case 'time': return formatoHoraLarga(this.reloj.ahora());
      case 'errorlevel': return String(this.nivelError);
      default: return undefined;
    }
  }

  // ---------------------------------------------------------------- ejecución

  /** Ejecuta una línea completa tecleada en la consola (o un .bat y todo lo que llame). */
  async ejecutar(linea: string, op: OpcionesEjecucion): Promise<ResultadoLinea> {
    const modo = op.modo ?? 'consola';
    if (op.guardarEnHistorial ?? modo === 'consola') this.historial.agregar(linea);
    this.peticionLimpiar = false;
    this.peticionSalir = false;
    op.interrupcion?.atender(); // un Ctrl+C anterior ya no cuenta
    const codigos: CodigoError[] = [];
    const anterior = this.salidaActual;
    const hechosPrevios = this.hechos;
    const hechos: HechoLinea[] = [];
    this.salidaActual = op.salida;
    this.hechos = hechos;
    try {
      await this.procesarLinea(linea, { op, codigos, consola: op.salida });
    } finally {
      this.salidaActual = anterior;
      this.hechos = hechosPrevios;
    }
    return { codigos, limpiar: this.peticionLimpiar, salir: this.peticionSalir, hechos };
  }

  private modo(ej: Ejec): 'consola' | 'batch' {
    return ej.marco ? 'batch' : (ej.op.modo ?? 'consola');
  }

  /** Expande las variables, muestra el eco (en un .bat) y ejecuta. */
  private async procesarLinea(linea: string, ej: Ejec): Promise<void> {
    const marco = ej.marco;
    if (/%errorlevel%/i.test(linea)) {
      const estado = this.politica.estado('errorlevel');
      if (estado.tipo === 'noAprendido') {
        ej.codigos.push('NO_APRENDIDO');
        ej.op.salida.escribir(MSG.noAprendido('%errorlevel%', estado.mision) + '\n', 'aula');
        return;
      }
    }
    const expandida = expandirVariables(
      linea,
      { valor: (n) => this.variable(n), parametro: marco ? (n) => marco.params[n] ?? '' : undefined },
      this.modo(ej),
    );
    if (!expandida.ok) {
      ej.codigos.push(expandida.codigo);
      ej.op.salida.escribir(
        (expandida.codigo === 'FUERA_DE_AULA' ? MSG.fueraDeAula(expandida.que) : MSG.noSoportado(expandida.que)) + '\n',
        'aula',
      );
      return;
    }
    await this.procesarExpandida(expandida.texto, ej, marco !== undefined);
  }

  /** Analiza y ejecuta una línea ya expandida. `eco`: mostrarla con el prompt si ECHO está activado. */
  private async procesarExpandida(texto: string, ej: Ejec, eco: boolean): Promise<void> {
    const { op, codigos } = ej;
    const escribir = (t: string, flujo: Flujo) => op.salida.escribir(t, flujo);

    // `rem`: CMD no analiza el resto de la línea (ni `>` ni `|`).
    const rem = /^[ \t]*(@?)[ \t]*(rem)([ \t].*|)$/i.exec(texto);
    if (rem && rem[3].trim() !== '/?') {
      if (eco && this.eco && rem[1] === '') escribir('\n' + this.textoPrompt() + texto.trim() + ' \n', 'stdout');
      return;
    }

    const analisis = analizarLinea(texto);
    if (!analisis.ok) {
      if (analisis.error.tipo === 'SINTAXIS') {
        codigos.push('SINTAXIS');
        escribir(MSG.sintaxis + '\n', 'stderr');
      } else {
        codigos.push('NO_SOPORTADO');
        escribir(MSG.noSoportado(analisis.error.que) + '\n', 'aula');
      }
      return;
    }

    const tramos = analisis.linea.tramos;
    if (eco && this.eco && !analisis.linea.arroba && tramos[0].tuberia.length > 0) {
      // Como CMD: línea en blanco, prompt y la orden tal como la entiende (GDD 9.1).
      // Con `&&` y `||` el formato es [Sin captura].
      const texto = tramos
        .map((t) => (t.union ? ` ${t.union} ` : '') + t.tuberia.map((o) => this.textoEco(o)).join(' | '))
        .join('');
      escribir('\n' + this.textoPrompt() + texto + '\n', 'stdout');
    }

    let exito = true;
    for (const tramo of tramos) {
      if (tramo.union && tramo.union !== '&') {
        const estado = this.politica.estado(tramo.union);
        if (estado.tipo === 'noAprendido') {
          codigos.push('NO_APRENDIDO');
          escribir(MSG.noAprendido(tramo.union, estado.mision) + '\n', 'aula');
          return;
        }
        if ((tramo.union === '&&') !== exito) continue;
      }
      if (op.senal?.aborted || (ej.lote && (ej.lote.terminado || ej.marco?.fin))) break;
      exito = await this.ejecutarTuberia(tramo.tuberia, ej);
    }
  }

  /** Ejecuta órdenes unidas por `|`. Devuelve si la última fue bien (para `&&` y `||`). */
  private async ejecutarTuberia(tuberia: Orden[], ej: Ejec): Promise<boolean> {
    const { op } = ej;
    let entradaSiguiente: string | null = null;
    let exito = true;
    for (let i = 0; i < tuberia.length; i++) {
      if (op.senal?.aborted) break;
      const ultima = i === tuberia.length - 1;
      const stdin: Lector =
        entradaSiguiente !== null ? lectorDeTexto(entradaSiguiente) : (ej.stdinBase ?? lectorDeEntrada(op.teclado));
      const capturada = ultima ? null : { texto: '' };
      exito = await this.ejecutarOrden(tuberia[i], {
        ej,
        stdin,
        aPantalla: !capturada && (op.salidaEsPantalla ?? true),
        alStdout: (t) => (capturada ? (capturada.texto += t) : op.salida.escribir(t, 'stdout')),
      });
      entradaSiguiente = capturada ? capturada.texto : null;
    }
    return exito;
  }

  /**
   * Cómo muestra CMD una orden con el eco activado: las internas con un espacio final y las
   * redirecciones como ` 1>fichero` (capturado: `echo hola `, `dir /b x `, `comandoraro`).
   * El formato de las redirecciones y de las tuberías es [Sin captura].
   */
  private textoEco(o: Orden): string {
    const { nombre, resto } = dividirNombre(o.cuerpo);
    const interna = this.buscarInterna(nombre, resto);
    const redir = o.redirecciones.map((r) => (r.tipo === '<' ? '0<' : '1' + r.tipo) + r.destino);
    if (interna && INTERNAS_CMD.has(interna.comando.nombres[0])) {
      return o.cuerpo.trimStart() + ' ' + redir.join(' ');
    }
    return o.cuerpo.trim() + redir.map((r) => ' ' + r).join('');
  }

  /**
   * Ejecuta una orden y actualiza ERRORLEVEL. Devuelve si fue bien (para `&&` y `||`).
   * Capturado (capturas_m13/el_bat): 0 si va bien (también `ver`, `echo`, `cd .`), 1 si falla,
   * 9009 si no existe. `exit /b n`, `find`, `ping`, `del` sin ficheros… dan su propio código.
   */
  private async ejecutarOrden(
    orden: Orden,
    x: { ej: Ejec; stdin: Lector; alStdout: (t: string) => void; aPantalla: boolean },
  ): Promise<boolean> {
    const antes = x.ej.codigos.length;
    const hechasAntes = this.ordenesHechas;
    const r = await this.abrirYDespachar(orden, x);
    // `if`, `for` y `call`: cuenta lo que hizo la última orden que ejecutaron.
    const anidadas = this.ordenesHechas > hechasAntes;
    this.ordenesHechas++;
    if (r.codigo !== undefined) {
      this.nivelError = r.codigo;
      return (this.exitoAnterior = r.codigo === 0);
    }
    if (r.contenedor && anidadas) return this.exitoAnterior;
    if (x.ej.codigos.length > antes) {
      this.nivelError = x.ej.codigos.slice(antes).includes('NO_RECONOCIDO') ? 9009 : 1;
      return (this.exitoAnterior = false);
    }
    if (!r.contenedor && !r.conservaNivel) this.nivelError = 0;
    return (this.exitoAnterior = true);
  }

  private async abrirYDespachar(
    orden: Orden,
    x: {
      ej: Ejec;
      stdin: Lector;
      alStdout: (t: string) => void;
      aPantalla: boolean;
    },
  ): Promise<ResultadoOrden> {
    const { op, codigos } = x.ej;
    const stderr = (t: string) => op.salida.escribir(t, 'stderr');
    const aula = (t: string) => op.salida.escribir(t + '\n', 'aula');
    const error = (codigo: CodigoError, mensaje: string) => {
      codigos.push(codigo);
      if (mensaje !== '') stderr(mensaje + '\n');
    };
    const fallo = (codigo: CodigoError, mensaje: string): ResultadoOrden => {
      error(codigo, mensaje);
      return {};
    };

    // ---- Redirecciones: se abren antes de ejecutar la orden, como en CMD.
    let stdin = x.stdin;
    let destinoSalida: { ruta: RutaAbs | 'nul' | 'con'; modo: 'crear' | 'anadir' } | null = null;
    for (const r of orden.redirecciones) {
      const destino = quitarComillas(r.destino);
      const especial = /^(nul|con)$/i.exec(destino)?.[1]?.toLowerCase() as 'nul' | 'con' | undefined;
      if (r.tipo === '<') {
        if (especial === 'nul') {
          stdin = lectorDeTexto('');
          continue;
        }
        if (especial === 'con') {
          stdin = lectorDeEntrada(op.teclado);
          continue;
        }
        const ruta = this.resolver(destino);
        if (!ruta.ok) return fallo('NOMBRE_INVALIDO', MSG.nombreInvalido);
        const leido = this.vfs.leerFichero(ruta.ruta);
        if (!leido.ok) {
          return leido.error === 'ACCESO_DENEGADO'
            ? fallo('ACCESO_DENEGADO', MSG.accesoDenegado)
            : fallo('ARCHIVO_NO_ENCONTRADO', MSG.archivoNoEncontrado);
        }
        stdin = lectorDeTexto(leido.valor);
        continue;
      }
      const modo = r.tipo === '>>' ? 'anadir' : 'crear';
      if (especial) {
        destinoSalida = { ruta: especial, modo };
        continue;
      }
      const ruta = this.resolver(destino);
      if (!ruta.ok) return fallo('NOMBRE_INVALIDO', MSG.nombreInvalido);
      const comprobacion = this.vfs.comprobarEscritura(ruta.ruta, modo);
      if (!comprobacion.ok) {
        switch (comprobacion.error) {
          case 'RUTA_NO_ENCONTRADA': return fallo('RUTA_NO_ENCONTRADA', MSG.rutaNoEncontrada);
          case 'NOMBRE_INVALIDO': return fallo('NOMBRE_INVALIDO', MSG.nombreInvalido);
          default: return fallo('ACCESO_DENEGADO', MSG.accesoDenegado);
        }
      }
      // `>` vacía el fichero al abrirlo, aunque la orden falle después.
      if (modo === 'crear') this.vfs.escribirFichero(ruta.ruta, '', 'crear');
      else this.vfs.escribirFichero(ruta.ruta, '', 'anadir');
      destinoSalida = { ruta: ruta.ruta, modo: 'anadir' };
    }

    let bufferFichero = '';
    const alStdout = (t: string) => {
      if (!destinoSalida) return x.alStdout(t);
      if (destinoSalida.ruta === 'nul') return;
      if (destinoSalida.ruta === 'con') return op.salida.escribir(t, 'stdout');
      bufferFichero += t;
    };
    const escritor = (f: (t: string) => void): Escritor => ({
      escribir: f,
      linea: (t = '') => f(t + '\n'),
    });

    try {
      return await this.despachar(orden, {
        ej: x.ej,
        stdin,
        stdout: escritor(alStdout),
        stderr: escritor(stderr),
        error,
        aula,
        aPantalla: destinoSalida ? destinoSalida.ruta === 'con' : x.aPantalla,
      });
    } finally {
      if (destinoSalida && typeof destinoSalida.ruta === 'object' && bufferFichero !== '') {
        this.vfs.escribirFichero(destinoSalida.ruta, bufferFichero, 'anadir');
      }
    }
  }

  /** Opciones para lo que se ejecuta "dentro" de una orden: su salida va a los escritores de la orden. */
  private opcionesHijas(op: OpcionesEjecucion, stdout: Escritor, stderr: Escritor, aPantalla: boolean): OpcionesEjecucion {
    return {
      ...op,
      salidaEsPantalla: aPantalla,
      salida: {
        escribir: (t, flujo) =>
          flujo === 'stdout' ? stdout.escribir(t) : flujo === 'stderr' ? stderr.escribir(t) : op.salida.escribir(t, flujo),
        limpiar: () => op.salida.limpiar(),
      },
    };
  }

  /** Decide qué es la orden: cambio de unidad, interna, fuera del aula, fichero o desconocida. */
  private async despachar(
    orden: Orden,
    x: {
      ej: Ejec;
      stdin: Lector;
      stdout: Escritor;
      stderr: Escritor;
      error: (c: CodigoError, m: string) => void;
      aula: (t: string) => void;
      aPantalla: boolean;
    },
  ): Promise<ResultadoOrden> {
    const { ej } = x;
    const codigos = ej.codigos;
    const { nombre: token, resto: restoToken } = dividirNombre(orden.cuerpo);
    if (token === '') return {}; // solo redirecciones: no hace nada

    // Cambio de unidad: `D:`
    const unidad = /^([A-Za-z]):$/.exec(token);
    if (unidad && restoToken.trim() === '') {
      const letra = unidad[1].toUpperCase();
      if (!(LETRAS as readonly string[]).includes(letra)) {
        x.error('UNIDAD_NO_ENCONTRADA', MSG.unidadNoEncontrada);
        return {};
      }
      this.unidadActual = letra as Letra;
      return {};
    }

    // Orden interna, también pegada a un delimitador (`cd..`, `echo.`).
    const interna = this.buscarInterna(token, restoToken);
    if (interna) {
      const estado = this.politica.estado(interna.nombre);
      if (estado.tipo === 'noAprendido') {
        codigos.push('NO_APRENDIDO');
        x.aula(MSG.noAprendido(interna.nombre.toLowerCase(), estado.mision));
        return {};
      }
      let codigo: number | undefined;
      const hijas = () => this.opcionesHijas(ej.op, x.stdout, x.stderr, x.aPantalla);
      const ctx: ContextoOrden = {
        nombre: interna.nombre,
        resto: interna.resto,
        args: separarArgumentos(interna.resto),
        vfs: this.vfs,
        reloj: this.reloj,
        stdout: x.stdout,
        stderr: x.stderr,
        stdin: x.stdin,
        teclado: ej.op.teclado,
        modo: this.modo(ej),
        senal: ej.op.senal,
        estado: this,
        error: x.error,
        nota: (texto) => x.aula(texto),
        aviso: (codigo, texto) => {
          codigos.push(codigo);
          x.aula(texto);
        },
        resolver: (t) => this.resolver(t),
        salidaAPantalla: x.aPantalla,
        altoTerminal: ej.op.altoTerminal ?? 25,
        preguntar: async (texto) => {
          x.stdout.escribir(texto);
          return ej.op.teclado ? ej.op.teclado.leerLinea() : null;
        },
        anotar: (h) => this.hechos.push(h),
        esperar: (ms) => this.esperar(ms),
        ejecutar: (texto, o = {}) =>
          this.procesarExpandida(texto, { ...ej, op: hijas(), stdinBase: x.stdin, llamada: o.llamada }, o.eco ?? false),
        lote: this.accesoLote(ej, hijas),
        interrupcion: ej.op.interrupcion,
        editor: ej.op.editor,
        permitido: (n) => this.politica.estado(n),
        ficheroGuardado: (ruta) => this.alGuardarFichero?.(ruta),
        codigoSalida: (n) => {
          codigo = n;
        },
        maquina: this.maquina,
      };
      const { contenedor, conservaNivel } = interna.comando;
      // `orden /?`: ayuda real de Windows.
      if (ctx.args[0] === '/?') {
        const clave = interna.comando.nombres[0];
        const ayuda = AYUDA[interna.nombre.toLowerCase()] ?? AYUDA[clave];
        if (ayuda) {
          x.stdout.escribir(ayuda);
          return {};
        }
      }
      await interna.comando.ejecutar(ctx);
      return { contenedor, conservaNivel, codigo };
    }

    const nombreLimpio = quitarComillas(token);
    const clave = nombreLimpio.toLowerCase();

    if (FUERA_DE_AULA.has(clave)) {
      codigos.push('FUERA_DE_AULA');
      x.aula(MSG.fueraDeAula(clave));
      return {};
    }

    // Ficheros: PATHEXT en el directorio actual o con ruta (GDD 7.8).
    const fichero = this.buscarEjecutable(nombreLimpio);
    if (fichero) {
      const nodo = this.vfs.buscar(fichero);
      if (nodo?.tipo === 'fichero') {
        const ext = nodo.nombre.toLowerCase().slice(nodo.nombre.lastIndexOf('.'));
        if ((ext === '.exe' || ext === '.com') && nodo.ejecutableSimulado !== undefined) {
          if (nodo.ejecutableSimulado !== '') x.stdout.linea(nodo.ejecutableSimulado);
          return { codigo: 0 };
        }
        if (ext === '.bat' || ext === '.cmd') {
          const estado = this.politica.estado('.bat');
          if (estado.tipo === 'noAprendido') {
            codigos.push('NO_APRENDIDO');
            x.aula(MSG.noAprendido(nodo.nombre, estado.mision));
            return {};
          }
          // %0 es el nombre tal como se escribió; las comillas de los parámetros se conservan.
          const params = [token, ...argumentosConComillas(restoToken)];
          await this.ejecutarScript(fichero, params, {
            ...ej,
            op: this.opcionesHijas(ej.op, x.stdout, x.stderr, x.aPantalla),
            stdinBase: x.stdin,
          });
          // Sin `call`, un .bat lanzado desde otro no vuelve: el que lo llamó termina.
          if (ej.marco && !ej.llamada) ej.marco.fin = true;
          // Tras un .bat, ERRORLEVEL es el que dejó su última orden (o `exit /b n`).
          return { codigo: this.nivelError };
        }
        codigos.push('NO_SOPORTADO');
        x.aula(MSG.abrirFichero(nodo.nombre));
        return {};
      }
    }

    x.error('NO_RECONOCIDO', MSG.noReconocido(nombreLimpio));
    return { codigo: 9009 };
  }

  // ---------------------------------------------------------------- scripts .bat (GDD 9)

  private accesoLote(ej: Ejec, hijas: () => OpcionesEjecucion): AccesoLote | undefined {
    const marco = ej.marco;
    const lote = ej.lote;
    if (!marco || !lote) return undefined;
    return {
      saltar: (etiqueta) => {
        const i = buscarEtiqueta(marco.lineas, etiqueta);
        if (i < 0) return false;
        marco.pc = i + 1;
        marco.saltos = (marco.saltos ?? 0) + 1;
        return true;
      },
      terminar: (que) => {
        if (que === 'todo') lote.terminado = true;
        else marco.fin = true;
      },
      llamarEtiqueta: async (etiqueta, args) => {
        const i = buscarEtiqueta(marco.lineas, etiqueta);
        if (i < 0) return false;
        const sub: MarcoBatch = { ruta: marco.ruta, lineas: marco.lineas, pc: i + 1, params: [etiqueta, ...args], fin: false };
        await this.correrMarco(sub, { ...ej, op: hijas(), marco: sub, llamada: false });
        return true;
      },
      get saltos() {
        return marco.saltos ?? 0;
      },
      activo: () => !marco.fin && !lote.terminado && !this.peticionSalir && !ej.op.senal?.aborted,
    };
  }

  /** Ejecuta un .bat. `ej.op` ya escribe donde va la salida del script. */
  private async ejecutarScript(ruta: RutaAbs, params: string[], ej: Ejec): Promise<void> {
    const leido = this.vfs.leerFichero(ruta);
    if (!leido.ok) {
      ej.codigos.push('ACCESO_DENEGADO');
      ej.op.salida.escribir(MSG.accesoDenegado + '\n', 'stderr');
      return;
    }
    const lineas = leido.valor.replace(/\r/g, '').split('\n');
    if (lineas[lineas.length - 1] === '') lineas.pop();
    const desdeConsola = !ej.lote;
    if (desdeConsola) this.hechos.push({ t: 'script', ruta: formatearRuta(ruta) });
    const lote = ej.lote ?? { terminado: false, pasos: 0 };
    const ecoPrevio = this.eco;
    const marco: MarcoBatch = { ruta, lineas, pc: 0, params, fin: false };
    this.scriptsAbiertos++;
    try {
      await this.correrMarco(marco, { ...ej, marco, lote, llamada: false });
    } finally {
      this.scriptsAbiertos--;
      // Lanzado desde la consola, CMD recupera el estado de ECHO al terminar.
      if (desdeConsola) this.eco = ecoPrevio;
    }
  }

  private async correrMarco(marco: MarcoBatch, ej: Ejec): Promise<void> {
    const lote = ej.lote!;
    while (!marco.fin && !lote.terminado && marco.pc < marco.lineas.length) {
      if (ej.op.senal?.aborted || this.peticionSalir) return;
      if (ej.op.interrupcion?.pendiente && (await this.preguntarTerminar(ej))) {
        lote.terminado = true;
        return;
      }
      if (++lote.pasos > this.maxPasosBatch) {
        lote.terminado = true;
        ej.codigos.push('NO_SOPORTADO');
        ej.op.salida.escribir(MSG.demasiadosPasos + '\n', 'aula');
        return;
      }
      if (lote.pasos % 500 === 0) await this.esperar(0); // deja respirar al navegador
      const linea = marco.lineas[marco.pc++];
      if (/^[ \t]*:/.test(linea) || linea.trim() === '') continue; // etiquetas, `::` y líneas vacías
      await this.procesarLinea(linea, ej);
    }
  }

  /** Ctrl+C: `¿Desea terminar el trabajo por lotes (S/N)? `. Sin respuesta, termina. */
  private async preguntarTerminar(ej: Ejec): Promise<boolean> {
    ej.op.interrupcion?.atender();
    for (;;) {
      ej.consola.escribir(MSG.terminarLotes, 'stdout');
      const r = ej.op.teclado ? await ej.op.teclado.leerLinea() : null;
      if (r === null) {
        ej.consola.escribir('\n', 'stdout');
        this.hechos.push({ t: 'interrupcion' });
        return true;
      }
      const c = r.trim().toUpperCase();
      if (c === 'S') {
        this.hechos.push({ t: 'interrupcion' });
        return true;
      }
      if (c === 'N') return false;
    }
  }

  private buscarInterna(
    token: string,
    restoToken: string,
  ): { comando: ComandoInterno; nombre: string; resto: string } | null {
    const limpio = token.toLowerCase();
    const exacta = this.comandos.get(limpio);
    if (exacta) return { comando: exacta, nombre: token, resto: restoToken };
    for (const [n, comando] of this.comandos) {
      if (limpio.startsWith(n) && DELIMITADORES_NOMBRE.test(token[n.length] ?? '')) {
        return { comando, nombre: token.slice(0, n.length), resto: token.slice(n.length) + restoToken };
      }
    }
    return null;
  }

  /** Busca `nombre`, y si no tiene extensión, `nombre.com/.exe/.bat/.cmd` por ese orden. */
  private buscarEjecutable(nombre: string): RutaAbs | null {
    const r = this.resolver(nombre);
    if (!r.ok || r.ruta.partes.length === 0) return null;
    const tieneExtension = /\.[^.\\]+$/.test(nombre);
    if (tieneExtension) {
      const n = this.vfs.buscar(r.ruta);
      return n?.tipo === 'fichero' ? r.ruta : null;
    }
    for (const ext of EXTENSIONES) {
      const partes = [...r.ruta.partes];
      partes[partes.length - 1] += ext;
      const candidata = { unidad: r.ruta.unidad, partes };
      if (this.vfs.buscar(candidata)?.tipo === 'fichero') return candidata;
    }
    return null;
  }
}
