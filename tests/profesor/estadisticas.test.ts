import { describe, expect, it } from 'vitest';
import { cifrasAlumno, completadasPorMision, detalleAlumno, ordenarRanking, rankingDe, recortarRanking } from '../../src/profesor/estadisticas';
import { type Progreso, progresoVacio } from '../../src/game/progreso';

const p: Progreso = {
  ...progresoVacio(),
  misiones: {
    m01: { tutorialHecho: true, retos: { 'm01-r1': { xp: 15, fallos: 0, pistas: 0 }, 'm01-r2': { xp: 10, fallos: 3, pistas: 1 } }, completada: true, estrellas: 2 },
    m02: { tutorialHecho: true, retos: {}, completada: true, estrellas: 3 },
  },
};

describe('cifras del panel', () => {
  it('por alumno', () => {
    expect(cifrasAlumno(p)).toEqual({ xp: 25, rango: 'Despierto', completadas: 2, estrellas: 5, extras: 0, errores: 3, pistas: 1 });
    expect(cifrasAlumno(undefined).rango).toBe('Novato');
  });

  it('detalle por misión', () => {
    const d = detalleAlumno(p);
    expect(d).toHaveLength(13);
    expect(d[0]).toMatchObject({ numero: 1, completada: true, retosHechos: 2, xp: 25, errores: 3, pistas: 1 });
    expect(d[2]).toMatchObject({ numero: 3, completada: false, retosHechos: 0 });
  });

  it('completadas por misión', () => {
    expect(completadasPorMision([p, undefined, progresoVacio()])).toMatchObject({ 1: 1, 2: 1, 3: 0 });
  });

  it('ranking: XP, después misiones, después alias', () => {
    const f = [
      { alias: 'Zoe', xp: 50, misionesCompletadas: 2 },
      { alias: 'Ana', xp: 50, misionesCompletadas: 2 },
      { alias: 'Luis', xp: 50, misionesCompletadas: 3 },
      { alias: 'Eva', xp: 90, misionesCompletadas: 1 },
    ];
    expect(ordenarRanking(f).map((x) => x.alias)).toEqual(['Eva', 'Luis', 'Ana', 'Zoe']);
  });
});

describe('recortarRanking', () => {
  const filas = Array.from({ length: 15 }, (_, i) => ({ uid: `u${i + 1}` }));
  const uids = (f: { uid: string }[]) => f.map((x) => x.uid);

  it('deja los N primeros y la fila propia aparte con su puesto', () => {
    const r = recortarRanking(filas, 10, 'u13');
    expect(uids(r.visibles)).toEqual(uids(filas.slice(0, 10)));
    expect(r.propia).toEqual({ fila: { uid: 'u13' }, puesto: 13 });
  });

  it('sin fila propia aparte si ya está entre los primeros o no tiene fila', () => {
    expect(recortarRanking(filas, 10, 'u10').propia).toBeNull();
    expect(recortarRanking(filas, 10, 'nadie').propia).toBeNull();
    expect(recortarRanking(filas, 10, null).propia).toBeNull();
  });

  it('0 o un N mayor que la lista: todo', () => {
    expect(recortarRanking(filas, 0, 'u15').visibles).toHaveLength(15);
    expect(recortarRanking(filas, 20, 'u15')).toEqual({ visibles: filas, propia: null });
  });
});

describe('los tres rankings', () => {
  const misiones = [
    { uid: 'a', alias: 'Ana', xp: 300, rango: 'despierto', misionesCompletadas: 3 },
    { uid: 'b', alias: 'Beto', xp: 280, rango: 'despierto', misionesCompletadas: 3 },
  ];
  const retos = [
    { uid: 'b', alias: 'Beto', xp: 75, superadas: 1 },
    { uid: 'c', alias: 'Cris', xp: 125, superadas: 2 },
  ];
  const orden = (t: 'misiones' | 'retos' | 'total') => rankingDe(t, misiones, retos).map((f) => [f.uid, f.xp]);

  it('cada uno ordena por su XP; en el total cuentan las dos', () => {
    expect(orden('misiones')).toEqual([['a', 300], ['b', 280]]);
    expect(orden('retos')).toEqual([['c', 125], ['b', 75]]);
    expect(orden('total')).toEqual([['b', 355], ['a', 300], ['c', 125]]);
  });
});
