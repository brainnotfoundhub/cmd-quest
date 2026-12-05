import { describe, expect, it } from 'vitest';
import { COMANDOS } from '../../src/content/comandos';
import { MISIONES } from '../../src/content/missions';
import { MISION_DE_COMANDO } from '../../src/engine/shell/politica';
import { buscarComandos, fichaHasta, nivelChuleta } from '../../src/game/chuleta';
import { progresoVacio } from '../../src/game/progreso';

const hecha = { tutorialHecho: true, retos: {}, completada: true, estrellas: 1 };

describe('contenido de la chuleta de comandos', () => {
  it('explica todo lo de comandosNuevos de cada misión, en esa misión o antes', () => {
    for (const m of MISIONES) {
      for (const c of m.comandosNuevos) {
        const f = COMANDOS.find((x) => x.cubre.includes(c));
        expect(f, `${m.id}: ${c}`).toBeDefined();
        expect(f!.mision, `${m.id}: ${c}`).toBeLessThanOrEqual(m.numero);
      }
    }
  });

  it('cada comando de la política aparece en la misión en que se aprende', () => {
    for (const [nombre, n] of Object.entries(MISION_DE_COMANDO)) {
      const nombres = (x: (typeof COMANDOS)[number]) => [x.nombre, ...(x.alias ?? []), ...x.cubre].map((s) => s.toLowerCase());
      const f =
        COMANDOS.find((x) => nombres(x).includes(nombre)) ?? COMANDOS.find((x) => nombres(x).some((s) => s.split(' ')[0] === nombre));
      expect(f, nombre).toBeDefined();
      expect(f!.mision, nombre).toBe(n);
    }
  });

  it('ids únicos y opciones de misiones posteriores a la del comando', () => {
    expect(new Set(COMANDOS.map((f) => f.id)).size).toBe(COMANDOS.length);
    for (const f of COMANDOS) for (const o of f.opciones ?? []) if (o.mision) expect(o.mision).toBeGreaterThan(f.mision);
  });
});

describe('nivel y búsqueda', () => {
  it('nivel = misión en curso o última completada', () => {
    const p = progresoVacio();
    expect(nivelChuleta(p, 0, false)).toBe(0);
    expect(nivelChuleta(p, 3, false)).toBe(1);
    p.misiones.m01 = hecha;
    p.misiones.m02 = hecha;
    expect(nivelChuleta(p, 3, false)).toBe(3);
    expect(nivelChuleta(p, 2, false)).toBe(2);
    expect(nivelChuleta(p, 0, true)).toBe(12);
  });

  it('oculta comandos y opciones que aún no tocan', () => {
    const dir = COMANDOS.find((f) => f.id === 'dir')!;
    expect(fichaHasta(dir, 1)).toBeNull();
    expect(fichaHasta(dir, 2)!.opciones!.map((o) => o.o)).toEqual(['/b', '/s']);
    expect(fichaHasta(dir, 6)!.opciones!.some((o) => o.o === '/a:h')).toBe(true);
  });

  it('busca sin mayúsculas ni tildes, por nombre, alias u opción', () => {
    expect(buscarComandos('MKDIR', 12).map((f) => f.id)).toEqual(['md']);
    expect(buscarComandos('ocultos', 2).map((f) => f.id)).toEqual([]);
    expect(buscarComandos('ocultos', 6).map((f) => f.id)).toContain('dir');
    expect(buscarComandos('xcopy', 6)).toEqual([]);
    expect(buscarComandos('', 1)).toHaveLength(COMANDOS.filter((f) => f.mision === 1).length);
    expect(buscarComandos('fichero oculto', 12).map((f) => f.id)).toContain('attrib');
  });
});
