// Retos de la Alerta roja: cada solución de referencia supera su reto, y sin hacer nada no se supera.

import { describe, expect, it } from 'vitest';
import { ALERTAS, type AlertaDef } from '../../src/content/alertas';
import { MISIONES } from '../../src/content/missions';
import { SalidaCapturada, formatearRuta, rutaAbsoluta } from '../../src/engine';
import { crearEscenario } from '../../src/game/escenario';
import { type EventoOrden, marcaReloj, validar } from '../../src/game/validadores';

async function jugar(a: AlertaDef, comandos: readonly string[], ficheros: Record<string, string> = {}) {
  const shell = crearEscenario(MISIONES.find((m) => m.id === a.mision)!, a, async () => {});
  const eventos: EventoOrden[] = [];
  for (const [ruta, texto] of Object.entries(ficheros)) shell.vfs.escribirFichero(rutaAbsoluta(ruta), texto);
  for (const linea of comandos) {
    if (/^notepad\b/.test(linea)) continue;
    const salida = new SalidaCapturada();
    const res = await shell.ejecutar(linea, { salida });
    eventos.push({ linea, salida: salida.texto, codigos: res.codigos, cwd: formatearRuta(shell.rutaActual()), prompt: shell.textoPrompt(), formatoPrompt: shell.formatoPrompt, reloj: marcaReloj(shell) });
  }
  return { ...(await validar(a.validador, { eventos, vfs: shell.vfs })), codigos: eventos.flatMap((e) => e.codigos) };
}

const alerta = (id: string) => ALERTAS.find((a) => a.id === id)!;

describe('retos de la Alerta roja', () => {
  it('hay uno por misión, con texto y duración', () => {
    expect(ALERTAS.map((a) => a.mision)).toEqual(MISIONES.map((m) => m.id));
    expect(new Set(ALERTAS.map((a) => a.id)).size).toBe(ALERTAS.length);
    for (const a of ALERTAS) {
      expect(a.enunciado.trim()).not.toBe('');
      expect(a.aviso.trim()).not.toBe('');
      expect(a.minutos).toBeGreaterThanOrEqual(3);
      expect(a.minutos).toBeLessThanOrEqual(5);
    }
  });

  it.each(ALERTAS.map((a) => [a.id, a] as const))('%s: la solución lo supera sin errores', async (_id, a) => {
    const r = await jugar(a, a.solucion.comandos ?? [], a.solucion.ficheros);
    expect(r.codigos).toEqual([]);
    expect(r.ok).toBe(true);
  });

  it.each(ALERTAS.map((a) => [a.id, a] as const))('%s: no se supera sin hacerlo', async (_id, a) => {
    expect((await jugar(a, ['dir'])).ok).toBe(false);
  });

  it('02: vale llegar cambiando de unidad y listar la carpeta en la que se está', async () => {
    expect((await jugar(alerta('alerta-02'), ['D:', 'cd Datos', 'cd Fotos', 'dir'])).ok).toBe(true);
  });

  it('07: con /s se pierden las carpetas vacías', async () => {
    expect((await jugar(alerta('alerta-07'), ['xcopy C:\\Proyecto E:\\Rescate /s /i'])).ok).toBe(false);
  });

  it('08: vale con type y find', async () => {
    expect((await jugar(alerta('alerta-08'), ['type radio.txt | find "AGENTE" > agentes.txt'])).ok).toBe(true);
  });

  it('11: también vale con else o con goto', async () => {
    const con = (bat: string) => jugar(alerta('alerta-11'), ['puerta'], { 'C:\\Scripts\\puerta.bat': bat });
    expect((await con('@echo off\nif exist llave.txt goto si\necho Cerrada\ngoto fin\n:si\necho Abierta\n:fin')).ok).toBe(true);
    expect((await con('@echo off\necho Abierta')).ok).toBe(false);
  });
});
