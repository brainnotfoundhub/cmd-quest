// Comportamiento de la F2 que no sale en las capturas (marcado [Sin captura] en el código)
// o que depende de la pantalla.

import { describe, expect, it } from 'vitest';
import { type Entrada, SalidaCapturada, rutaAbsoluta } from '../../src/engine';
import { nombreConPatron } from '../../src/engine/commands/ficheros';
import { crearShell, ejecutar } from './ayudante';

const leer = (vfs: ReturnType<typeof crearShell>['vfs'], ruta: string) => {
  const r = vfs.leerFichero(rutaAbsoluta(ruta));
  return r.ok ? r.valor : null;
};

describe('tree en pantalla', () => {
  it('dibuja con ├───, └─── y │', async () => {
    const { shell } = crearShell({ semilla: { C: { a: { uno: { dos: {} }, tres: {} } } }, cwd: 'C:\\a' });
    const r = await ejecutar(shell, 'tree');
    expect(r.salida.stdout).toBe(
      'Listado de rutas de carpetas\nEl número de serie del volumen es 4A2F-91C3\nC:.\n├───tres\n└───uno\n    └───dos\n',
    );
  });

  it('carpeta sin subcarpetas', async () => {
    const { shell } = crearShell({ semilla: { C: { a: { 'f.txt': 'x' } } }, cwd: 'C:\\a' });
    expect((await ejecutar(shell, 'tree /f')).salida.stdout).toContain('    f.txt\n    \nNo existe ninguna subcarpeta \n\n');
  });
});

describe('more en pantalla', () => {
  it('pagina con -- Más -- y para con q', async () => {
    const { shell } = crearShell({ semilla: { C: { a: { 'n.txt': Array.from({ length: 10 }, (_, i) => `l${i}`).join('\n') } } }, cwd: 'C:\\a' });
    const teclas = [' ', 'q'];
    const teclado: Entrada = { leerLinea: async () => null, leerTecla: async () => teclas.shift() ?? null };
    const salida = new SalidaCapturada();
    await shell.ejecutar('more n.txt', { salida, teclado, altoTerminal: 4 });
    const visibles = salida.stdout.replace(/-- Más --\r {9}\r/g, '|');
    expect(visibles).toBe('l0\nl1\nl2\n|l3\nl4\nl5\n|');
  });
});

describe('dir', () => {
  it('sin etiqueta de volumen', async () => {
    const { shell } = crearShell();
    expect((await ejecutar(shell, 'dir')).salida.stdout).toMatch(/^ El volumen de la unidad C no tiene etiqueta\.\n/);
  });

  it('carpeta padre inexistente', async () => {
    const { shell } = crearShell();
    expect((await ejecutar(shell, 'dir C:\\no\\existe')).salida.stderr).toBe('El sistema no puede encontrar la ruta especificada.\n');
  });

  it('en la raíz no hay . ni ..', async () => {
    const { shell } = crearShell();
    const r = await ejecutar(shell, 'dir /a C:\\');
    expect(r.salida.stdout).not.toMatch(/<DIR>\s+\.\.?\n/);
  });
});

describe('ficheros', () => {
  it('ren con comodines', () => {
    expect(nombreConPatron('uno.txt', '*.bak')).toBe('uno.bak');
    expect(nombreConPatron('foto1.jpg', 'img?.*')).toBe('imgo.jpg');
    expect(nombreConPatron('notas.txt', 'notas.*')).toBe('notas.txt');
    expect(nombreConPatron('LEEME', '*.txt')).toBe('LEEME.txt');
  });

  it('copy de varios ficheros a uno: los une', async () => {
    const { shell, vfs } = crearShell({ semilla: { C: { a: { '1.txt': 'uno\n', '2.txt': 'dos\n' } } }, cwd: 'C:\\a' });
    const r = await ejecutar(shell, 'copy *.txt todo.log');
    expect(r.salida.stdout).toBe('1.txt\n2.txt\n        1 archivo(s) copiado(s).\n');
    expect(leer(vfs, 'C:\\a\\todo.log')).toBe('uno\ndos\n');
  });

  it('copy a una carpeta que no existe', async () => {
    const { shell } = crearShell({ semilla: { C: { a: { '1.txt': 'uno\n' } } }, cwd: 'C:\\a' });
    const r = await ejecutar(shell, 'copy 1.txt no\\x.txt');
    expect(r.salida.texto).toBe('El sistema no puede encontrar la ruta especificada.\n        0 archivo(s) copiado(s).\n');
  });

  it('copy conserva la fecha del origen y entre unidades', async () => {
    const { shell, vfs } = crearShell({
      semilla: { C: { a: { 'f.txt': { contenido: 'x', mtime: '01/02/2026 08:30' } } }, E: {} },
      cwd: 'C:\\a',
    });
    await ejecutar(shell, 'copy f.txt E:\\');
    expect(vfs.buscar(rutaAbsoluta('E:\\f.txt'))?.mtime).toEqual(new Date(2026, 1, 1, 8, 30));
  });

  it('copy con la unión con + avisa', async () => {
    const { shell } = crearShell();
    expect((await ejecutar(shell, 'copy a+b c')).codigos).toEqual(['NO_SOPORTADO']);
  });

  it('del *.txt no pregunta y avisa de cada solo lectura', async () => {
    const { shell, vfs } = crearShell({
      semilla: { C: { a: { 'a.txt': 'x', 'b.txt': { contenido: 'y', attrs: 'ar' } } } },
      cwd: 'C:\\a',
    });
    const r = await ejecutar(shell, 'del *.txt');
    expect(r.salida.stderr).toBe('C:\\a\\b.txt\nAcceso denegado.\n');
    expect(leer(vfs, 'C:\\a\\a.txt')).toBeNull();
  });

  it('rd no borra la carpeta actual', async () => {
    const { shell } = crearShell({ semilla: { C: { a: { b: {} } } }, cwd: 'C:\\a\\b' });
    expect((await ejecutar(shell, 'rd /s /q C:\\a')).codigos).toEqual(['ACCESO_DENEGADO']);
  });

  it('move renombra si el destino no existe', async () => {
    const { shell, vfs } = crearShell({ semilla: { C: { a: { 'f.txt': 'x' } } }, cwd: 'C:\\a' });
    expect((await ejecutar(shell, 'move f.txt g.txt')).salida.stdout).toBe('Se han movido         1 archivos.\n');
    expect(leer(vfs, 'C:\\a\\g.txt')).toBe('x');
  });

  it('attrib +h y +r, y attrib de una carpeta', async () => {
    const { shell, vfs } = crearShell({ semilla: { C: { a: { 'f.txt': 'x', sub: {} } } }, cwd: 'C:\\a' });
    await ejecutar(shell, 'attrib +h +r f.txt');
    expect(vfs.buscar(rutaAbsoluta('C:\\a\\f.txt'))?.attrs).toMatchObject({ h: true, r: true });
    await ejecutar(shell, 'attrib +h sub');
    expect(vfs.buscar(rutaAbsoluta('C:\\a\\sub'))?.attrs.h).toBe(true);
    expect((await ejecutar(shell, 'attrib C:\\no\\x.txt')).salida.stderr).toBe('No se encuentra la ruta de acceso: C:\\no\\x.txt\n');
  });

  it('xcopy con comodín y /s filtra también en las subcarpetas y conserva el árbol', async () => {
    const { shell, vfs } = crearShell({ semilla: { C: { p: { 'a.txt': '1', 'b.bat': '2', s: { 'c.txt': '3', 'd.bat': '4' }, v: { 'e.bat': '5' } } }, E: {} }, cwd: 'C:\\' });
    const { salida } = await ejecutar(shell, 'xcopy C:\\p\\*.txt E:\\t /s /i');
    expect(salida.texto).toBe('C:\\p\\a.txt\nC:\\p\\s\\c.txt\n2 archivo(s) copiado(s)\n');
    expect(vfs.buscar(rutaAbsoluta('E:\\t\\s\\c.txt'))?.tipo).toBe('fichero');
    for (const n of ['b.bat', 's\\d.bat', 'v']) expect(vfs.buscar(rutaAbsoluta(`E:\\t\\${n}`)) ?? null, n).toBeNull();
  });

  it('xcopy no copia ocultos ni de sistema', async () => {
    const { shell, vfs } = crearShell({
      semilla: { C: { p: { 'a.txt': 'a', 'o.txt': { contenido: 'o', attrs: 'h' } } }, E: {} },
      cwd: 'C:\\',
    });
    await ejecutar(shell, 'xcopy C:\\p E:\\p /i');
    expect(leer(vfs, 'E:\\p\\a.txt')).toBe('a');
    expect(leer(vfs, 'E:\\p\\o.txt')).toBeNull();
  });
});

describe('sistema', () => {
  it('prompt y prompt sin argumentos', async () => {
    const { shell } = crearShell();
    await ejecutar(shell, 'prompt Neo$G');
    expect(shell.textoPrompt()).toBe('Neo>');
    await ejecutar(shell, 'prompt');
    expect(shell.textoPrompt()).toBe('C:\\CMDQUEST_PRUEBA>');
  });

  it('date con una fecha da error de privilegios; sin entrada no hace nada', async () => {
    const { shell } = crearShell();
    expect((await ejecutar(shell, 'date 05/12/2026')).codigos).toEqual(['PRIVILEGIO']);
    expect((await ejecutar(shell, 'date')).salida.texto).toBe('La fecha actual es: 04/12/2026 \nEscriba la nueva fecha: (dd-mm-aa) ');
  });

  it('systeminfo con datos ficticios y | find', async () => {
    const vfsShell = crearShell();
    const r = await ejecutar(vfsShell.shell, 'systeminfo | find "Nombre de host"');
    expect(r.salida.stdout).toMatch(/^Nombre de host:\s+AULA-PC\n$/);
  });

  it('exit pide cerrar el terminal', async () => {
    const { shell } = crearShell();
    expect((await ejecutar(shell, 'exit')).salir).toBe(true);
  });

  it('help de una orden que no está', async () => {
    const { shell } = crearShell();
    expect((await ejecutar(shell, 'help ping')).salida.stdout).toBe(
      'Este comando no es compatible con la utilidad de ayuda. Pruebe "PING /?".\n',
    );
  });

  it('nano no existe en Windows', async () => {
    const { shell } = crearShell();
    expect((await ejecutar(shell, 'nano f.txt')).codigos).toEqual(['NO_RECONOCIDO']);
  });
});
