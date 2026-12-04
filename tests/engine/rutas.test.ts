import { describe, expect, it } from 'vitest';
import { formatearRuta, resolverRuta, type Letra } from '../../src/engine';

const cwds: Record<Letra, string[]> = { C: ['Users', 'Alumno'], D: ['Datos'], E: [] };
const ctx = { unidadActual: 'C' as Letra, cwd: (u: Letra) => cwds[u] };
const r = (t: string) => {
  const x = resolverRuta(t, ctx);
  return x.ok ? formatearRuta(x.ruta) : x.error;
};

describe('resolverRuta', () => {
  it('resuelve rutas relativas, absolutas y con unidad', () => {
    expect(r('Documents')).toBe('C:\\Users\\Alumno\\Documents');
    expect(r('\\Windows')).toBe('C:\\Windows');
    expect(r('D:\\x\\y')).toBe('D:\\x\\y');
    expect(r('d:foo')).toBe('D:\\Datos\\foo'); // relativa al directorio actual de D:
    expect(r('D:')).toBe('D:\\Datos');
    expect(r('E:')).toBe('E:\\');
  });

  it('trata . y .., y .. en la raíz se queda en la raíz', () => {
    expect(r('..')).toBe('C:\\Users');
    expect(r('..\\..\\..\\..')).toBe('C:\\');
    expect(r('.\\a\\.\\b\\..')).toBe('C:\\Users\\Alumno\\a');
  });

  it('quita comillas y los puntos y espacios finales de cada nombre', () => {
    expect(r('"Mis cosas"\\x')).toBe('C:\\Users\\Alumno\\Mis cosas\\x');
    expect(r('docs.')).toBe('C:\\Users\\Alumno\\docs');
    expect(r('docs  \\a')).toBe('C:\\Users\\Alumno\\docs\\a');
  });

  it('rechaza unidades que no existen y rutas UNC', () => {
    expect(r('Q:\\x')).toBe('UNIDAD_NO_ENCONTRADA');
    expect(r('\\\\servidor\\x')).toBe('NOMBRE_INVALIDO');
  });
});
