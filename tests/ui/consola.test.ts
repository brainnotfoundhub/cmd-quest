// oxlint-disable no-control-regex
// La consola web sin navegador: un terminal falso que guarda lo que se escribe.

import { describe, expect, it } from 'vitest';
import type { Terminal } from '@xterm/xterm';
import { Shell, Vfs } from '../../src/engine';
import { Consola, type OrdenEjecutada } from '../../src/ui/terminal/consola';
import { EditorLinea } from '../../src/ui/terminal/editorLinea';
import { completar } from '../../src/ui/terminal/completar';

function montar() {
  let pantalla = '';
  const term = {
    cols: 80,
    rows: 25,
    write: (s: string) => void (pantalla += s),
    reset: () => void (pantalla = ''),
    clear: () => {},
  } as unknown as Terminal;
  const vfs = new Vfs({ C: { Scripts: { 'b.txt': 'viejo\n' }, 'Program Files': {} } });
  const shell = new Shell({ vfs, cwdInicial: 'C:\\Scripts', esperar: async () => {} });
  const ordenes: OrdenEjecutada[] = [];
  const consola = new Consola(term, shell, { editor: { abrir: async () => {} }, alEjecutar: (o) => void ordenes.push(o) });
  consola.iniciar(shell, false);
  /** Texto visible aproximado: sin secuencias de escape. */
  const texto = () => pantalla.replace(/\x1b\[[0-9;]*[A-Za-z]/g, '').replace(/\r/g, '');
  const esperar = () => new Promise((r) => setTimeout(r, 0));
  return { consola, vfs, shell, ordenes, texto, esperar, limpiar: () => void (pantalla = '') };
}

describe('consola web', () => {
  it('ejecuta órdenes con línea en blanco antes del prompt', async () => {
    const c = montar();
    c.consola.recibir('echo hola\r');
    await c.esperar();
    // La línea se redibuja en cada tecla: se mira lo que sale tras Enter.
    expect(c.texto()).toMatch(/echo hola\nhola\n\nC:\\Scripts>$/);
    expect(c.ordenes.map((o) => o.linea)).toEqual(['echo hola']);
  });

  it('copy con: Ctrl+Z y Enter; pregunta al sobrescribir', async () => {
    const c = montar();
    c.consola.recibir('copy con b.txt\r');
    await c.esperar();
    c.consola.recibir('nueva\r');
    await c.esperar();
    c.consola.recibir('S\r');
    await c.esperar();
    c.consola.recibir('\x1a\r');
    await c.esperar();
    expect(c.texto()).toContain('nueva\n¿Sobrescribir b.txt? (Sí/No/Todo): S\n^Z\n        1 archivo(s) copiado(s).\n');
    const n = c.vfs.buscar({ unidad: 'C', partes: ['Scripts', 'b.txt'] });
    expect(n?.tipo === 'fichero' && n.contenido).toBe('nueva\n');
  });

  it('Ctrl+C en la línea de órdenes y durante pause', async () => {
    const c = montar();
    c.consola.recibir('dir');
    c.consola.recibir('\x03');
    expect(c.texto()).toMatch(/dir\^C\nC:\\Scripts>$/);
    c.vfs.aplicarSemilla({ C: { Scripts: { 'p.bat': '@echo off\npause\necho no\n' } } });
    c.limpiar();
    c.consola.recibir('p\r');
    await c.esperar();
    c.consola.recibir('\x03');
    await c.esperar();
    c.consola.recibir('S\r');
    await c.esperar();
    expect(c.texto()).toBe('p\nPresione una tecla para continuar . . . \n¿Desea terminar el trabajo por lotes (S/N)? S\n\nC:\\Scripts>');
  });

  it('historial con flechas y Esc borra la línea', async () => {
    const c = montar();
    c.consola.recibir('ver\r');
    await c.esperar();
    c.consola.recibir('\x1b[A\r');
    await c.esperar();
    expect(c.ordenes.map((o) => o.linea)).toEqual(['ver', 'ver']);
    c.consola.recibir('abc\x1b\r');
    await c.esperar();
    expect(c.ordenes.length).toBe(2);
  });
});

describe('Tab', () => {
  it('completa órdenes y nombres, con comillas si hay espacios', () => {
    const { shell } = montar();
    expect(completar('xco', shell)?.candidatos).toEqual(['xcopy']);
    expect(completar('type b', shell)?.candidatos).toEqual(['b.txt']);
    expect(completar('cd \\Pro', shell)?.candidatos).toEqual(['"\\Program Files"']);
    expect(completar('type zz', shell)).toBeNull();
  });
});

describe('edición de línea', () => {
  it('inserta en medio y mueve el cursor entre filas', () => {
    const e = new EditorLinea(10, 8);
    e.insertar('abcd');
    e.izquierda();
    e.izquierda();
    expect(e.insertar('X')).toContain('abXcd');
    expect(e.texto).toBe('abXcd');
    expect(e.cursor).toBe(3);
    // 8 + 3 = columna 11: fila 1, columna 1
    expect(e.columnaFinal()).toBe(3);
    expect(e.inicio()).toMatch(/\x1b\[1A\r/);
  });

  it('Ctrl+Z se ve como ^Z', () => {
    const e = new EditorLinea(80, 0);
    expect(e.insertar('\x1a')).toContain('^Z');
  });
});
