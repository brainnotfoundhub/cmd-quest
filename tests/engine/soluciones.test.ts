// Las soluciones de referencia de las misiones 2 a 8 se ejecutan en el motor sin errores.
// (Comprobar que además superan su validador llega con el motor de validadores, F4.)

import { describe, expect, it } from 'vitest';
import { MISIONES_SIN_M01 } from '../../src/content/missions';
import { SalidaCapturada, Shell, Vfs } from '../../src/engine';
import { relojFijo } from './ayudante';

const retos = MISIONES_SIN_M01.filter((m) => m.numero <= 8).flatMap((m) => m.retos.map((r) => [r.id, m, r] as const));

describe('soluciones de referencia (misiones 2-8)', () => {
  it.each(retos)('%s', async (_id, m, r) => {
    const vfs = new Vfs(m.baseFs, { reloj: relojFijo() });
    if (r.setup) vfs.aplicarSemilla(r.setup);
    const shell = new Shell({ vfs, cwdInicial: r.cwd ?? m.cwdInicial, esperar: async () => {} });
    const respuestas = [...(r.solucion.respuestas ?? [])];
    const teclado = { leerLinea: async () => respuestas.shift() ?? null, leerTecla: async () => respuestas.shift() ?? null };
    for (const c of r.solucion.comandos ?? []) {
      const salida = new SalidaCapturada();
      const res = await shell.ejecutar(c, { salida, teclado });
      expect(res.codigos, `${c}\n${salida.texto}`).toEqual([]);
    }
  });
});
