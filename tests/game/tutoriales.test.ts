// Cada tutorial se completa paso a paso tecleando el comando sugerido de cada paso, igual que
// en la pantalla de misión: el escenario se conserva entre pasos y la validación mira solo el paso.

import { describe, expect, it } from 'vitest';
import { MISIONES } from '../../src/content/missions';
import { type Editor, type Entrada, Interrupcion, SalidaCapturada, formatearRuta } from '../../src/engine';
import { comoAdministrador, crearEscenario } from '../../src/game/escenario';
import { type EventoOrden, marcaReloj, validar } from '../../src/game/validadores';

describe('cada tutorial se completa con sus comandos sugeridos', () => {
  it.each(MISIONES.map((m) => [m.id, m] as const))('%s', async (_id, m) => {
    let shell = crearEscenario(m, null, async () => {});
    for (const paso of m.tutorial) {
      if (paso.administrador && !shell.administrador) shell = comoAdministrador(shell, async () => {});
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
      for (const [i, c] of (sol.comandos ?? []).entries()) {
        // El paso no puede acabar antes de la última orden: si no, no da tiempo a hacer lo que pide el texto.
        if (i > 0) {
          const antes = await validar(paso.validador, { eventos, vfs: shell.vfs });
          expect(antes.ok, `${paso.id} se completa antes de «${c}»`).toBe(false);
        }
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
        eventos.push({ linea: c, salida: salida.texto, codigos: res.codigos, cwd: formatearRuta(shell.rutaActual()), prompt: shell.textoPrompt(), formatoPrompt: shell.formatoPrompt, reloj: marcaReloj(shell) });
      }
      const r = await validar(paso.validador, { eventos, vfs: shell.vfs });
      expect(r, `${paso.id}\n${eventos.map((e) => `${e.linea}\n${e.salida}`).join('\n')}`).toMatchObject({ ok: true });
    }
  });
});

describe('los pasos que piden una comprobación la esperan', () => {
  /** Ejecuta `previas` (pasos anteriores) y `ordenes` en el paso; devuelve si está superado tras cada orden. */
  const superado = async (id: string, previas: string[], ordenes: string[]) => {
    const m = MISIONES.find((x) => id.startsWith(`${x.id}-`))!;
    const paso = m.tutorial.find((p) => p.id === id)!;
    let shell = crearEscenario(m, null, async () => {});
    if (paso.administrador) shell = comoAdministrador(shell, async () => {});
    for (const c of previas) await shell.ejecutar(c, { salida: new SalidaCapturada() });
    const eventos: EventoOrden[] = [];
    const oks: boolean[] = [];
    for (const c of ordenes) {
      const salida = new SalidaCapturada();
      const res = await shell.ejecutar(c, { salida });
      eventos.push({ linea: c, salida: salida.texto, codigos: res.codigos, cwd: formatearRuta(shell.rutaActual()), prompt: shell.textoPrompt(), formatoPrompt: shell.formatoPrompt, reloj: marcaReloj(shell) });
      oks.push((await validar(paso.validador!, { eventos, vfs: shell.vfs })).ok);
    }
    return oks;
  };

  // Comprobar antes de hacer el cambio no vale: hay que ver el resultado.
  it.each<[string, string[], string[]]>([
    ['m01-t3d', [], ['date /t', 'date 15-03-2027', 'date /t']],
    ['m01-t3e', [], ['time 10:30', 'date /t', 'time /t']],
    ['m03-t1', [], ['dir', 'md prueba', 'dir']],
    ['m04-t4', ['copy nota.txt nuevo.txt'], ['dir', 'dir Archivo', 'move nuevo.txt Archivo', 'dir archivo', 'dir']],
    ['m05-t5', [], ['dir', 'ren *.tmp *.old', 'dir *.old']],
    ['m06-t3', [], ['dir', 'attrib +h prueba.txt', 'dir /a', 'dir']],
    ['m07-t3', [], ['tree C:\\Proyecto /f', 'xcopy C:\\Proyecto E:\\Prueba2 /s /i', 'tree E:\\Prueba2 /f']],
    ['m08-t2', ['echo Hola > saludo.txt'], ['type saludo.txt', 'echo Adiós >> saludo.txt', 'type saludo.txt']],
    ['m09-t3', ['echo echo Hola Matrix> hola.bat'], ['hola', 'echo @echo off> hola.bat', 'echo echo Hola Matrix>> hola.bat', 'type hola.bat', 'hola']],
  ])('%s', async (id, previas, ordenes) => {
    expect(await superado(id, previas, ordenes)).toEqual(ordenes.map((_, i) => i === ordenes.length - 1));
  });
});
