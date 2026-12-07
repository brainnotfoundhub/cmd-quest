import { describe, expect, it } from 'vitest';
import { HISTORIA, PERSONAJES } from '../../src/ui/nave/historia';
import { caracteresEn, repartir, tituloPaso } from '../../src/ui/tecleo';
import { MISIONES } from '../../src/content/missions';
import { AVATARES, bordeInterior, desenfocar } from '../../src/ui/avatar/variantes';
import { AVATAR_TUTOR } from '../../src/config';

describe('texto progresivo del Tutor', () => {
  it('reparte los caracteres visibles entre los trozos en orden', () => {
    expect(repartir([3, 5, 2], 0)).toEqual([0, 0, 0]);
    expect(repartir([3, 5, 2], 4)).toEqual([3, 1, 0]);
    expect(repartir([3, 5, 2], 99)).toEqual([3, 5, 2]);
  });
  it('va a unos 110 caracteres por segundo', () => {
    expect(caracteresEn(1000)).toBe(110);
    expect(caracteresEn(-5)).toBe(0);
  });
  it('todos los pasos informativos tienen título para la lista', () => {
    for (const m of MISIONES) for (const p of m.tutorial) if (p.informativo) expect(p.titulo, p.id).toBeTruthy();
    for (const m of MISIONES) for (const p of m.tutorial) expect(tituloPaso(p).length, p.id).toBeLessThanOrEqual(24);
  });
});

describe('avatares', () => {
  it('la variante configurada existe y las cuatro del Tutor siguen siendo dos hombres y dos mujeres', () => {
    expect(AVATARES[AVATAR_TUTOR]).toBeDefined();
    const tutor = (['pelo-corto', 'barba', 'melena', 'mono'] as const).map((id) => AVATARES[id]);
    expect(tutor.filter((a) => a.fina)).toHaveLength(2);
  });
  it('cada personaje de la historia tiene su avatar', () => {
    for (const p of Object.values(PERSONAJES)) expect(AVATARES[p.avatar]).toBeDefined();
    for (const e of Object.values(HISTORIA)) for (const l of [...e.inicio, ...e.fin]) expect(PERSONAJES[l.quien]).toBeDefined();
  });
  it('el borde interior brilla en el contorno y no en el centro', () => {
    const W = 40;
    const v = new Float32Array(W * W);
    for (let y = 10; y < 30; y++) for (let x = 10; x < 30; x++) v[y * W + x] = 1;
    const b = v.slice();
    desenfocar(b, W, W, 3);
    expect(bordeInterior(v[20 * W + 10], b[20 * W + 10])).toBeGreaterThan(0.9);
    expect(bordeInterior(v[20 * W + 20], b[20 * W + 20])).toBe(0);
    expect(bordeInterior(v[0], b[0])).toBe(-1);
  });
});
