// Cada reto (y cada reto extra) se supera ejecutando su solución de referencia en su escenario
// (GDD 10 y NOTAS_misiones), con el mismo motor de validadores que usa la pantalla de misión.

import { describe, expect, it } from 'vitest';
import { MISIONES } from '../../src/content/missions';
import { EXTRAS } from '../../src/content/missions/extras';
import type { ExtraDef, MissionDef } from '../../src/content/missions/types';
import { type Editor, type Entrada, SalidaCapturada, formatearRuta } from '../../src/engine';
import { crearEscenario } from '../../src/game/escenario';
import { type EventoOrden, marcaReloj, validar } from '../../src/game/validadores';

const retos: [string, MissionDef, ExtraDef][] = MISIONES.flatMap((m) => [...m.retos, EXTRAS[m.id]].map((r): [string, MissionDef, ExtraDef] => [r.id, m, r]));

describe('cada reto se supera con su solución de referencia', () => {
  it.each(retos)('%s', async (_id, m, r) => {
    const shell = crearEscenario(m, r, async () => {});
    const ficheros = Object.entries(r.solucion.ficheros ?? {});
    const contenidoDe = (ruta: string) => ficheros.find(([k]) => k.toLowerCase() === ruta.toLowerCase())?.[1];
    const editor: Editor = {
      async abrir(datos) {
        const texto = contenidoDe(datos.ruta);
        if (texto === undefined) throw new Error(`notepad abre ${datos.ruta}, que no está en la solución`);
        datos.guardar(texto);
      },
    };
    const eventos: EventoOrden[] = [];
    const respuestas = [...(r.solucion.respuestas ?? [])];
    for (const c of r.solucion.comandos ?? []) {
      const entrada: string[] = [];
      const con = /^copy\s+con\s+(.+)$/i.exec(c);
      if (con) {
        const destino = shell.resolver(con[1].trim());
        const texto = destino.ok ? contenidoDe(formatearRuta(destino.ruta)) : undefined;
        if (texto === undefined) throw new Error(`copy con escribe ${con[1]}, que no está en la solución`);
        entrada.push(...(texto + '\x1a').split('\n'));
      }
      const teclado: Entrada = {
        leerLinea: async () => entrada.shift() ?? respuestas.shift() ?? null,
        leerTecla: async () => entrada.shift() ?? respuestas.shift() ?? null,
      };
      const salida = new SalidaCapturada();
      const res = await shell.ejecutar(c, { salida, teclado, editor });
      eventos.push({
        linea: c,
        salida: salida.texto,
        codigos: res.codigos,
        cwd: formatearRuta(shell.rutaActual()),
        prompt: shell.textoPrompt(),
        formatoPrompt: shell.formatoPrompt, reloj: marcaReloj(shell),
      });
    }
    const resultado = await validar(r.validador, { eventos, vfs: shell.vfs });
    expect(resultado, eventos.map((e) => `${e.linea}\n${e.salida}`).join('\n')).toMatchObject({ ok: true });
  });
});
