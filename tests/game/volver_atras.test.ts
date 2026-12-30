// Volver atrás en el tutorial: el escenario vuelve a como estaba al empezar el paso.

import { describe, expect, it } from 'vitest';
import { MISIONES } from '../../src/content/missions';
import { SalidaCapturada, formatearRuta, rutaAbsoluta } from '../../src/engine';
import { comoAdministrador, crearEscenario, instantanea, pasoAnterior } from '../../src/game/escenario';

const m03 = MISIONES.find((m) => m.id === 'm03')!;
const m10 = MISIONES.find((m) => m.id === 'm10')!;
const sinEspera = async () => {};

describe('instantanea', () => {
  it('recupera ficheros, carpeta actual, variables, prompt y eco', async () => {
    const shell = crearEscenario(m10, null, sinEspera);
    const inicio = formatearRuta(shell.rutaActual());
    const ejecutar = (l: string) => shell.ejecutar(l, { salida: new SalidaCapturada() });
    await ejecutar('set NOMBRE=Neo');
    const foto = instantanea(shell, sinEspera);

    await ejecutar('md Prueba');
    await ejecutar('cd Prueba');
    await ejecutar('set NOMBRE=Smith');
    await ejecutar('prompt $g');
    await ejecutar('echo off');

    const vuelta = foto();
    expect(vuelta).not.toBe(shell);
    expect(vuelta.vfs.esCarpeta(rutaAbsoluta(`${inicio}\\Prueba`))).toBe(false);
    expect(formatearRuta(vuelta.rutaActual())).toBe(inicio);
    expect(vuelta.entorno.obtener('NOMBRE')).toBe('Neo');
    expect(vuelta.textoPrompt()).toBe(`${inicio}>`);
    expect(vuelta.eco).toBe(true);
    // El historial se conserva para las flechas.
    expect(vuelta.historial.todas()).toContain('md Prueba');

    // Cada vuelta es un shell nuevo: lo que se haga en uno no afecta a la foto.
    await vuelta.ejecutar('md Otra', { salida: new SalidaCapturada() });
    expect(foto().vfs.esCarpeta(rutaAbsoluta(`${inicio}\\Otra`))).toBe(false);
  });

  it('permite repetir un paso que crea algo (md) sin el error de «ya existe»', async () => {
    const shell = crearEscenario(m03, null, sinEspera);
    const foto = instantanea(shell, sinEspera);
    const r1 = await shell.ejecutar('md Prueba', { salida: new SalidaCapturada() });
    expect(r1.codigos).toEqual([]);
    const r2 = await foto().ejecutar('md Prueba', { salida: new SalidaCapturada() });
    expect(r2.codigos).toEqual([]);
  });
});

describe('reloj y administrador', () => {
  const m01 = MISIONES.find((m) => m.id === 'm01')!;
  const orden = async (s: ReturnType<typeof crearEscenario>, l: string) => {
    const salida = new SalidaCapturada();
    const { codigos } = await s.ejecutar(l, { salida });
    return { texto: salida.texto.trim(), codigos };
  };

  it('solo el administrador cambia el reloj, y volver atrás lo deja como estaba', async () => {
    const normal = crearEscenario(m01, null, sinEspera);
    expect((await orden(normal, 'date 15-03-2027')).codigos).toEqual(['PRIVILEGIO']);
    const hoy = (await orden(normal, 'date /t')).texto;

    const admin = comoAdministrador(normal, sinEspera);
    const foto = instantanea(admin, sinEspera);
    expect(await orden(admin, 'date 15-03-2027')).toEqual({ texto: '', codigos: [] });
    expect(await orden(admin, 'time 10:30')).toEqual({ texto: '', codigos: [] });
    expect((await orden(admin, 'date /t')).texto).toBe('15/03/2027');
    expect((await orden(admin, 'time /t')).texto).toBe('10:30');

    expect((await orden(normal, 'date /t')).texto).toBe(hoy);
    const vuelta = foto();
    expect(vuelta.administrador).toBe(true);
    expect((await orden(vuelta, 'date /t')).texto).toBe(hoy);
  });

  it('no acepta fechas ni horas que no existen', async () => {
    const admin = comoAdministrador(crearEscenario(m01, null, sinEspera), sinEspera);
    for (const l of ['date 31-02-2027', 'date 15-13-2027', 'date 15-03-1979', 'time 25:00', 'time 10:60']) {
      expect((await orden(admin, l)).codigos, l).toEqual(['SINTAXIS']);
    }
  });
});

describe('pasoAnterior', () => {
  it('en el primer paso no hay vuelta atrás', () => expect(pasoAnterior(0, null)).toBeNull());
  it('practicando el paso k, al k-1', () => expect(pasoAnterior(3, null)).toBe(2));
  it('leyendo «Qué has visto» del paso k, a repetir el k', () => {
    expect(pasoAnterior(0, 0)).toBe(0);
    expect(pasoAnterior(4, 4)).toBe(4);
  });
  it('con el tutorial completado, al último paso', () => expect(pasoAnterior(m03.tutorial.length, null)).toBe(m03.tutorial.length - 1));
});
