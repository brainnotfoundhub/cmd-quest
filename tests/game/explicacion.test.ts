import { describe, expect, it } from 'vitest';
import { MISION_DE_COMANDO, type CodigoError } from '../../src/engine';
import { comandoDe, explicarError } from '../../src/game/explicacion';
import { EXPLICACIONES } from '../../src/game/tutor';

/** Primera misión en que puede salir cada error (antes, la orden que lo da no está disponible). */
const DESDE: Partial<Record<CodigoError, number>> = { DIR_NO_VACIO: 3, YA_EXISTE: 3, ETIQUETA_NO_ENCONTRADA: 11, VARIABLE_NO_DEFINIDA: 10,
  HOST_NO_ENCONTRADO: 13, PROCESO_NO_ENCONTRADO: 13, PROCESO_NO_TERMINADO: 13 };

const LINEAS = ['ver x', 'prompt Neo>', 'echo hola >', 'dir |', 'if x==', 'for', 'cd "a', 'xyz'];

/** Misión en que se aprende lo que aparece en cada trozo de código `…` de una explicación. */
function misionDe(codigo: string): number {
  if (/%/.test(codigo)) return 10;
  if (/^[<>|]+$/.test(codigo) || codigo === '<DIR>') return 0; // el signo que escribió el alumno: se nombra para explicarlo
  if (/^[<>|]/.test(codigo)) return 8;
  const cmd = comandoDe(codigo);
  return MISION_DE_COMANDO[cmd] ?? 0;
}

describe('Tutor: explicaciones según la misión', () => {
  it('nunca nombra órdenes de misiones posteriores', () => {
    const fallos: string[] = [];
    for (let mision = 1; mision <= 13; mision++)
      for (const codigo of (Object.keys(EXPLICACIONES) as CodigoError[]).filter((c) => mision >= (DESDE[c] ?? 1)))
        for (const linea of LINEAS) {
          const { explicacion } = explicarError(codigo, { linea, mision });
          for (const [, trozo] of explicacion.matchAll(/`([^`]+)`/g))
            if (misionDe(trozo) > mision) fallos.push(`m${mision} ${codigo} «${linea}»: \`${trozo}\``);
        }
    expect(fallos).toEqual([]);
  });

  it('reto del prompt en la misión 1: explica los signos especiales y remite a prompt /?', () => {
    const e = explicarError('SINTAXIS', { linea: 'prompt Neo>', mision: 1 });
    expect(e.explicacion).toContain('prompt /?');
    expect(e.explicacion).not.toContain('if');
  });

  it('signos especiales antes y después de la misión 8', () => {
    expect(explicarError('SINTAXIS', { linea: 'ver >', mision: 3 }).explicacion).toContain('lo verás más adelante');
    expect(explicarError('SINTAXIS', { linea: 'ver >', mision: 8 }).explicacion).toContain('nombre de un fichero');
    expect(explicarError('SINTAXIS', { linea: 'echo "a > b" x', mision: 3 }).explicacion).toContain('orden /?');
  });

  it('el consejo de las comillas en if solo desde la misión 11', () => {
    expect(explicarError('SINTAXIS', { linea: 'if %x%==1 echo si', mision: 11 }).explicacion).toContain('"%x%"=="1"');
    expect(explicarError('SINTAXIS', { linea: 'if x==', mision: 5 }).explicacion).not.toContain('%');
  });

  it('remite a la ayuda de la orden que se escribió', () => {
    expect(explicarError('SINTAXIS', { linea: '@Dir /z', mision: 2 }).explicacion).toContain('`dir /?`');
  });

  it('attrib y dir solo cuando ya se conocen', () => {
    expect(explicarError('ACCESO_DENEGADO', { linea: 'del x', mision: 4 }).explicacion).not.toContain('attrib');
    expect(explicarError('ACCESO_DENEGADO', { linea: 'del x', mision: 6 }).explicacion).toContain('attrib');
    expect(explicarError('RUTA_NO_ENCONTRADA', { linea: 'x', mision: 1 }).explicacion).not.toContain('dir');
  });
});
