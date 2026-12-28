import { describe, expect, it } from 'vitest';
import { MISIONES } from '../../src/content/missions';
import { EXTRAS } from '../../src/content/missions/extras';
import { rutaAbsoluta, serializarVfs } from '../../src/engine';
import { type SituacionReto, ambienteDeReto } from '../../src/game/ambiente';
import { crearEscenario, escenarioTrasLocalizar } from '../../src/game/escenario';
import { RASTREO_MAX, rastreoTrasOrden } from '../../src/game/rastreo';
import { SeguimientoReto } from '../../src/game/reglas';

describe('rastreo', () => {
  it('los fallos lo suben y superar un reto lo baja, sin pasar de cero', () => {
    expect(rastreoTrasOrden(1, 1, false)).toEqual({ nivel: 2, localizado: false });
    expect(rastreoTrasOrden(3, 0, false)).toEqual({ nivel: 3, localizado: false });
    expect(rastreoTrasOrden(3, 0, true)).toEqual({ nivel: 1, localizado: false });
    expect(rastreoTrasOrden(1, 0, true)).toEqual({ nivel: 0, localizado: false });
  });

  it('al llegar al máximo te localizan y se vuelve a empezar sin rastro', () => {
    expect(rastreoTrasOrden(RASTREO_MAX - 1, 1, false)).toEqual({ nivel: 0, localizado: true });
  });

  it('superar el reto con el rastreo casi al máximo no te localiza', () => {
    expect(rastreoTrasOrden(RASTREO_MAX - 1, 0, true).localizado).toBe(false);
  });

  it('empezar de nuevo mantiene fallos y pistas, y volver a avanzar no cuenta como fallo', () => {
    const s = new SeguimientoReto();
    for (let i = 0; i < 3; i++) s.registrar(true, 2);
    s.abrirPista(1);
    s.empezarDeNuevo();
    expect([s.fallos, s.pistasAbiertas]).toEqual([3, 1]);
    for (let i = 0; i < 3; i++) s.registrar(false, 0);
    s.registrar(false, 1);
    expect(s.fallos).toBe(3);
  });
});

describe('ambiente de un reto', () => {
  const base: SituacionReto = { superado: false, jefe: false, racha: 0, rastreo: 0 };
  const color = (s: Partial<SituacionReto>) => ambienteDeReto({ ...base, ...s });

  it('el color sigue el rastreo, y el jefe empieza ya en naranja', () => {
    expect([0, 1, 2, 3, 4, 5].map((rastreo) => color({ rastreo }))).toEqual(['calma', 'rastreo-bajo', 'rastreo-bajo', 'rastreo-medio', 'rastreo-medio', 'rastreo-alto']);
    expect([0, 1, 2, 3, 4, 5].map((rastreo) => color({ rastreo, jefe: true }))).toEqual(['jefe', 'jefe', 'jefe', 'rastreo-medio', 'rastreo-medio', 'rastreo-alto']);
  });

  it('al superarlo, acierto o racha', () => {
    expect(color({ superado: true, racha: 4, rastreo: 5 })).toBe('acierto');
    expect(color({ superado: true, racha: 5 })).toBe('racha');
  });
});

describe('escenario tras ser localizado', () => {
  const ruta = (t: string) => rutaAbsoluta(t);

  it('conserva los scripts del alumno y el historial, y deshace lo demás', () => {
    const m = MISIONES[8];
    const reto = m.retos[0];
    const s = crearEscenario(m, reto);
    s.vfs.escribirFichero(ruta('C:\\Scripts\\mio.bat'), 'echo mio');
    s.vfs.escribirFichero(ruta('C:\\Scripts\\roto.bat'), 'echo arreglado');
    s.vfs.escribirFichero(ruta('C:\\Scripts\\suelto.txt'), 'x');
    const programa = s.vfs.leerFichero(ruta('C:\\Scripts\\programa.bat'));
    s.vfs.escribirFichero(ruta('C:\\Scripts\\copia.bat'), programa.ok ? programa.valor : '');
    s.vfs.eliminar(ruta('C:\\Scripts\\pausa.bat'));
    s.historial.agregar('notepad mio.bat');
    const n = escenarioTrasLocalizar(m, reto, s);
    const leer = (f: string) => {
      const x = n.vfs.leerFichero(ruta(`C:\\Scripts\\${f}`));
      return x.ok ? x.valor : null;
    };
    expect(leer('mio.bat')).toBe('echo mio');
    expect(leer('roto.bat')).toBe('echo arreglado');
    expect(leer('suelto.txt')).toBeNull();
    expect(leer('copia.bat')).toBeNull();
    expect(leer('pausa.bat')).not.toBeNull();
    expect(n.historial.todas()).toContain('notepad mio.bat');
  });

  it('en todos los retos y extras, sin scripts propios queda igual que al empezar', () => {
    for (const m of MISIONES) {
      for (const reto of [...m.retos, EXTRAS[m.id]]) {
        const listado = (s: ReturnType<typeof crearEscenario>) => JSON.stringify(serializarVfs(s.vfs)).replace(/"m":"[^"]*"/g, '');
        const s = crearEscenario(m, reto);
        expect(listado(escenarioTrasLocalizar(m, reto, s)), reto.id).toBe(listado(crearEscenario(m, reto)));
      }
    }
  });
});
