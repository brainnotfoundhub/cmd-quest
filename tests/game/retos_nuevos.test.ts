// Atajos y descuidos en los retos de encargo, avería y repaso (misiones 1 a 8): el reto no se da
// por superado, y las otras formas correctas de hacerlo sí valen.

import { describe, expect, it } from 'vitest';
import { MISIONES } from '../../src/content/missions';
import { SalidaCapturada, formatearRuta } from '../../src/engine';
import { crearEscenario } from '../../src/game/escenario';
import { ORDENES_SIN_AVANCE, ORDENES_SIN_AVANCE_EXPLORAR, SeguimientoReto } from '../../src/game/reglas';
import { type EventoOrden, marcaReloj, validar } from '../../src/game/validadores';

const NUEVOS = ['m01-r6', 'm01-r8', 'm01-r9', 'm01-r5', 'm02-r6', 'm02-r7', 'm02-r8', 'm03-r6', 'm03-r7', 'm03-r8', 'm04-r7', 'm04-r8', 'm04-r9',
  'm05-r6', 'm05-r7', 'm05-r8', 'm05-r9', 'm06-r6', 'm06-r7', 'm06-r8', 'm07-r6', 'm07-r7', 'm07-r8', 'm08-r7'];

async function jugar(id: string, comandos: string[], respuestas: string[] = []): Promise<boolean> {
  const m = MISIONES.find((x) => x.retos.some((r) => r.id === id))!;
  const reto = m.retos.find((r) => r.id === id)!;
  const shell = crearEscenario(m, reto, async () => {});
  const cola = [...respuestas];
  const teclado = { leerLinea: async () => cola.shift() ?? null, leerTecla: async () => cola.shift() ?? null };
  const eventos: EventoOrden[] = [];
  for (const linea of comandos) {
    const salida = new SalidaCapturada();
    const { codigos } = await shell.ejecutar(linea, { salida, teclado });
    eventos.push({
      linea,
      salida: salida.texto,
      codigos,
      cwd: formatearRuta(shell.rutaActual()),
      prompt: shell.textoPrompt(),
      formatoPrompt: shell.formatoPrompt, reloj: marcaReloj(shell),
    });
  }
  return (await validar(reto.validador, { eventos, vfs: shell.vfs })).ok;
}

describe('retos de encargo, avería y repaso', () => {
  it('van antes del jefe, que sigue siendo el último', () => {
    for (const m of MISIONES) {
      expect(m.retos.findIndex((r) => r.jefe), m.id).toBe(m.retos.length - 1);
    }
    const ids = MISIONES.flatMap((m) => m.retos.map((r) => r.id));
    for (const id of NUEVOS) expect(ids).toContain(id);
  });

  it.each(NUEVOS)('%s no está superado al empezar, ni tras una orden cualquiera', async (id) => {
    expect(await jugar(id, ['ver'])).toBe(false);
  });

  it.each([
    ['m01-r9', ['date /t', 'time /t', 'date 24-04-2027', 'time 18:45'], 'sin comprobar el cambio'],
    ['m01-r9', ['date 24-04-2027', 'time 6:45', 'date /t', 'time /t'], 'las seis de la mañana'],
    ['m01-r5', ['prompt', 'date 05-04-2027', 'time 21:15', 'cls', 'date /t', 'time /t', 'ver', 'prompt Zion = C:\\Users\\Alumno$G'], 'carpeta escrita a mano'],
    ['m01-r5', ['prompt', 'date 04-05-2027', 'time 21:15', 'cls', 'date /t', 'time /t', 'ver', 'prompt Zion $Q $P$G'], 'día y mes al revés'],
    ['m01-r5', ['prompt', 'date 05-04-2027', 'time 9:15', 'cls', 'date /t', 'time /t', 'ver', 'prompt Zion $Q $P$G'], 'nueve de la mañana'],
    ['m01-r5', ['cls', 'prompt', 'date 05-04-2027', 'time 21:15', 'date /t', 'time /t', 'ver', 'prompt Zion $Q $P$G'], 'limpia antes de tiempo'],
    ['m01-r8', ['prompt Neo $Q $P$G'], 'sin mirar la ayuda'],
    ['m02-r7', ['dir D:\\Datos\\Mensajes\\Febrero\\Urgente'], 'visto, pero desde fuera'],
    ['m02-r8', ['prompt', 'cd ..', 'cd ..\\Almacen', 'dir', 'time /t'], 'en dos órdenes'],
    ['m02-r8', ['prompt', 'cd \\Matrix\\Nivel1\\Almacen', 'dir', 'time /t'], 'con ruta absoluta'],
    ['m03-r8', ['md E:\\Copias\\2026\\Enero', 'md E:\\Copias\\2026\\Febrero', 'E:'], 'termina en el pendrive'],
    ['m03-r7', ['rd /s /q Sala1', 'rd /s /q Sala2', 'rd /s /q Sala3'], 'borra la llave'],
    ['m05-r6', ['ren informe1.doc informe1.txt', 'ren informe2.doc informe2.txt', 'ren informe10.doc informe10.txt', 'move informe*.txt Docs'], 'de uno en uno'],
    ['m05-r6', ['ren *.doc *.txt', 'move *.txt Docs'], 'mueve todos los .txt'],
    ['m05-r7', ['ren cam*.txt *.jpg', 'move *.jpg Fotos'], 'mueve también las otras fotos'],
    ['m05-r8', ['del copia*.bak', 'copy *.bak Archivo'], 'borra copia_final'],
    ['m06-r6', ['attrib +r informe.txt', 'attrib +h secreto.txt', 'dir /a'], 'enseña todos'],
    ['m06-r8', ['md Seguro', 'attrib +r *.txt', 'copy *.txt Seguro', 'attrib +r Seguro\\*.txt'], 'protege los originales'],
    ['m07-r7', ['xcopy C:\\Proyecto E:\\Backup /e /i /y'], 'pierde la nota'],
    ['m08-r7', ['echo TRIPULACION > tripulacion.txt', 'type nombres.txt >> tripulacion.txt', 'date /t >> tripulacion.txt'], 'sin ordenar'],
  ] as [string, string[], string][])('%s: %j no vale (%s)', async (id, comandos) => {
    expect(await jugar(id, comandos)).toBe(false);
  });

  it.each([
    ['m01-r9', ['time 18:45', 'time /t', 'date 24/4/27', 'date /t']],
    ['m01-r5', ['prompt $P$G', 'time 21:15:00', 'date 5-4-27', 'cls', 'date /t', 'time /t', 'ver', 'prompt Zion$S$Q$S$p$g']],
    ['m01-r5', ['prompt', 'date', 'time', 'cls', 'date /t', 'time /t', 'ver', 'prompt Zion = $P$G'], ['5-4-2027', '21:15']],
    ['m01-r8', ['help prompt', 'prompt Neo$S$Q$S$P$G']],
    ['m02-r6', ['D:', 'cd Datos', 'dir', 'E:', 'cd Trabajos', 'dir', 'C:']],
    ['m02-r7', ['cd /d D:\\Datos\\Mensajes\\Febrero\\Urgente', 'dir']],
    ['m03-r6', ['md Nave', 'cd Nave', 'md Comedor', 'md Motores', 'cd Motores', 'md Repuestos', 'tree C:\\Taller']],
    ['m03-r8', ['E:', 'md Copias', 'cd Copias', 'md 2026', 'cd 2026', 'md Enero Febrero', 'C:']],
    ['m04-r7', ['copy nota.txt Backup', 'copy plano.txt Backup', 'ren Backup\\plano.txt plano_copia.txt', 'del viejo.txt']],
    ['m05-r6', ['move *.doc Docs', 'ren Docs\\*.doc *.txt']],
    ['m06-r7', ['cd Fotos', 'attrib', 'attrib -s -h tesis.txt', 'move tesis.txt ..']],
    ['m07-r7', ['md E:\\Backup\\docs', 'copy C:\\Proyecto\\docs\\manual.txt E:\\Backup\\docs', 'md E:\\Backup\\img\\iconos']],
    ['m08-r7', ['echo TRIPULACION>tripulacion.txt', 'sort nombres.txt>>tripulacion.txt', 'date /t>>tripulacion.txt']],
  ] as [string, string[], string[]?][])('%s: también vale %j', async (id, comandos, respuestas) => {
    expect(await jugar(id, comandos, respuestas)).toBe(true);
  });

  it('en los retos de investigar, mirar no cuenta enseguida como fallo', () => {
    const normal = new SeguimientoReto();
    const explorar = new SeguimientoReto(true);
    for (let i = 0; i < ORDENES_SIN_AVANCE; i++) {
      normal.registrar(false, 0);
      explorar.registrar(false, 0);
    }
    expect([normal.fallos, explorar.fallos]).toEqual([1, 0]);
    for (let i = ORDENES_SIN_AVANCE; i < ORDENES_SIN_AVANCE_EXPLORAR; i++) explorar.registrar(false, 0);
    expect(explorar.fallos).toBe(1);
  });
});
