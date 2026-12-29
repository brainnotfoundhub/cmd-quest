import { beforeEach, describe, expect, it } from 'vitest';
import { DetectorSalidas, type NuevaSalida, type Salida, VIGILANCIA_INICIAL, duracionDe, resumirSalidas, tiempoFuera, vigila } from '../../src/game/vigilancia';

const lugar = { zona: 'mision', detalle: 'Misión 4' } as const;

describe('detector de salidas', () => {
  let t: number;
  let pendiente: { fn: () => void; en: number } | null;
  let apuntadas: NuevaSalida[];
  let cerradas: number[];
  let vueltas: number[];
  let d: DetectorSalidas;
  /** Avanza el reloj; con `dormida`, la pestaña no deja saltar los temporizadores. */
  const pasan = (ms: number, dormida = false) => {
    t += ms;
    if (pendiente && !dormida && t >= pendiente.en) {
      const { fn } = pendiente;
      pendiente = null;
      fn();
    }
  };
  beforeEach(() => {
    t = 1_000_000;
    pendiente = null;
    apuntadas = [];
    cerradas = [];
    vueltas = [];
    d = new DetectorSalidas({
      ahora: () => t,
      programar: (fn, ms) => {
        pendiente = { fn, en: t + ms };
        return () => (pendiente = null);
      },
      apuntar: (s) => {
        apuntadas.push(s);
        return (ms) => cerradas.push(ms);
      },
      alVolver: (ms) => vueltas.push(ms),
    });
  });

  it('una salida corta no cuenta', () => {
    d.fuera('foco', lugar, 3);
    pasan(2900);
    d.dentro();
    pasan(5000);
    expect([apuntadas, cerradas, vueltas]).toEqual([[], [], []]);
  });

  it('se apunta al pasar el mínimo y se cierra al volver', () => {
    d.fuera('foco', lugar, 3);
    d.fuera('oculta', lugar, 3);
    pasan(3000);
    expect(apuntadas).toEqual([{ ...lugar, tipo: 'oculta', antes: 3000, ms: null }]);
    pasan(9000);
    d.fuera('foco', lugar, 3);
    d.dentro();
    d.dentro();
    expect(apuntadas).toHaveLength(1);
    expect(cerradas).toEqual([12000]);
    expect(vueltas).toEqual([12000]);
  });

  it('con la pestaña dormida se apunta entera al volver', () => {
    d.fuera('oculta', lugar, 3);
    pasan(60_000, true);
    d.dentro();
    expect(apuntadas).toEqual([{ ...lugar, tipo: 'oculta', antes: 60_000, ms: 60_000 }]);
    expect(cerradas).toEqual([]);
    expect(vueltas).toEqual([60_000]);
  });

  it('donde no se vigila no se apunta nada', () => {
    d.fuera('oculta', null, 3);
    pasan(10_000);
    d.dentro();
    expect(apuntadas).toEqual([]);
  });
});

it('empieza apagada, y cada zona se apaga por separado', () => {
  expect(vigila(VIGILANCIA_INICIAL, 'mision')).toBe(false);
  expect(vigila(undefined, 'mision')).toBe(false);
  const c = { ...VIGILANCIA_INICIAL, activa: true, zonas: ['prueba' as const] };
  expect(vigila(c, 'prueba')).toBe(true);
  expect(vigila(c, 'mision')).toBe(false);
});

it('resume por persona: solo la última salida puede seguir abierta, y caduca', () => {
  const s = (uid: string, id: string, ini: number, ms: number | null): Salida => ({ uid, id, ini, ms, tipo: 'oculta', ...lugar });
  const ahora = 10_000_000;
  const r = resumirSalidas([s('ana', '1', ahora - 90_000, null), s('ana', '2', ahora - 20_000, null), s('luis', '3', ahora - 4_000_000, null), s('ana', '4', ahora - 50_000, 5000)], ahora);
  expect(r.map((p) => [p.uid, p.veces, p.total, p.larga])).toEqual([
    ['ana', 3, 25_000, 20_000],
    ['luis', 1, 0, 0],
  ]);
  expect(r[0].salidas.map((x) => [x.id, x.fuera, duracionDe(x, ahora)])).toEqual([
    ['2', true, 20_000],
    ['4', false, 5000],
    ['1', false, null],
  ]);
  expect(r[1].salidas[0].fuera).toBe(false);
});

it('escribe el tiempo fuera', () => {
  expect([4400, 125_000, 3_780_000].map(tiempoFuera)).toEqual(['4 s', '2 min 05 s', '1 h 03 min']);
});
