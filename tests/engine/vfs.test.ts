import { describe, expect, it } from 'vitest';
import {
  Vfs,
  compararNtfs,
  crearComodin,
  deserializarVfs,
  nombreValido,
  rutaAbsoluta,
  serializarVfs,
} from '../../src/engine';
import { relojFijo } from './ayudante';

const R = rutaAbsoluta;

describe('nombres', () => {
  it('rechaza caracteres prohibidos y nombres reservados', () => {
    for (const n of ['a?b', 'a*b', 'a:b', 'a"b', 'a<b', 'a>b', 'a|b', 'con', 'NUL', 'com1', 'lpt9.txt', 'aux.log', '']) {
      expect(nombreValido(n), n).toBe(false);
    }
    for (const n of ['notas.txt', 'carpeta con espacios', 'console', 'com10', 'año.txt']) {
      expect(nombreValido(n), n).toBe(true);
    }
  });

  it('ordena como NTFS: mayúsculas por código de carácter', () => {
    // Captura real: capturas_x va antes que captura_x.bat porque 'S' < '_'.
    const nombres = ['captura_x.bat', 'capturas_x', 'Zeta', 'alfa', '_b', 'Beta'];
    expect([...nombres].sort(compararNtfs)).toEqual(['alfa', 'Beta', 'capturas_x', 'captura_x.bat', 'Zeta', '_b']);
  });

  it('comodines: * cualquier cosa, ? exactamente un carácter, *.* todo', () => {
    expect(crearComodin('*.txt')('NOTAS.TXT')).toBe(true);
    expect(crearComodin('*.txt')('notas.txt.bak')).toBe(false);
    expect(crearComodin('fot?.jpg')('foto.jpg')).toBe(true);
    expect(crearComodin('fot?.jpg')('fot.jpg')).toBe(false);
    expect(crearComodin('*.*')('LEEME')).toBe(true);
    expect(crearComodin('a[1].txt')('a[1].txt')).toBe(true);
  });
});

describe('Vfs', () => {
  const nuevo = () =>
    new Vfs(
      {
        C: {
          Users: { Alumno: { 'notas.txt': 'hola\nadiós', Documents: {} } },
          'oculto.txt': { contenido: 'x', attrs: 'h' },
          'virus.exe': { contenido: 'MZ', attrs: 'rhs', exe: 'Te he infectado.', mtime: '03/12/2026 10:14' },
        },
        E: {},
      },
      { reloj: relojFijo() },
    );

  it('carga la semilla con atributos, fechas y ejecutables simulados', () => {
    const vfs = nuevo();
    const v = vfs.buscar(R('C:\\VIRUS.EXE'));
    expect(v?.tipo).toBe('fichero');
    if (v?.tipo !== 'fichero') return;
    expect(v.attrs).toEqual({ r: true, h: true, a: false, s: true });
    expect(v.ejecutableSimulado).toBe('Te he infectado.');
    expect(v.mtime).toEqual(new Date(2026, 11, 3, 10, 14));
    const n = vfs.buscar(R('C:\\Users\\Alumno\\notas.txt'));
    expect(n?.attrs.a).toBe(true); // los ficheros nuevos llevan A
  });

  it('busca sin distinguir mayúsculas y devuelve la ruta con las mayúsculas reales', () => {
    const vfs = nuevo();
    expect(vfs.canonica(R('c:\\USERS\\alumno\\documents'))).toEqual({ unidad: 'C', partes: ['Users', 'Alumno', 'Documents'] });
    expect(vfs.canonica(R('C:\\no\\existe'))).toBeNull();
  });

  it('cuenta el tamaño en bytes UTF-8 con CRLF', () => {
    const vfs = nuevo();
    const n = vfs.buscar(R('C:\\Users\\Alumno\\notas.txt'));
    if (n?.tipo !== 'fichero') throw new Error();
    expect(Vfs.tamano(n)).toBe('hola\r\nadiós'.length + 1); // 'ó' ocupa 2 bytes
  });

  it('lista en orden NTFS y filtra con comodines', () => {
    const vfs = nuevo();
    const raiz = vfs.unidad('C').raiz;
    expect(vfs.listar(raiz).map((n) => n.nombre)).toEqual(['oculto.txt', 'Users', 'virus.exe']);
    expect(vfs.listar(raiz, '*.exe').map((n) => n.nombre)).toEqual(['virus.exe']);
  });

  it('crea carpetas, con y sin intermedias', () => {
    const vfs = nuevo();
    expect(vfs.crearCarpeta(R('E:\\a\\b'))).toEqual({ ok: false, error: 'RUTA_NO_ENCONTRADA' });
    expect(vfs.crearCarpeta(R('E:\\a\\b'), true).ok).toBe(true);
    expect(vfs.esCarpeta(R('E:\\A\\B'))).toBe(true);
    expect(vfs.crearCarpeta(R('E:\\a'))).toEqual({ ok: false, error: 'YA_EXISTE' });
    expect(vfs.crearCarpeta(R('E:\\mal?nombre'))).toEqual({ ok: false, error: 'NOMBRE_INVALIDO' });
  });

  it('escribe, añade y protege solo lectura, ocultos y carpetas', () => {
    const vfs = nuevo();
    expect(vfs.escribirFichero(R('E:\\f.txt'), 'uno\n').ok).toBe(true);
    expect(vfs.escribirFichero(R('E:\\F.TXT'), 'dos\n', 'anadir').ok).toBe(true);
    expect(vfs.leerFichero(R('E:\\f.txt'))).toEqual({ ok: true, valor: 'uno\ndos\n' });
    expect(vfs.escribirFichero(R('E:\\no\\f.txt'), 'x')).toEqual({ ok: false, error: 'RUTA_NO_ENCONTRADA' });
    expect(vfs.escribirFichero(R('C:\\virus.exe'), 'x')).toEqual({ ok: false, error: 'ACCESO_DENEGADO' });
    expect(vfs.escribirFichero(R('C:\\oculto.txt'), 'x')).toEqual({ ok: false, error: 'ACCESO_DENEGADO' });
    expect(vfs.escribirFichero(R('C:\\oculto.txt'), 'y', 'anadir').ok).toBe(true);
    expect(vfs.escribirFichero(R('C:\\Users'), 'x')).toEqual({ ok: false, error: 'ACCESO_DENEGADO' });
  });

  it('lee: fichero inexistente, ruta inexistente y carpeta', () => {
    const vfs = nuevo();
    expect(vfs.leerFichero(R('C:\\nada.txt'))).toEqual({ ok: false, error: 'ARCHIVO_NO_ENCONTRADO' });
    expect(vfs.leerFichero(R('C:\\no\\nada.txt'))).toEqual({ ok: false, error: 'RUTA_NO_ENCONTRADA' });
    expect(vfs.leerFichero(R('C:\\Users'))).toEqual({ ok: false, error: 'ACCESO_DENEGADO' });
  });

  it('elimina y renombra', () => {
    const vfs = nuevo();
    expect(vfs.eliminar(R('C:\\Users'))).toEqual({ ok: false, error: 'DIR_NO_VACIO' });
    expect(vfs.eliminar(R('C:\\virus.exe'))).toEqual({ ok: false, error: 'ACCESO_DENEGADO' });
    expect(vfs.renombrar(R('C:\\Users\\Alumno\\notas.txt'), 'Notas2.txt').ok).toBe(true);
    expect(vfs.buscar(R('C:\\Users\\Alumno\\notas2.txt'))?.nombre).toBe('Notas2.txt');
    expect(vfs.renombrar(R('C:\\Users\\Alumno\\Notas2.txt'), 'Documents')).toEqual({ ok: false, error: 'YA_EXISTE' });
    expect(vfs.eliminar(R('C:\\Users'), true).ok).toBe(true);
    expect(vfs.buscar(R('C:\\Users'))).toBeNull();
  });

  it('el setup de un reto es un parche sobre la base', () => {
    const vfs = nuevo();
    vfs.aplicarSemilla({ C: { Users: { Alumno: { 'nuevo.txt': 'x' } } } });
    expect(vfs.buscar(R('C:\\Users\\Alumno\\notas.txt'))).not.toBeNull();
    expect(vfs.buscar(R('C:\\Users\\Alumno\\nuevo.txt'))).not.toBeNull();
  });

  it('serializa y deserializa sin perder nada', () => {
    const vfs = nuevo();
    const json = serializarVfs(vfs);
    const copia = deserializarVfs(JSON.parse(JSON.stringify(json)), { reloj: relojFijo() });
    expect(serializarVfs(copia)).toEqual(json);
    const v = copia.buscar(R('C:\\virus.exe'));
    expect(v?.tipo === 'fichero' && v.ejecutableSimulado).toBe('Te he infectado.');
    expect(copia.unidad('E').etiqueta).toBe('PENDRIVE');
  });

  it('carga las semillas de todas las misiones', async () => {
    const { MISIONES_SIN_M01 } = await import('../../src/content/missions');
    for (const m of MISIONES_SIN_M01) {
      const vfs = new Vfs(m.baseFs, { reloj: relojFijo() });
      expect(vfs.esCarpeta(R(m.cwdInicial)), `${m.id}: ${m.cwdInicial}`).toBe(true);
      if (m.tutorialFs) vfs.aplicarSemilla(m.tutorialFs);
      for (const r of m.retos) if (r.setup) new Vfs(m.baseFs, { reloj: relojFijo() }).aplicarSemilla(r.setup);
    }
  });
});
