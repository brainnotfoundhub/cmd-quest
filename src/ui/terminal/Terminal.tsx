// Terminal del alumno: xterm.js + el motor, con barra de herramientas y la ventana de notepad.

import { FitAddon } from '@xterm/addon-fit';
import { Terminal as XTerm } from '@xterm/xterm';
import '@xterm/xterm/css/xterm.css';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Editor, Shell } from '../../engine';
import { Consola, type OrdenEjecutada } from './consola';
import { type DatosNotepad, Notepad } from './Notepad';
import './Terminal.css';

const CLAVE_PREFS = 'cmdq:local:terminal';

interface Preferencias {
  fuente: number;
  verde: boolean;
}

function leerPrefs(): Preferencias {
  try {
    const p = JSON.parse(localStorage.getItem(CLAVE_PREFS) ?? '{}') as Partial<Preferencias>;
    return { fuente: p.fuente ?? 16, verde: p.verde ?? false };
  } catch {
    return { fuente: 16, verde: false };
  }
}

const colores = (verde: boolean) => ({
  background: '#0c0c0c',
  foreground: verde ? '#5fdc84' : '#cccccc',
  cursor: verde ? '#5fdc84' : '#cccccc',
  selectionBackground: '#3a5a46',
  yellow: '#d9b44a',
});

export interface PropsTerminal {
  /** Escenario. Al cambiar (otro objeto), el terminal empieza de nuevo. */
  shell: Shell;
  alEjecutar?: (orden: OrdenEjecutada) => void | Promise<void>;
}

export function Terminal({ shell, alEjecutar }: PropsTerminal) {
  const contenedor = useRef<HTMLDivElement>(null);
  const consola = useRef<Consola | null>(null);
  const xterm = useRef<XTerm | null>(null);
  const ajuste = useRef<FitAddon | null>(null);
  const callback = useRef(alEjecutar);
  useLayoutEffect(() => {
    callback.current = alEjecutar;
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
      theme: colores(leerPrefs().verde),
    });
    const fit = new FitAddon();
    term.loadAddon(fit);
    term.open(contenedor.current!);
    fit.fit();
    // Ctrl+C con texto seleccionado copia; Ctrl+V pega con el navegador (GDD 7.2).
    term.attachCustomKeyEventHandler((e) => {
      if (e.type !== 'keydown' || !e.ctrlKey) return true;
      const k = e.key.toLowerCase();
      if (k === 'c' && term.hasSelection()) {
        void navigator.clipboard?.writeText(term.getSelection());
        term.clearSelection();
        return false;
      }
      if (k === 'v') return false;
      return true;
    });
    const c = new Consola(term, shell, {
      editor: editor.current,
      alEjecutar: (o) => callback.current?.(o),
    });
    term.onData((d) => c.recibir(d));
    consola.current = c;
    xterm.current = term;
    ajuste.current = fit;
    c.iniciar(shell);
    term.focus();
    const observador = new ResizeObserver(() => fit.fit());
    observador.observe(contenedor.current!);
    return () => {
      observador.disconnect();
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
      xterm.current?.focus();
    }
  }, [shell]);

  useEffect(() => {
    const term = xterm.current;
    if (!term) return;
    term.options.fontSize = prefs.fuente;
    term.options.theme = colores(prefs.verde);
    ajuste.current?.fit();
    try {
      localStorage.setItem(CLAVE_PREFS, JSON.stringify(prefs));
    } catch {
      // sin almacenamiento: no pasa nada
    }
  }, [prefs]);

  const copiar = () => {
    const t = xterm.current;
    if (t?.hasSelection()) void navigator.clipboard?.writeText(t.getSelection());
    t?.focus();
  };
  const pegar = async () => {
    try {
      const texto = await navigator.clipboard.readText();
      consola.current?.teclear(texto);
    } catch {
      // El navegador no deja leer el portapapeles: Ctrl+V sí funciona.
    }
    xterm.current?.focus();
  };

  return (
    <div className="terminal">
      <div className="terminal__barra" role="toolbar" aria-label="Herramientas del terminal">
        <button type="button" onClick={copiar} title="Copiar la selección (Ctrl+C)">
          Copiar
        </button>
        <button type="button" onClick={() => void pegar()} title="Pegar (Ctrl+V)">
          Pegar
        </button>
        <button
          type="button"
          onClick={() => {
            consola.current?.limpiarPantalla();
            xterm.current?.focus();
          }}
          title="Limpiar la pantalla"
        >
          Limpiar
        </button>
        <button type="button" onClick={() => setPrefs((p) => ({ ...p, fuente: Math.max(10, p.fuente - 1) }))} aria-label="Reducir la letra">
          A−
        </button>
        <button type="button" onClick={() => setPrefs((p) => ({ ...p, fuente: Math.min(28, p.fuente + 1) }))} aria-label="Aumentar la letra">
          A+
        </button>
        <label className="terminal__verde">
          <input type="checkbox" checked={prefs.verde} onChange={(e) => setPrefs((p) => ({ ...p, verde: e.target.checked }))} />
          Terminal verde
        </label>
      </div>
      <div className="terminal__marco" onClick={() => xterm.current?.focus()}>
        <div className="terminal__pantalla" ref={contenedor} />
      </div>
      {notepad && <Notepad datos={notepad.datos} alCerrar={notepad.cerrar} />}
    </div>
  );
}
