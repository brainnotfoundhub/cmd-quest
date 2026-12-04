import { describe, expect, it } from 'vitest';
import { cifrasAlumno, completadasPorMision, detalleAlumno, ordenarRanking } from '../../src/profesor/estadisticas';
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
    expect(cifrasAlumno(p)).toEqual({ xp: 25, rango: 'Despierto', completadas: 2, estrellas: 5, errores: 3, pistas: 1 });
    expect(cifrasAlumno(undefined).rango).toBe('Novato');
  });

  it('detalle por misión', () => {
    const d = detalleAlumno(p);
    expect(d).toHaveLength(12);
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
