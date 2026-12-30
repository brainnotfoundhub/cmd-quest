import { describe, expect, it } from 'vitest';
import { MISIONES, NUMERO_PRUEBA } from '../../src/content/missions';
import { vaivenEnReposo } from '../../src/ui/nave/ciudad';
import { ESTACIONES, LINEAS, PLANO, lineaDe, posicionTren, tramo, trazado } from '../../src/ui/nave/redMetro';

describe('plano de metro del mapa', () => {
  it('hay una estación por misión y otra para La Prueba', () => {
    expect(ESTACIONES).toHaveLength(NUMERO_PRUEBA);
    for (const m of MISIONES) expect(ESTACIONES[m.numero - 1].ramal, m.id).toBeDefined();
    expect(ESTACIONES[NUMERO_PRUEBA - 1].ramal).toBeUndefined();
  });
  it('cada misión está en una sola línea y las líneas van seguidas', () => {
    for (let n = 1; n <= NUMERO_PRUEBA; n++) expect(LINEAS.filter((l) => n >= l.desde && n <= l.hasta)).toEqual([lineaDe(n)]);
  });
  it('las estaciones y sus ramales caben en el plano y no se pisan', () => {
    const puntos = ESTACIONES.flatMap((e) => (e.ramal ? [e.punto, e.ramal] : [e.punto]));
    puntos.forEach(([x, y], i) => {
      expect(x > 40 && x < PLANO.ancho - 40 && y > 40 && y < PLANO.alto - 40).toBe(true);
      for (const [a, b] of puntos.slice(i + 1)) expect(Math.hypot(a - x, b - y)).toBeGreaterThan(45);
    });
  });
  it('las vías unen estaciones con tramos rectos o en diagonal', () => {
    for (let n = 1; n < NUMERO_PRUEBA; n++) {
      const p = tramo(n);
      expect(p[0]).toBe(ESTACIONES[n - 1].punto);
      expect(p.at(-1)).toBe(ESTACIONES[n].punto);
      p.slice(1).forEach(([x, y], i) => {
        const dx = Math.abs(x - p[i][0]);
        const dy = Math.abs(y - p[i][1]);
        expect(dx === 0 || dy === 0 || Math.abs(dx - dy) <= 10, `tramo ${n}`).toBe(true);
      });
    }
  });
  it('redondea las esquinas del trazado', () => {
    expect(trazado([[0, 0], [100, 0]], 10)).toBe('M0 0L100 0');
    expect(trazado([[0, 0], [100, 0], [100, 100]], 10)).toBe('M0 0L90 0Q100 0 100 10L100 100');
  });
  it('el tren para en los dos extremos y vuelve', () => {
    expect(posicionTren(0)).toBe(0);
    expect(posicionTren(4.5)).toBe(1);
    expect(posicionTren(9)).toBe(0);
  });
  it('la ciudad se mece despacio', () => {
    for (let s = 0; s < 70; s++) expect(Math.abs(vaivenEnReposo(s + 1) - vaivenEnReposo(s))).toBeLessThan(0.06);
  });
});
