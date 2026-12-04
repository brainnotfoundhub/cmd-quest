// Shell: lee una línea, la expande, la analiza y ejecuta cada orden (GDD 7.1).

import { COMANDOS_INTERNOS } from '../commands';
import { AYUDA } from '../commands/ayuda';
import type { CodigoError } from '../errors/codigos';
import { MSG } from '../i18n/es-ES';
import { type Entrada, type Flujo, type Lector, type Salida, lectorDeEntrada, lectorDeTexto } from '../io/io';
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
import { Historial } from './historial';
import { FUERA_DE_AULA, MISION_DE_COMANDO, POLITICA_LIBRE, type Politica } from './politica';
import { PROMPT_POR_DEFECTO, renderizarPrompt } from './prompt';
import type { ComandoInterno, ContextoOrden, Escritor, EstadoShell } from './tipos';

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
}

export interface ResultadoLinea {
  /** Errores de la línea, para el Tutor y para contar fallos (GDD 6.3). Vacío si fue bien. */
  codigos: CodigoError[];
  /** La línea pidió limpiar la pantalla (`cls`). */
  limpiar: boolean;
  /** La línea pidió cerrar el terminal (`exit`). */
  salir: boolean;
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
}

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
  private cwds: Record<Letra, string[]>;
  private comandos = new Map<string, ComandoInterno>();
  private usuario: string;
  private equipo: string;
  private peticionLimpiar = false;
  private peticionSalir = false;
  private esperar: (ms: number) => Promise<void>;

  constructor(opciones: OpcionesShell) {
    this.vfs = opciones.vfs;
    this.reloj = opciones.vfs.reloj;
    this.politica = opciones.politica ?? POLITICA_LIBRE;
    this.usuario = opciones.usuario ?? 'Alumno';
    this.equipo = opciones.equipo ?? 'AULA-PC';
    this.esperar = opciones.esperar ?? ((ms) => new Promise((r) => setTimeout(r, ms)));
    for (const c of opciones.comandos ?? COMANDOS_INTERNOS) for (const n of c.nombres) this.comandos.set(n, c);

    const inicio = this.vfs.canonica(rutaAbsoluta(opciones.cwdInicial));
    if (!inicio || !this.vfs.esCarpeta(inicio)) throw new Error(`El directorio inicial no existe: ${opciones.cwdInicial}`);
    this.cwds = Object.fromEntries(LETRAS.map((l) => [l, [] as string[]])) as unknown as Record<Letra, string[]>;
    this.cwds[inicio.unidad] = inicio.partes;
    this.unidadActual = inicio.unidad;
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
    this.peticionLimpiar = true;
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
      case 'username': return this.usuario;
      case 'computername': return this.equipo;
      case 'pathext': return PATHEXT;
      default: return undefined;
    }
  }

  // ---------------------------------------------------------------- ejecución

  /** Ejecuta una línea completa. */
  async ejecutar(linea: string, op: OpcionesEjecucion): Promise<ResultadoLinea> {
    const modo = op.modo ?? 'consola';
    if (op.guardarEnHistorial ?? modo === 'consola') this.historial.agregar(linea);
    this.peticionLimpiar = false;
    this.peticionSalir = false;
    const codigos: CodigoError[] = [];
    const resultado = (): ResultadoLinea => ({ codigos, limpiar: this.peticionLimpiar, salir: this.peticionSalir });
    const escribir = (texto: string, flujo: Flujo) => op.salida.escribir(texto, flujo);

    const expandida = expandirVariables(linea, { valor: (n) => this.variable(n) }, modo);
    if (!expandida.ok) {
      codigos.push(expandida.codigo);
      escribir(
        (expandida.codigo === 'FUERA_DE_AULA' ? MSG.fueraDeAula(expandida.que) : MSG.noSoportado(expandida.que)) + '\n',
        'aula',
      );
      return resultado();
    }

    const analisis = analizarLinea(expandida.texto);
    if (!analisis.ok) {
      if (analisis.error.tipo === 'SINTAXIS') {
        codigos.push('SINTAXIS');
        escribir(MSG.sintaxis + '\n', 'stderr');
      } else {
        codigos.push('NO_SOPORTADO');
        escribir(MSG.noSoportado(analisis.error.que) + '\n', 'aula');
      }
      return resultado();
    }

    const tuberia = analisis.linea.tuberia;
    let entradaSiguiente: string | null = null;
    for (let i = 0; i < tuberia.length; i++) {
      if (op.senal?.aborted) break;
      const ultima = i === tuberia.length - 1;
      const stdin: Lector = entradaSiguiente !== null ? lectorDeTexto(entradaSiguiente) : lectorDeEntrada(op.teclado);
      const capturada = ultima ? null : { texto: '' };
      await this.ejecutarOrden(tuberia[i], {
        op,
        modo,
        stdin,
        codigos,
        aPantalla: !capturada && (op.salidaEsPantalla ?? true),
        alStdout: (t) => (capturada ? (capturada.texto += t) : escribir(t, 'stdout')),
      });
      entradaSiguiente = capturada ? capturada.texto : null;
    }
    return resultado();
  }

  private async ejecutarOrden(
    orden: Orden,
    x: {
      op: OpcionesEjecucion;
      modo: 'consola' | 'batch';
      stdin: Lector;
      codigos: CodigoError[];
      alStdout: (t: string) => void;
      aPantalla: boolean;
    },
  ): Promise<void> {
    const { op, codigos } = x;
    const stderr = (t: string) => op.salida.escribir(t, 'stderr');
    const aula = (t: string) => op.salida.escribir(t + '\n', 'aula');
    const error = (codigo: CodigoError, mensaje: string) => {
      codigos.push(codigo);
      if (mensaje !== '') stderr(mensaje + '\n');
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
        if (!ruta.ok) return error('NOMBRE_INVALIDO', MSG.nombreInvalido);
        const leido = this.vfs.leerFichero(ruta.ruta);
        if (!leido.ok) {
          return leido.error === 'ACCESO_DENEGADO'
            ? error('ACCESO_DENEGADO', MSG.accesoDenegado)
            : error('ARCHIVO_NO_ENCONTRADO', MSG.archivoNoEncontrado);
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
      if (!ruta.ok) return error('NOMBRE_INVALIDO', MSG.nombreInvalido);
      const comprobacion = this.vfs.comprobarEscritura(ruta.ruta, modo);
      if (!comprobacion.ok) {
        switch (comprobacion.error) {
          case 'RUTA_NO_ENCONTRADA': return error('RUTA_NO_ENCONTRADA', MSG.rutaNoEncontrada);
          case 'NOMBRE_INVALIDO': return error('NOMBRE_INVALIDO', MSG.nombreInvalido);
          default: return error('ACCESO_DENEGADO', MSG.accesoDenegado);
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
      await this.despachar(orden, {
        modo: x.modo,
        op,
        stdin,
        stdout: escritor(alStdout),
        stderr: escritor(stderr),
        error,
        aula,
        codigos,
        aPantalla: destinoSalida ? destinoSalida.ruta === 'con' : x.aPantalla,
      });
    } finally {
      if (destinoSalida && typeof destinoSalida.ruta === 'object' && bufferFichero !== '') {
        this.vfs.escribirFichero(destinoSalida.ruta, bufferFichero, 'anadir');
      }
    }
  }

  /** Decide qué es la orden: cambio de unidad, interna, fuera del aula, fichero o desconocida. */
  private async despachar(
    orden: Orden,
    x: {
      modo: 'consola' | 'batch';
      op: OpcionesEjecucion;
      stdin: Lector;
      stdout: Escritor;
      stderr: Escritor;
      error: (c: CodigoError, m: string) => void;
      aula: (t: string) => void;
      codigos: CodigoError[];
      aPantalla: boolean;
    },
  ): Promise<void> {
    const { nombre: token, resto: restoToken } = dividirNombre(orden.cuerpo);
    if (token === '') return; // solo redirecciones: no hace nada

    // Cambio de unidad: `D:`
    const unidad = /^([A-Za-z]):$/.exec(token);
    if (unidad && restoToken.trim() === '') {
      const letra = unidad[1].toUpperCase();
      if (!(LETRAS as readonly string[]).includes(letra)) {
        return x.error('UNIDAD_NO_ENCONTRADA', MSG.unidadNoEncontrada);
      }
      this.unidadActual = letra as Letra;
      return;
    }

    // Orden interna, también pegada a un delimitador (`cd..`, `echo.`).
    const interna = this.buscarInterna(token, restoToken);
    if (interna) {
      const estado = this.politica.estado(interna.nombre);
      if (estado.tipo === 'noAprendido') {
        x.codigos.push('NO_APRENDIDO');
        return x.aula(MSG.noAprendido(interna.nombre.toLowerCase(), estado.mision));
      }
      const ctx: ContextoOrden = {
        nombre: interna.nombre,
        resto: interna.resto,
        args: separarArgumentos(interna.resto),
        vfs: this.vfs,
        reloj: this.reloj,
        stdout: x.stdout,
        stderr: x.stderr,
        stdin: x.stdin,
        teclado: x.op.teclado,
        modo: x.modo,
        senal: x.op.senal,
        estado: this,
        error: x.error,
        aviso: (codigo, texto) => {
          x.codigos.push(codigo);
          x.aula(texto);
        },
        resolver: (t) => this.resolver(t),
        salidaAPantalla: x.aPantalla,
        altoTerminal: x.op.altoTerminal ?? 25,
        preguntar: async (texto) => {
          x.stdout.escribir(texto);
          return x.op.teclado ? x.op.teclado.leerLinea() : null;
        },
        esperar: (ms) => this.esperar(ms),
      };
      // `orden /?`: ayuda real de Windows.
      if (ctx.args[0] === '/?') {
        const clave = interna.comando.nombres[0];
        const ayuda = AYUDA[interna.nombre.toLowerCase()] ?? AYUDA[clave];
        if (ayuda) {
          x.stdout.escribir(ayuda);
          return;
        }
      }
      await interna.comando.ejecutar(ctx);
      return;
    }

    const nombreLimpio = quitarComillas(token);
    const clave = nombreLimpio.toLowerCase();

    if (FUERA_DE_AULA.has(clave)) {
      x.codigos.push('FUERA_DE_AULA');
      return x.aula(MSG.fueraDeAula(clave));
    }
    if (MISION_DE_COMANDO[clave] !== undefined) {
      // Del temario, pero aún no implementada (F2/F3).
      const estado = this.politica.estado(clave);
      if (estado.tipo === 'noAprendido') {
        x.codigos.push('NO_APRENDIDO');
        return x.aula(MSG.noAprendido(clave, estado.mision));
      }
      x.codigos.push('NO_IMPLEMENTADO');
      return x.aula(MSG.noImplementado(clave));
    }

    // Ficheros: PATHEXT en el directorio actual o con ruta (GDD 7.8).
    const fichero = this.buscarEjecutable(nombreLimpio);
    if (fichero) {
      const nodo = this.vfs.buscar(fichero);
      if (nodo?.tipo === 'fichero') {
        const ext = nodo.nombre.toLowerCase().slice(nodo.nombre.lastIndexOf('.'));
        if ((ext === '.exe' || ext === '.com') && nodo.ejecutableSimulado !== undefined) {
          x.stdout.linea(nodo.ejecutableSimulado);
          return;
        }
        if (ext === '.bat' || ext === '.cmd') {
          x.codigos.push('NO_IMPLEMENTADO');
          return x.aula(MSG.noImplementado(nodo.nombre)); // Intérprete Batch: F3
        }
        x.codigos.push('NO_SOPORTADO');
        return x.aula(MSG.abrirFichero(nodo.nombre));
      }
    }

    x.error('NO_RECONOCIDO', MSG.noReconocido(nombreLimpio));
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
