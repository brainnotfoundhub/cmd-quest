import { describe, expect, it } from 'vitest';
import { POLITICA_LIBRE, SalidaCapturada, politicaDeLaboratorio } from '../../src/engine';
import { estadoDe, importarLaboratorio, laboratorioNuevo } from '../../src/game/laboratorio';

describe('Laboratorio (GDD 13)', () => {
  it('solo las órdenes de la misión 1 y de las completadas', () => {
    const p = politicaDeLaboratorio([1, 2]);
    expect(p.estado('help')).toEqual({ tipo: 'disponible' });
    expect(p.estado('dir')).toEqual({ tipo: 'disponible' });
    expect(p.estado('md')).toEqual({ tipo: 'noAprendido', mision: 3 });
    expect(p.estado('.bat')).toEqual({ tipo: 'noAprendido', mision: 9 });
    expect(politicaDeLaboratorio([9]).estado('copy con')).toEqual({ tipo: 'disponible' });
  });

  it('una orden no aprendida da NO_APRENDIDO', async () => {
    const s = laboratorioNuevo(politicaDeLaboratorio([1]));
    const r = await s.ejecutar('dir', { salida: new SalidaCapturada() });
    expect(r.codigos).toEqual(['NO_APRENDIDO']);
  });

  it('exportar e importar conserva el disco y la carpeta', async () => {
    const s = laboratorioNuevo(POLITICA_LIBRE);
    await s.ejecutar('md D:\\Mio', { salida: new SalidaCapturada() });
    await s.ejecutar('cd /d D:\\Mio', { salida: new SalidaCapturada() });
    await s.ejecutar('echo hola> nota.txt', { salida: new SalidaCapturada() });
    const json = JSON.stringify(estadoDe(s));
    const otra = importarLaboratorio(json, POLITICA_LIBRE)!;
    const salida = new SalidaCapturada();
    await otra.ejecutar('type nota.txt', { salida });
    expect(salida.texto).toContain('hola');
    expect(importarLaboratorio('{"x":1}', POLITICA_LIBRE)).toBeNull();
    expect(importarLaboratorio('no es json', POLITICA_LIBRE)).toBeNull();
  });
});
