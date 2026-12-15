// Volver atrás en el tutorial: el escenario vuelve a como estaba al empezar el paso.

import { describe, expect, it } from 'vitest';
import { MISIONES } from '../../src/content/missions';
import { SalidaCapturada, formatearRuta, rutaAbsoluta } from '../../src/engine';
import { crearEscenario, instantanea, pasoAnterior } from '../../src/game/escenario';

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

describe('pasoAnterior', () => {
  it('en el primer paso no hay vuelta atrás', () => expect(pasoAnterior(0, null)).toBeNull());
  it('practicando el paso k, al k-1', () => expect(pasoAnterior(3, null)).toBe(2));
  it('leyendo «Qué has visto» del paso k, a repetir el k', () => {
    expect(pasoAnterior(0, 0)).toBe(0);
    expect(pasoAnterior(4, 4)).toBe(4);
  });
  it('con el tutorial completado, al último paso', () => expect(pasoAnterior(m03.tutorial.length, null)).toBe(m03.tutorial.length - 1));
});
