import { describe, expect, it } from 'vitest';
import { analizarLinea, dividirNombre, separarArgumentos } from '../../src/engine';

const ok = (l: string) => {
  const r = analizarLinea(l);
  if (!r.ok) throw new Error(JSON.stringify(r.error));
  return r.linea;
};
const err = (l: string) => {
  const r = analizarLinea(l);
  if (r.ok) throw new Error('debería fallar');
  return r.error;
};

describe('analizarLinea', () => {
  it('línea vacía', () => {
    expect(ok('').tuberia).toEqual([]);
    expect(ok('   ').tuberia).toEqual([]);
  });

  it('conserva los espacios del cuerpo y quita la redirección', () => {
    // `echo hola > f.txt` guarda "hola " con espacio final (captura real).
    expect(ok('echo hola > f.txt').tuberia).toEqual([
      { cuerpo: 'echo hola ', redirecciones: [{ tipo: '>', destino: 'f.txt' }] },
    ]);
    expect(ok('echo hola>f.txt').tuberia[0].cuerpo).toBe('echo hola');
  });

  it('redirecciones >, >>, < con comillas y en cualquier posición', () => {
    const l = ok('>"mi fichero.txt" sort <entrada.txt >> salida.txt');
    expect(l.tuberia[0].cuerpo.trim()).toBe('sort');
    expect(l.tuberia[0].redirecciones).toEqual([
      { tipo: '>', destino: 'mi fichero.txt' },
      { tipo: '<', destino: 'entrada.txt' },
      { tipo: '>>', destino: 'salida.txt' },
    ]);
  });

  it('tuberías', () => {
    const l = ok('type lista.txt | sort | find "Ana"');
    expect(l.tuberia.map((o) => o.cuerpo.trim())).toEqual(['type lista.txt', 'sort', 'find "Ana"']);
  });

  it('dentro de comillas > y | son texto', () => {
    expect(ok('echo "a > b | c"').tuberia).toEqual([{ cuerpo: 'echo "a > b | c"', redirecciones: [] }]);
  });

  it('^ escapa el carácter siguiente', () => {
    expect(ok('echo a ^> b').tuberia).toEqual([{ cuerpo: 'echo a > b', redirecciones: [] }]);
  });

  it('@ inicial', () => {
    const l = ok('@echo off');
    expect(l.arroba).toBe(true);
    expect(l.tuberia[0].cuerpo).toBe('echo off');
  });

  it('errores de sintaxis', () => {
    expect(err('echo hola >')).toEqual({ tipo: 'SINTAXIS' });
    expect(err('| sort')).toEqual({ tipo: 'SINTAXIS' });
    expect(err('dir |')).toEqual({ tipo: 'SINTAXIS' });
  });

  it('lo que el simulador no soporta (GDD 7.4)', () => {
    expect(err('dir 2> nul')).toMatchObject({ tipo: 'NO_SOPORTADO', que: "La redirección '2>'" });
    expect(err('(echo a)')).toMatchObject({ tipo: 'NO_SOPORTADO' });
    expect(ok('echo (a)').tuberia[0].cuerpo).toBe('echo (a)'); // en medio sí vale
  });

  it('&, && y || separan tramos; tras if y for son parte de la orden', () => {
    expect(ok('dir & cls').tramos.map((t) => [t.union, t.tuberia.map((o) => o.cuerpo.trim())])).toEqual([
      [null, ['dir']],
      ['&', ['cls']],
    ]);
    const l = ok('find "x" f >nul && echo si || echo no');
    expect(l.tramos.map((t) => t.union)).toEqual([null, '&&', '||']);
    expect(l.tramos[0].tuberia[0].redirecciones).toEqual([{ tipo: '>', destino: 'nul' }]);
    expect(ok('type a | sort && echo ok').tramos[0].tuberia).toHaveLength(2);
    expect(ok('echo "a && b"').tramos).toHaveLength(1);
    expect(ok('echo a ^&^& b').tuberia[0].cuerpo).toBe('echo a && b');
    expect(ok('if exist x echo a && echo b').tramos).toHaveLength(1);
    expect(ok('if exist x echo a && echo b').tuberia[0].cuerpo).toBe('if exist x echo a && echo b');
    expect(err('&& echo')).toEqual({ tipo: 'SINTAXIS' });
    expect(err('dir &&')).toEqual({ tipo: 'SINTAXIS' });
    expect(err('dir || || cls')).toEqual({ tipo: 'SINTAXIS' });
  });

  it('1> es lo mismo que >', () => {
    expect(ok('echo a 1> f').tuberia[0]).toEqual({ cuerpo: 'echo a ', redirecciones: [{ tipo: '>', destino: 'f' }] });
  });
});

describe('separarArgumentos y dividirNombre', () => {
  it('separa por espacios respetando comillas', () => {
    expect(separarArgumentos(' copy  "mis notas.txt" E:\\ /y ')).toEqual(['copy', 'mis notas.txt', 'E:\\', '/y']);
    expect(separarArgumentos('""')).toEqual(['']);
  });

  it('divide nombre y resto sin tocar el resto', () => {
    expect(dividirNombre('  cd carpeta con espacios ')).toEqual({ nombre: 'cd', resto: ' carpeta con espacios ' });
    expect(dividirNombre('"mi programa" x')).toEqual({ nombre: '"mi programa"', resto: ' x' });
  });
});
