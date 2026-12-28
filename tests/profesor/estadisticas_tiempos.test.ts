import { describe, expect, it } from 'vitest';
import { Cronometro, HUECO_MAXIMO } from '../../src/game/cronometro';
import { type Progreso, progresoVacio } from '../../src/game/progreso';
import { progresoADoc, progresoDesdeDoc } from '../../src/firebase/modelo';
import { celdaAlumnoMision, desglosePersona, duracion, estadisticasMisiones, media } from '../../src/profesor/estadisticas';

const MIN = 60_000;

const a: Progreso = {
  ...progresoVacio(),
  misiones: {
    m01: {
      tutorialHecho: true,
      completada: true,
      estrellas: 3,
      pasos: { 'm01-t0': { fallos: 0, ms: 1 * MIN }, 'm01-t1': { fallos: 2, ms: 2 * MIN } },
      retos: { 'm01-r1': { xp: 15, fallos: 0, pistas: 0, ms: 3 * MIN }, 'm01-r2': { xp: 10, fallos: 4, pistas: 1, ms: 4 * MIN } },
    },
  },
};
const b: Progreso = {
  ...progresoVacio(),
  misiones: {
    // Guardado antes de las estadísticas: sin tiempos.
    m01: { tutorialHecho: true, completada: true, estrellas: 2, retos: { 'm01-r1': { xp: 10, fallos: 2, pistas: 0 } } },
  },
};

describe('cronómetro de trabajo', () => {
  it('suma el tiempo entre acciones y corta los huecos largos', () => {
    const c = new Cronometro(0);
    c.marcar(30_000);
    c.marcar(30_000 + 60 * MIN); // se fue una hora: cuenta como mucho HUECO_MAXIMO
    expect(c.ms).toBe(30_000 + HUECO_MAXIMO);
  });
  it('sin inicio, empieza a contar en la primera marca', () => {
    const c = new Cronometro();
    c.marcar(5 * MIN);
    c.marcar(6 * MIN);
    expect(c.ms).toBe(MIN);
  });
});

describe('estadísticas por alumno y misión', () => {
  it('celda: fallos de tutorial y retos, y tiempo total', () => {
    expect(celdaAlumnoMision(a, 'm01')).toEqual({ fallos: 6, pistas: 1, ms: 10 * MIN, completada: true, empezada: true });
    expect(celdaAlumnoMision(b, 'm01').ms).toBeNull();
    expect(celdaAlumnoMision(undefined, 'm01')).toMatchObject({ fallos: 0, empezada: false });
  });

  it('por misión, con desglose por paso y por reto', () => {
    const e = estadisticasMisiones([a, b, undefined], (id) => id)[0];
    expect(e).toMatchObject({ numero: 1, completadas: 2, alumnos: 3, fallosMedios: 4, msMedio: 10 * MIN });
    const r1 = e.etapas.find((x) => x.id === 'm01-r1')!;
    expect(r1).toMatchObject({ tipo: 'reto', hechos: 2, fallosMedios: 1, msMedio: 3 * MIN });
    const t1 = e.etapas.find((x) => x.id === 'm01-t1')!;
    expect(t1).toMatchObject({ tipo: 'paso', hechos: 1, fallosMedios: 2, msMedio: 2 * MIN });
  });

  it('por persona, con las mismas etapas que por misión', () => {
    const [m1, m2] = desglosePersona(a, (id) => id);
    expect(m1).toMatchObject({ numero: 1, completada: true, fallos: 6, pistas: 1, ms: 10 * MIN });
    expect(m1.etapas.map((x) => x.nombre)).toEqual(estadisticasMisiones([a], (id) => id)[0].etapas.map((x) => x.nombre));
    expect(m1.etapas.find((x) => x.id === 'm01-t1')).toMatchObject({ hecho: true, fallos: 2, pistas: null, ms: 2 * MIN });
    expect(m1.etapas.find((x) => x.id === 'm01-r2')).toMatchObject({ hecho: true, fallos: 4, pistas: 1, ms: 4 * MIN });
    expect(m2.empezada).toBe(false);
    expect(m2.etapas.every((x) => !x.hecho && x.fallos === null)).toBe(true);
  });

  it('por persona, lo guardado antes de las estadísticas sale hecho y sin cifras', () => {
    const m1 = desglosePersona(b, (id) => id)[0];
    expect(m1.etapas.find((x) => x.id === 'm01-t1')).toMatchObject({ hecho: true, fallos: null, ms: null });
    expect(m1.etapas.find((x) => x.id === 'm01-r1')).toMatchObject({ hecho: true, fallos: 2, ms: null });
    expect(m1.etapas.find((x) => x.id === 'm01-r2')).toMatchObject({ hecho: false, fallos: null });
  });

  it('formato de duración y media', () => {
    expect(duracion(null)).toBe('—');
    expect(duracion(42_000)).toBe('42 s');
    expect(duracion(12 * MIN)).toBe('12 min');
    expect(duracion(65 * MIN)).toBe('1 h 05 min');
    expect(media([])).toBeNull();
  });
});

describe('Firestore', () => {
  it('los tiempos y pasos van y vuelven del documento (claves cortas)', () => {
    const d = progresoADoc(a, 'x');
    expect(d.misiones.m01.pasos?.['m01-t1']).toEqual({ f: 2, ms: 2 * MIN });
    const vuelta = progresoDesdeDoc(d);
    expect(vuelta.misiones.m01).toEqual(a.misiones.m01);
  });
  it('un documento sin estadísticas sigue igual', () => {
    const vuelta = progresoDesdeDoc(progresoADoc(b, 'x'));
    expect(vuelta.misiones.m01).toEqual(b.misiones.m01);
    expect(JSON.stringify(progresoADoc(b, 'x'))).not.toContain('pasos');
  });
});
