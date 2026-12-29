// Terminal del alumno: xterm.js + el motor, con barra de herramientas y la ventana de notepad.

import { FitAddon } from '@xterm/addon-fit';
import { Terminal as XTerm } from '@xterm/xterm';
import '@xterm/xterm/css/xterm.css';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Editor, Shell } from '../../engine';
import { Consola, type OrdenEjecutada } from './consola';
import { type DatosNotepad, Notepad } from './Notepad';
import { bloquearPortapapeles, bloquearSeleccion } from './sinPortapapeles';
import './Terminal.css';

const CLAVE_PREFS = 'cmdq:local:terminal';

interface Preferencias {
  fuente: number;
}

function leerPrefs(): Preferencias {
  try {
    const p = JSON.parse(localStorage.getItem(CLAVE_PREFS) ?? '{}') as Partial<Preferencias>;
    return { fuente: p.fuente ?? 16 };
  } catch {
    return { fuente: 16 };
  }
}

// El terminal siempre es verde (decisión del profesor, 05/12/2026).
// Estilo «La nave»: fondo transparente para que se vea la pantalla del monitor CRT (Terminal.css).
const COLORES = {
  background: '#00000000',
  foreground: '#3dff72',
  cursor: '#3dff72',
  yellow: '#d9b44a',
};

export interface PropsTerminal {
  /** Escenario. Al cambiar (otro objeto), el terminal empieza de nuevo. */
  shell: Shell;
  alEjecutar?: (orden: OrdenEjecutada) => void | Promise<void>;
  /**
   * `exit` en el prompt: salir de la pantalla. Devuelve `false` si la pantalla se queda abierta
   * (p. ej. pide confirmación); entonces vuelve el prompt. Si devuelve un texto, se queda abierta
   * y el texto sale como aviso [Aula].
   */
  alSalir?: () => void | boolean | string;
  /** Mientras habla el Tutor no se puede escribir en la consola. */
  bloqueado?: boolean;
}

export function Terminal({ shell, alEjecutar, alSalir, bloqueado = false }: PropsTerminal) {
  const contenedor = useRef<HTMLDivElement>(null);
  const consola = useRef<Consola | null>(null);
  const xterm = useRef<XTerm | null>(null);
  const ajuste = useRef<FitAddon | null>(null);
  const callback = useRef(alEjecutar);
  const salir = useRef(alSalir);
  const bloqueadoRef = useRef(bloqueado);
  useLayoutEffect(() => {
    callback.current = alEjecutar;
    salir.current = alSalir;
    bloqueadoRef.current = bloqueado;
  });
  const [notepad, setNotepad] = useState<{ datos: DatosNotepad; cerrar: () => void } | null>(null);
  const [prefs, setPrefs] = useState(leerPrefs);

  // El editor de notepad: abre la ventana y resuelve al cerrarla.
  const editor = useRef<Editor>({
    abrir: (datos) =>
      new Promise<void>((resolver) => {
        setNotepad({
          datos,
          cerrar: () => {
            setNotepad(null);
            resolver();
            requestAnimationFrame(() => xterm.current?.focus());
          },
        });
      }),
  });

  useEffect(() => {
    const term = new XTerm({
      fontFamily: "'Cascadia Mono', 'Cascadia Code', Consolas, 'Courier New', monospace",
      fontSize: leerPrefs().fuente,
      cursorBlink: true,
      cursorStyle: 'underline',
      scrollback: 3000,
      theme: COLORES,
      allowTransparency: true,
    });
    const fit = new FitAddon();
    term.loadAddon(fit);
    term.open(contenedor.current!);
    fit.fit();
    // Sin copiar ni pegar. Ctrl+C siempre interrumpe; Ctrl+V no llega a la consola.
    const permitirPortapapeles = bloquearPortapapeles(contenedor.current!);
    const permitirSeleccion = bloquearSeleccion(contenedor.current!, () => term.focus());
    term.attachCustomKeyEventHandler((e) => !(e.ctrlKey && e.key.toLowerCase() === 'v'));
    const c = new Consola(term, shell, {
      editor: editor.current,
      alEjecutar: (o) => callback.current?.(o),
      alSalir: () => {
        if (!salir.current) return 'sin-salida';
        const r = salir.current();
        if (typeof r === 'string') return { aviso: r };
        return r === false ? 'sigue' : 'cerrada';
      },
    });
    term.onData((d) => {
      if (!bloqueadoRef.current) c.recibir(d);
    });
    consola.current = c;
    xterm.current = term;
    ajuste.current = fit;
    c.iniciar(shell);
    if (!bloqueadoRef.current) term.focus();
    const observador = new ResizeObserver(() => fit.fit());
    observador.observe(contenedor.current!);
    return () => {
      observador.disconnect();
      permitirPortapapeles();
      permitirSeleccion();
      term.dispose();
      consola.current = null;
    };
    // El terminal se crea una vez; el escenario cambia en el efecto de abajo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const c = consola.current;
    if (c && c.shellActual !== shell) {
      setNotepad(null);
      c.iniciar(shell);
      if (!bloqueadoRef.current) xterm.current?.focus();
    }
  }, [shell]);

  useEffect(() => {
    if (bloqueado) xterm.current?.blur();
    else xterm.current?.focus();
  }, [bloqueado]);

  useEffect(() => {
    const term = xterm.current;
    if (!term) return;
    term.options.fontSize = prefs.fuente;
    ajuste.current?.fit();
    try {
      localStorage.setItem(CLAVE_PREFS, JSON.stringify(prefs));
    } catch {
      // sin almacenamiento: no pasa nada
    }
  }, [prefs]);

  return (
    <div className="terminal">
      <div className="terminal__barra" role="toolbar" aria-label="Herramientas del terminal">
        <span className="terminal__rotulo" aria-hidden={!shell.administrador}>
          <span className="terminal__led" /> {shell.administrador ? 'Administrador: Símbolo del sistema' : 'Enlace con la Matrix'}
        </span>
        <button type="button" onClick={() => setPrefs((p) => ({ ...p, fuente: Math.max(10, p.fuente - 1) }))} aria-label="Reducir la letra">
          A−
        </button>
        <button type="button" onClick={() => setPrefs((p) => ({ ...p, fuente: Math.min(28, p.fuente + 1) }))} aria-label="Aumentar la letra">
          A+
        </button>
      </div>
      <div className="terminal__marco" onClick={() => xterm.current?.focus()}>
        <div className="terminal__pantalla" ref={contenedor} />
      </div>
      {notepad && <Notepad datos={notepad.datos} alCerrar={notepad.cerrar} />}
    </div>
  );
}
