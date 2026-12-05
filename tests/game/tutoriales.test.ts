// Cada tutorial se completa paso a paso tecleando el comando sugerido de cada paso, igual que
// en la pantalla de misión: el escenario se conserva entre pasos y la validación mira solo el paso.

import { describe, expect, it } from 'vitest';
import { MISIONES } from '../../src/content/missions';
import { type Editor, type Entrada, Interrupcion, SalidaCapturada, formatearRuta } from '../../src/engine';
import { crearEscenario } from '../../src/game/escenario';
import { type EventoOrden, validar } from '../../src/game/validadores';

describe('cada tutorial se completa con sus comandos sugeridos', () => {
  it.each(MISIONES.map((m) => [m.id, m] as const))('%s', async (_id, m) => {
    const shell = crearEscenario(m, null, async () => {});
    for (const paso of m.tutorial) {
      if (!paso.validador) continue;
      const sol = paso.solucion ?? { comandos: [paso.comandoSugerido ?? ''] };
      const ficheros = Object.entries(sol.ficheros ?? {});
      const contenidoDe = (ruta: string) => ficheros.find(([k]) => k.toLowerCase() === ruta.toLowerCase())?.[1];
      const editor: Editor = {
        async abrir(datos) {
          const texto = contenidoDe(datos.ruta);
          if (texto === undefined) throw new Error(`${paso.id}: notepad abre ${datos.ruta}, que no está en la solución`);
          datos.guardar(texto);
        },
      };
      const respuestas = [...(sol.respuestas ?? [])];
      const interrupcion = new Interrupcion();
      const eventos: EventoOrden[] = [];
      for (const c of sol.comandos ?? []) {
        expect(c, `${paso.id} sin comandos`).toBeTruthy();
        const entrada: string[] = [];
        const con = /^copy\s+con\s+(.+)$/i.exec(c);
        if (con) {
          const destino = shell.resolver(con[1].trim());
          const texto = destino.ok ? contenidoDe(formatearRuta(destino.ruta)) : undefined;
          if (texto === undefined) throw new Error(`${paso.id}: copy con ${con[1]}, que no está en la solución`);
          entrada.push(...(texto + '\x1a').split('\n'));
        }
        const leer = async () => {
          const r = entrada.shift() ?? respuestas.shift() ?? null;
          if (r === '^C') {
            interrupcion.pedir();
            return null;
          }
          return r;
        };
        const teclado: Entrada = { leerLinea: leer, leerTecla: leer };
        const salida = new SalidaCapturada();
        const res = await shell.ejecutar(c, { salida, teclado, editor, interrupcion });
        eventos.push({ linea: c, salida: salida.texto, codigos: res.codigos, cwd: formatearRuta(shell.rutaActual()), prompt: shell.textoPrompt(), formatoPrompt: shell.formatoPrompt });
      }
      const r = await validar(paso.validador, { eventos, vfs: shell.vfs });
      expect(r, `${paso.id}\n${eventos.map((e) => `${e.linea}\n${e.salida}`).join('\n')}`).toMatchObject({ ok: true });
    }
  });
});
