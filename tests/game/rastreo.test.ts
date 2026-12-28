import { describe, expect, it } from 'vitest';
import { MISIONES } from '../../src/content/missions';
import { type SituacionReto, ambienteDeReto } from '../../src/game/ambiente';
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

  it('solo lo tiene la misión 1', () => {
    expect(MISIONES.filter((m) => m.rastreo).map((m) => m.id)).toEqual(['m01']);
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
  const base: SituacionReto = { superado: false, error: false, jefe: false, racha: 0, rastreo: null };

  it('sin rastreo: calma, error, jefe, acierto y racha', () => {
    expect(ambienteDeReto(base)).toBe('calma');
    expect(ambienteDeReto({ ...base, jefe: true })).toBe('jefe');
    expect(ambienteDeReto({ ...base, jefe: true, error: true })).toBe('error');
    expect(ambienteDeReto({ ...base, superado: true, racha: 4 })).toBe('acierto');
    expect(ambienteDeReto({ ...base, superado: true, racha: 5 })).toBe('racha');
  });

  it('con rastreo, el color sigue el nivel', () => {
    const color = (rastreo: number) => ambienteDeReto({ ...base, jefe: true, error: true, rastreo });
    expect([0, 1, 2, 3, 4, 5].map(color)).toEqual(['calma', 'rastreo-bajo', 'rastreo-bajo', 'rastreo-medio', 'rastreo-medio', 'rastreo-alto']);
    expect(ambienteDeReto({ ...base, superado: true, rastreo: 5 })).toBe('acierto');
  });
});
