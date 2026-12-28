import { describe, expect, it } from 'vitest';
import { HISTORIA, PERSONAJES } from '../../src/ui/nave/historia';
import { caracteresEn, repartir, tituloPaso } from '../../src/ui/tecleo';
import { MISIONES } from '../../src/content/missions';
import { AVATARES } from '../../src/ui/avatar/personajes';
import { encuadre, parpadeo, tono } from '../../src/ui/avatar/retrato';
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
  it('el avatar del Tutor existe', () => {
    expect(AVATARES[AVATAR_TUTOR]).toBeDefined();
  });
  it('cada retrato tiene cara, boca y capas ordenadas de atrás hacia delante', () => {
    for (const { nombre, capas } of Object.values(AVATARES)) {
      const z = capas.map((c) => c.z);
      expect(z, nombre).toEqual([...z].sort((a, b) => a - b));
      expect(capas.find((c) => c.z === 0)?.letras, nombre).toBe(true);
      expect(capas.filter((c) => c.parte === 'boca'), nombre).toHaveLength(1);
      // Morfeo y Cypher llevan gafas de sol: no tienen capa de ojos.
      expect(capas.filter((c) => c.parte === 'ojos'), nombre).toHaveLength(['Morfeo', 'Cypher'].includes(nombre) ? 0 : 1);
    }
  });
  it('cada personaje de la historia tiene su avatar', () => {
    for (const p of Object.values(PERSONAJES)) expect(AVATARES[p.avatar]).toBeDefined();
    for (const e of Object.values(HISTORIA)) for (const l of [...e.inicio, ...e.fin]) expect(PERSONAJES[l.quien]).toBeDefined();
  });
  it('los tonos van del casi negro al casi blanco y no se salen', () => {
    expect(tono(0)).toBe('rgba(2, 15, 11, 1)');
    expect(tono(9, 0.5)).toBe('rgba(224, 255, 242, 0.5)');
    expect(tono(-1)).toBe(tono(0));
  });
  it('parpadea un instante y el resto del tiempo tiene los ojos abiertos', () => {
    expect(parpadeo(1)).toBe(1);
    expect(parpadeo(5.075)).toBe(0.08);
    expect(parpadeo(5.2)).toBe(1);
  });
  it('cuanto más pequeño es el retrato, más se acerca la cara', () => {
    expect(encuadre(44).ancho).toBeLessThan(encuadre(132).ancho);
    expect(encuadre(132).ancho).toBeLessThan(encuadre(300).ancho);
  });
});
