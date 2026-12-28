// Une xterm.js con el motor (GDD 7.2): edición de línea, historial, Tab, Ctrl+C, lecturas
// del teclado que piden las órdenes (S/N, set /p, pause, copy con) y la salida en pantalla.

import type { Terminal } from '@xterm/xterm';
import {
  type Editor,
  type Entrada,
  type Flujo,
  Interrupcion,
  type ResultadoLinea,
  type Salida,
  type Shell,
  VERSION_WINDOWS,
} from '../../engine';
import { type Completado, completar } from './completar';
import { EditorLinea } from './editorLinea';

export interface OrdenEjecutada {
  linea: string;
  resultado: ResultadoLinea;
  /** Todo lo que salió en pantalla con la orden. */
  salida: string;
}

export interface OpcionesConsola {
  editor: Editor;
  /** Se llama tras cada orden, antes de mostrar el prompt (validación del reto). */
  alEjecutar?: (orden: OrdenEjecutada) => void | Promise<void>;
  /**
   * `exit` escrito en el prompt: cierra la pantalla (misión, Laboratorio…). Se llama después de
   * `alEjecutar`, con el avance ya guardado. Devuelve `'cerrada'` si la pantalla se cierra,
   * `'sigue'` si se queda (p. ej. la Prueba pide confirmación) y `'sin-salida'` si la pantalla no
   * sabe salir: entonces el terminal sigue abierto con un aviso.
   */
  alSalir?: () => 'cerrada' | 'sigue' | 'sin-salida' | { aviso: string };
}

type Modo = 'ocupado' | 'comando' | 'linea' | 'tecla';

const AMARILLO = '\x1b[33m';
const NORMAL = '\x1b[0m';
/** Teclas: secuencias de escape completas o un carácter. */
// oxlint-disable-next-line no-control-regex
const TECLAS = /\x1b\[[0-9;]*[~A-Za-z]|\x1bO[A-Za-z]|\x1b|[\s\S]/g;

export const CABECERA = `${VERSION_WINDOWS}\n(c) Microsoft Corporation. Todos los derechos reservados.\n`;

export class Consola {
  private term: Terminal;
  private shell: Shell;
  private opciones: OpcionesConsola;
  private modo: Modo = 'ocupado';
  private cola: string[] = [];
  private procesando = false;
  private ed: EditorLinea;
  private resolverLectura: ((v: string | null) => void) | null = null;
  private interrupcion = new Interrupcion();
  private col = 0;
  private tab: (Completado & { texto: string }) | null = null;
  /** Cambia con cada escenario nuevo: las órdenes de un escenario anterior ya no pintan. */
  private generacion = 0;

  constructor(term: Terminal, shell: Shell, opciones: OpcionesConsola) {
    this.term = term;
    this.shell = shell;
    this.opciones = opciones;
    this.ed = new EditorLinea(term.cols, 0);
  }

  get shellActual(): Shell {
    return this.shell;
  }

  setOpciones(opciones: OpcionesConsola): void {
    this.opciones = opciones;
  }

  /** Empieza (o vuelve a empezar con otro escenario): pantalla limpia, cabecera y prompt. */
  iniciar(shell: Shell = this.shell, cabecera = true): void {
    this.generacion++;
    this.shell = shell;
    this.cola = [];
    // Una lectura pendiente del escenario anterior termina sin respuesta.
    const pendiente = this.resolverLectura;
    this.resolverLectura = null;
    if (pendiente) {
      this.interrupcion.pedir();
      pendiente(null);
    }
    this.term.reset();
    // xterm escribe en diferido: si queda salida pendiente de la última orden, se borra también.
    this.term.write('\x1b[0m\x1b[2J\x1b[3J\x1b[H');
    this.col = 0;
    if (cabecera) this.escribir(CABECERA + '\n', 'stdout');
    this.mostrarPrompt(false);
  }

  /** Datos de xterm (`term.onData`): teclas, pegar… */
  recibir(datos: string): void {
    if (datos === '\x03') return this.ctrlC();
    // Pegar con varias líneas: cada salto es un Enter.
    for (const t of datos.replace(/\r\n|\n/g, '\r').match(TECLAS) ?? []) this.cola.push(t);
    void this.procesar();
  }

  /** Ctrl+C sin texto seleccionado: interrumpe (GDD 7.2). */
  private ctrlC(): void {
    this.cola = [];
    if (this.modo === 'comando') {
      this.escribirCrudo(this.ed.alFinal() + '^C\r\n');
      this.col = 0;
      this.mostrarPrompt(false);
      return;
    }
    this.interrupcion.pedir();
    if (this.modo === 'linea' || this.modo === 'tecla') {
      if (this.modo === 'linea') this.escribirCrudo(this.ed.alFinal());
      this.terminarLectura(null);
    }
  }

  private async procesar(): Promise<void> {
    if (this.procesando) return;
    this.procesando = true;
    try {
      while (this.cola.length > 0 && this.modo !== 'ocupado') this.tecla(this.cola.shift()!);
    } finally {
      this.procesando = false;
    }
  }

  private tecla(t: string): void {
    if (this.modo === 'tecla') {
      this.terminarLectura(t);
      return;
    }
    const enComando = this.modo === 'comando';
    if (t !== '\t' && t !== '\x1b[Z') this.tab = null;
    switch (t) {
      case '\r':
        return enComando ? this.enter() : this.finLinea();
      case '\x7f':
      case '\b':
        return this.escribirCrudo(this.ed.borrarAtras());
      case '\x1b[3~':
        return this.escribirCrudo(this.ed.suprimir());
      case '\x1b[D':
        return this.escribirCrudo(this.ed.izquierda());
      case '\x1b[C':
        return this.escribirCrudo(this.ed.derecha());
      case '\x1b[H':
      case '\x1b[1~':
      case '\x1bOH':
        return this.escribirCrudo(this.ed.inicio());
      case '\x1b[F':
      case '\x1b[4~':
      case '\x1bOF':
        return this.escribirCrudo(this.ed.fin());
      case '\x1b':
        return this.escribirCrudo(this.ed.poner('')); // Esc borra la línea, como en CMD
      case '\x1a':
      case '\x1b[17~': // F6
        return this.escribirCrudo(this.ed.insertar('\x1a'));
      case '\x1b[A':
        if (enComando) {
          const h = this.shell.historial.anterior();
          if (h !== null) this.escribirCrudo(this.ed.poner(h));
        }
        return;
      case '\x1b[B':
        if (enComando) {
          const h = this.shell.historial.siguiente();
          if (h !== null) this.escribirCrudo(this.ed.poner(h));
        }
        return;
      case '\t':
      case '\x1b[Z':
        if (enComando) this.tabulador(t === '\x1b[Z' ? -1 : 1);
        return;
    }
    if (t.startsWith('\x1b') || t < ' ') return; // otras teclas de control: nada
    this.escribirCrudo(this.ed.insertar(t));
  }

  private tabulador(paso: number): void {
    if (this.tab && this.tab.texto === this.ed.texto) {
      const n = this.tab.candidatos.length;
      this.tab.indice = (this.tab.indice + paso + n) % n;
    } else {
      const c = completar(this.ed.texto, this.shell);
      if (!c) return;
      this.tab = { ...c, texto: '' };
      if (paso < 0) this.tab.indice = c.candidatos.length - 1;
    }
    const texto = this.tab.antes + this.tab.candidatos[this.tab.indice];
    this.tab.texto = texto;
    this.escribirCrudo(this.ed.poner(texto));
  }

  private enter(): void {
    const linea = this.ed.texto;
    this.escribirCrudo(this.ed.alFinal() + '\r\n');
    this.col = 0;
    if (linea.trim() === '') {
      this.mostrarPrompt(false);
      return;
    }
    this.modo = 'ocupado';
    void this.ejecutar(linea);
  }

  private finLinea(): void {
    const texto = this.ed.texto;
    this.escribirCrudo(this.ed.alFinal() + '\r\n');
    this.col = 0;
    this.terminarLectura(texto);
  }

  private terminarLectura(valor: string | null): void {
    const r = this.resolverLectura;
    this.resolverLectura = null;
    this.modo = 'ocupado';
    r?.(valor);
  }

  private async ejecutar(linea: string): Promise<void> {
    const generacion = this.generacion;
    let texto = '';
    const salida: Salida = {
      escribir: (t, flujo) => {
        if (generacion !== this.generacion) return;
        texto += t;
        this.escribir(t, flujo);
      },
      limpiar: () => {
        if (generacion === this.generacion) this.limpiar();
      },
    };
    let resultado: ResultadoLinea;
    try {
      resultado = await this.shell.ejecutar(linea, {
        salida,
        teclado: this.entrada,
        interrupcion: this.interrupcion,
        editor: this.opciones.editor,
        altoTerminal: this.term.rows,
      });
    } catch (e) {
      console.error(e);
      salida.escribir('[Aula] Error interno del simulador. Avisa al profesor.\n', 'aula');
      resultado = { codigos: [], limpiar: false, salir: false, hechos: [] };
    }
    if (generacion !== this.generacion) return;
    if (resultado.limpiar) this.limpiar();
    // `exit` dentro de un .bat: en Windows cerraría la ventana, pero aquí solo acaba el script,
    // para no sacar al alumno de la misión al probar sus scripts.
    const desdeScript = resultado.hechos.some((h) => h.t === 'script');
    if (resultado.salir && desdeScript) {
      salida.escribir('[Aula] En Windows, exit dentro de un .bat cerraría la ventana de CMD. Aquí solo termina el script. Para acabar un script sin cerrar nada se usa exit /b.\n', 'aula');
    }
    await this.opciones.alEjecutar?.({ linea, resultado, salida: texto });
    // `exit` cierra aunque la orden haya cambiado de escenario (p. ej. el último paso del tutorial).
    const r = resultado.salir && !desdeScript ? (this.opciones.alSalir?.() ?? 'sin-salida') : null;
    if (r === 'cerrada' || generacion !== this.generacion) return;
    if (r) {
      if (typeof r === 'object') salida.escribir(`${r.aviso}\n`, 'aula');
      if (r === 'sin-salida') salida.escribir('[Aula] En Windows, exit cerraría la ventana de CMD. Aquí el terminal sigue abierto.\n', 'aula');
    }
    this.mostrarPrompt(!resultado.limpiar);
  }

  /** Teclado para las órdenes que preguntan. */
  private entrada: Entrada = {
    leerLinea: () =>
      new Promise((resolver) => {
        if (this.interrupcion.pendiente) return resolver(null);
        this.resolverLectura = resolver;
        this.ed = new EditorLinea(this.term.cols, this.col);
        this.modo = 'linea';
        void this.procesar();
      }),
    leerTecla: () =>
      new Promise((resolver) => {
        if (this.interrupcion.pendiente) return resolver(null);
        this.resolverLectura = resolver;
        this.modo = 'tecla';
        void this.procesar();
      }),
    cancelar: () => {
      const pendiente = this.resolverLectura;
      if (!pendiente) return;
      this.resolverLectura = null;
      this.modo = 'ocupado';
      pendiente(null);
    },
  };

  private mostrarPrompt(lineaEnBlanco: boolean): void {
    if (lineaEnBlanco) this.escribirCrudo('\r\n');
    if (lineaEnBlanco) this.col = 0;
    // Con `echo off` en la consola, CMD no muestra el prompt.
    if (this.shell.eco) this.escribir(this.shell.textoPrompt(), 'stdout');
    this.ed = new EditorLinea(this.term.cols, this.col);
    this.interrupcion.atender();
    this.modo = 'comando';
    void this.procesar();
  }

  /** Texto del motor (`\n`) a la pantalla. Los avisos [Aula] van en otro color (GDD 6.5). */
  private escribir(t: string, flujo: Flujo): void {
    const fin = t.lastIndexOf('\n');
    this.col = fin >= 0 ? (t.length - fin - 1) % this.term.cols : (this.col + t.length) % this.term.cols;
    const crudo = t.replace(/\n/g, '\r\n');
    this.term.write(flujo === 'aula' ? AMARILLO + crudo + NORMAL : crudo);
  }

  private escribirCrudo(s: string): void {
    if (s) this.term.write(s);
  }

  limpiar(): void {
    this.term.clear();
    this.term.write('\x1b[2J\x1b[H');
    this.col = 0;
  }
}
