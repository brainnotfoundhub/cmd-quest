import { describe, expect, it } from 'vitest';
import { TAREAS_PRUEBA } from '../../src/content/prueba';
import { type Editor, type Entrada, SalidaCapturada, formatearRuta } from '../../src/engine';
import {
  MAX_HISTORIAL,
  PUNTOS_MAXIMOS,
  anotar,
  completarTarea,
  escenarioTarea,
  nivelAlcanzado,
  nota,
  nuevoIntento,
  siguienteTarea,
} from '../../src/game/prueba';
import { type EventoOrden, marcaReloj, validar } from '../../src/game/validadores';

describe('La Prueba (GDD 12)', () => {
  it('25 tareas, 5 niveles, 75 puntos', () => {
    expect(TAREAS_PRUEBA).toHaveLength(25);
    expect(PUNTOS_MAXIMOS).toBe(75);
    expect(TAREAS_PRUEBA.map((t) => t.nivel).join('')).toBe('1111122222333334444455555');
    expect(new Set(TAREAS_PRUEBA.map((t) => t.id)).size).toBe(25);
  });

  it('nota y nivel', () => {
    const ids = (n: number) => TAREAS_PRUEBA.filter((t) => t.nivel <= n).map((t) => t.id);
    expect(nota([])).toBe(0);
    expect(nota(ids(3))).toBe(4);
    expect(nota(ids(4))).toBe(6.7);
    expect(nota(ids(5))).toBe(10);
    expect(nivelAlcanzado(ids(2))).toBe(2);
    expect(nivelAlcanzado([...ids(2), '3.1'])).toBe(2);
    expect(siguienteTarea(ids(2))?.id).toBe('3.1');
    expect(siguienteTarea(ids(5))).toBeNull();
  });

  it('completar todas las tareas finaliza el intento', () => {
    let i = nuevoIntento('x', 0);
    for (const t of TAREAS_PRUEBA) i = completarTarea(i, t.id);
    expect(i).toMatchObject({ estado: 'finalizado', nota: 10, nivelAlcanzado: 5, puntos: 75 });
  });

  it('el historial se corta en 500', () => {
    let i = nuevoIntento('x', 0);
    for (let n = 0; n < MAX_HISTORIAL + 10; n++) i = anotar(i, { t: n, tarea: '1.1', cmd: 'dir', ok: true });
    expect(i.historial).toHaveLength(MAX_HISTORIAL);
  });
});

describe('cada tarea se supera con su solución de referencia', () => {
  it.each(TAREAS_PRUEBA.map((t) => [t.id, t] as const))('%s', async (_id, t) => {
    const shell = escenarioTarea(t, async () => {});
    const ficheros = Object.entries(t.solucion.ficheros ?? {});
    const editor: Editor = {
      async abrir(datos) {
        const texto = ficheros.find(([k]) => k.toLowerCase() === datos.ruta.toLowerCase())?.[1];
        if (texto === undefined) throw new Error(`notepad abre ${datos.ruta}`);
        datos.guardar(texto);
      },
    };
    const respuestas = [...(t.solucion.respuestas ?? [])];
    const teclado: Entrada = { leerLinea: async () => respuestas.shift() ?? null, leerTecla: async () => respuestas.shift() ?? null };
    const eventos: EventoOrden[] = [];
    // Antes de la solución, la tarea no está superada.
    expect((await validar(t.validador, { eventos, vfs: shell.vfs })).ok).toBe(false);
    for (const c of t.solucion.comandos ?? []) {
      const salida = new SalidaCapturada();
      const res = await shell.ejecutar(c, { salida, teclado, editor });
      eventos.push({ linea: c, salida: salida.texto, codigos: res.codigos, cwd: formatearRuta(shell.rutaActual()), prompt: shell.textoPrompt(), formatoPrompt: shell.formatoPrompt, reloj: marcaReloj(shell) });
    }
    const r = await validar(t.validador, { eventos, vfs: shell.vfs });
    expect(r, eventos.map((e) => `${e.linea}\n${e.salida}`).join('\n')).toMatchObject({ ok: true });
  });
});

describe('el enunciado no dice la orden, así que valen otras', () => {
  it.each([
    ['3.3', ['robocopy C:\\Fotos D:\\Copia\\Fotos /e']],
    ['3.5', ['rd /s /q D:\\Espejo', 'xcopy Web D:\\Espejo /e /i']],
  ])('%s', async (id, comandos) => {
    const t = TAREAS_PRUEBA.find((x) => x.id === id)!;
    const shell = escenarioTarea(t, async () => {});
    const eventos: EventoOrden[] = [];
    for (const c of comandos) {
      const salida = new SalidaCapturada();
      const res = await shell.ejecutar(c, { salida });
      eventos.push({ linea: c, salida: salida.texto, codigos: res.codigos, cwd: formatearRuta(shell.rutaActual()), prompt: shell.textoPrompt(), formatoPrompt: shell.formatoPrompt, reloj: marcaReloj(shell) });
    }
    expect((await validar(t.validador, { eventos, vfs: shell.vfs })).ok).toBe(true);
  });
});
