import { describe, expect, it } from 'vitest';
import { Interrupcion, SalidaCapturada, Shell, Vfs } from '../../src/engine';
import { progresoADoc, progresoDesdeDoc } from '../../src/firebase/modelo';
import { LOGROS, logrosDeMision, logrosDeOrden, rachaTrasReto } from '../../src/game/logros';
import { type Progreso, progresoVacio } from '../../src/game/progreso';
import { RANGOS, rangoDe } from '../../src/game/rangos';

function shell() {
  return new Shell({
    vfs: new Vfs({ C: { Taller: { a: { 'x.txt': 'x' }, 'b.txt': 'b', 'bucle.bat': '@echo off\n:otra\ngoto otra' } } }),
    cwdInicial: 'C:\\Taller',
  });
}

async function correr(s: Shell, linea: string, respuestas: string[] = [], interrupcion?: Interrupcion) {
  const salida = new SalidaCapturada();
  const leer = async () => {
    const r = respuestas.shift() ?? null;
    if (r === '^C') {
      interrupcion?.pedir();
      return null;
    }
    return r;
  };
  const res = await s.ejecutar(linea, { salida, teclado: { leerLinea: leer, leerTecla: leer }, interrupcion });
  return { linea, codigos: res.codigos, hechos: res.hechos };
}

const propio = { scriptPropio: () => true };

describe('hechos del motor y logros de una orden', () => {
  it('primer comando en cualquier orden no vacía', async () => {
    const o = await correr(shell(), 'dir');
    expect(logrosDeOrden(o, propio)).toEqual(['primer_comando']);
  });

  it('cerrar un agente con taskkill da "Agente caído"; otro proceso no', async () => {
    const s = shell();
    expect(logrosDeOrden(await correr(s, 'taskkill /im notepad.exe'), propio)).not.toContain('agente_caido');
    const smith = await correr(s, 'taskkill /im agente_smith.exe /f');
    expect(smith.hechos).toEqual([{ t: 'proceso', imagen: 'agente_smith.exe' }]);
    expect(logrosDeOrden(smith, propio)).toContain('agente_caido');
  });

  it('responder N a rd /s y a del *.* da "Cuidado con /s"; S no', async () => {
    const s = shell();
    const rd = await correr(s, 'rd /s a', ['N']);
    expect(rd.hechos).toEqual([{ t: 'confirmacion', orden: 'rd', si: false }]);
    expect(logrosDeOrden(rd, propio)).toContain('cuidado_s');
    const del = await correr(s, 'del *.*', ['n']);
    expect(logrosDeOrden(del, propio)).toContain('cuidado_s');
    const si = await correr(s, 'rd /s a', ['S']);
    expect(logrosDeOrden(si, propio)).not.toContain('cuidado_s');
  });

  it('Ctrl+C en un bucle infinito da "Domador de bucles"', async () => {
    // El alumno pulsa Ctrl+C cuando el bucle ya lleva un rato (50 consultas) y responde S.
    let consultas = 0;
    let atendida = false;
    const int = {
      pedir() {},
      get pendiente() {
        return ++consultas > 50 && !atendida;
      },
      atender() {
        if (consultas > 50) atendida = true;
      },
    } as unknown as Interrupcion;
    const r = await shell().ejecutar('bucle', {
      salida: new SalidaCapturada(),
      interrupcion: int,
      teclado: { leerLinea: async () => 'S', leerTecla: async () => null },
    });
    const o = { linea: 'bucle', codigos: r.codigos, hechos: r.hechos };
    expect(o.hechos).toContainEqual({ t: 'interrupcion' });
    expect(logrosDeOrden(o, propio)).toContain('domador_bucles');
  });

  it('Escritor: .bat propio sin errores', async () => {
    const s = shell();
    await correr(s, 'echo @echo hola> mio.bat');
    const o = await correr(s, 'mio');
    expect(o.hechos).toEqual([{ t: 'script', ruta: 'C:\\Taller\\mio.bat' }]);
    expect(logrosDeOrden(o, propio)).toContain('escritor');
    expect(logrosDeOrden(o, { scriptPropio: () => false })).not.toContain('escritor');
  });

  it('Explorador a las 25 órdenes del Laboratorio', () => {
    const o = { linea: 'dir', codigos: [], hechos: [] };
    expect(logrosDeOrden(o, { ...propio, laboratorio: { ordenes: 24 } })).not.toContain('explorador');
    expect(logrosDeOrden(o, { ...propio, laboratorio: { ordenes: 25 } })).toContain('explorador');
  });
});

describe('logros de retos y misiones', () => {
  it('racha de 5 a la primera; un fallo la corta', () => {
    let r = 0;
    for (let i = 0; i < 4; i++) {
      const x = rachaTrasReto(r, true);
      expect(x.logros).toEqual([]);
      r = x.racha;
    }
    expect(rachaTrasReto(r, true).logros).toEqual(['racha_5']);
    expect(rachaTrasReto(r, false)).toEqual({ racha: 0, logros: [] });
  });

  it('misión: sin ayuda, perfeccionista y cazador', () => {
    expect(logrosDeMision(6, 0, 3)).toEqual(['sin_pistas', 'perfeccionista', 'cazador']);
    expect(logrosDeMision(2, 1, 2)).toEqual([]);
  });

  it('hay 11 logros con id único', () => {
    expect(new Set(LOGROS.map((l) => l.id)).size).toBe(11);
  });
});

describe('rangos', () => {
  const con = (...ns: number[]): Progreso => ({
    ...progresoVacio(),
    misiones: Object.fromEntries(ns.map((n) => [`m${String(n).padStart(2, '0')}`, { tutorialHecho: true, retos: {}, completada: true, estrellas: 1 }])),
  });
  const numero = (id: string) => Number(id.slice(1));
  it('por misiones completadas', () => {
    expect(rangoDe(progresoVacio(), numero).id).toBe('novato');
    expect(rangoDe(con(1, 2), numero).id).toBe('despierto');
    expect(rangoDe(con(1, 2, 3, 4, 5, 6, 7, 8), numero).id).toBe('operador');
    expect(rangoDe(con(12), numero).id).toBe('novato'); // Oráculo es la misión 13
    expect(rangoDe(con(13), numero).id).toBe('oraculo');
    expect(rangoDe({ ...con(1), mejorNivelPrueba: 5 }, numero).id).toBe('neo');
    expect(RANGOS).toHaveLength(7);
  });

  it('logros y nivel de la Prueba van y vuelven de Firestore', () => {
    const p: Progreso = { ...con(2), logros: { escritor: 1234 }, mejorNivelPrueba: 3 };
    const d = progresoADoc(p, 'despierto');
    expect(d.logros).toEqual({ escritor: 1234 });
    expect(progresoDesdeDoc(d)).toMatchObject({ logros: { escritor: 1234 }, mejorNivelPrueba: 3 });
    expect(progresoDesdeDoc({ ...d, logros: { neo: { toMillis: () => 99 } as unknown as number } }).logros).toEqual({ neo: 99 });
  });
});
