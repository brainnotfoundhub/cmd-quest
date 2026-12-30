import { describe, expect, it } from 'vitest';
import { ALERTAS } from '../src/content/alertas';
import { MISIONES, MISIONES_SIN_M01 } from '../src/content/missions';
import { EXTRAS } from '../src/content/missions/extras';

describe('contenido de misiones 2-12', () => {
  it('tiene las misiones 2 a 12 en orden, con ids únicos', () => {
    expect(MISIONES_SIN_M01.map((m) => m.numero)).toEqual([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]);
    for (const m of MISIONES_SIN_M01) {
      expect(m.id).toBe(`m${String(m.numero).padStart(2, '0')}`);
    }
  });

  it('cada misión tiene tutorial y al menos un reto jefe', () => {
    for (const m of MISIONES_SIN_M01) {
      expect(m.tutorial.length, m.id).toBeGreaterThan(0);
      expect(m.retos.some((r) => r.jefe), m.id).toBe(true);
    }
  });

  it('cada paso práctico del tutorial explica después qué ha visto el alumno', () => {
    for (const m of MISIONES) {
      for (const t of m.tutorial) {
        if (!t.informativo) expect(t.explicacion?.trim(), t.id).toBeTruthy();
      }
    }
  });

  it('cada objetivo que ve el alumno tiene un nombre propio y corto', () => {
    const conObjetivos = [...MISIONES.flatMap((m) => [...m.tutorial, ...m.retos]), ...Object.values(EXTRAS), ...ALERTAS];
    for (const { id, validador: v } of conObjetivos) {
      if (v?.t !== 'all' && v?.t !== 'seq') continue;
      const nombres = v.items.map((i) => i.nombre?.trim() ?? '');
      for (const n of nombres) {
        expect(n, id).not.toBe('');
        expect(n.length, `${id}: ${n}`).toBeLessThanOrEqual(40);
      }
      expect(new Set(nombres).size, id).toBe(nombres.length);
    }
  });

  it('los ids de pasos y retos no se repiten', () => {
    const ids = MISIONES_SIN_M01.flatMap((m) => [...m.tutorial.map((t) => t.id), ...m.retos.map((r) => r.id)]);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('cada reto tiene enunciado, dos pistas y solución de referencia', () => {
    for (const m of MISIONES_SIN_M01) {
      for (const r of m.retos) {
        expect(r.enunciado.trim(), r.id).not.toBe('');
        expect(r.pista1.trim(), r.id).not.toBe('');
        expect(r.pista2.trim(), r.id).not.toBe('');
        const s = r.solucion;
        const pasos = (s.comandos?.length ?? 0) + Object.keys(s.ficheros ?? {}).length;
        expect(pasos, r.id).toBeGreaterThan(0);
      }
    }
  });

  it('las expresiones regulares de los validadores compilan', () => {
    const revisar = (v: unknown, donde: string): void => {
      if (Array.isArray(v)) return v.forEach((x) => revisar(x, donde));
      if (v && typeof v === 'object') {
        for (const [k, x] of Object.entries(v)) {
          if ((k === 'patron' || k === 'regex') && typeof x === 'string') {
            expect(() => new RegExp(x), `${donde}: ${x}`).not.toThrow();
          } else {
            revisar(x, donde);
          }
        }
      }
    };
    for (const m of MISIONES_SIN_M01) {
      for (const t of m.tutorial) revisar(t.validador, t.id);
      for (const r of m.retos) revisar(r.validador, r.id);
    }
  });
});
