// Golden tests: la salida del motor comparada con capturas reales de Windows 11 es-ES
// (tests/golden/windows, del 04/12/2026). Solo las que cubre la F1; el resto llegan en la F2 y la F3.

import { describe, expect, it } from 'vitest';
import { AYUDA } from '../../src/engine/commands/ayuda';
import { rutaAbsoluta } from '../../src/engine';
import { bytesHex, crearShell, ejecutar, golden, hexDeVolcado } from './ayudante';

describe('golden: Windows 11 es-ES', () => {
  it('m01_comando_desconocido', async () => {
    const { shell } = crearShell();
    const r = await ejecutar(shell, 'comandoinexistente');
    expect(r.salida.stderr).toBe(golden('v2/m01_comando_desconocido.txt'));
  });

  it('m02_cd_sin_args', async () => {
    const { shell } = crearShell();
    expect((await ejecutar(shell, 'cd')).salida.stdout).toBe(golden('v2/m02_cd_sin_args.txt'));
  });

  it('m02_cd_no_existe', async () => {
    const { shell } = crearShell();
    expect((await ejecutar(shell, 'cd noexiste')).salida.stderr).toBe(golden('v2/m02_cd_no_existe.txt'));
  });

  it('m02_cd_espacios_sin_comillas', async () => {
    const { shell } = crearShell();
    await ejecutar(shell, 'cd carpeta con espacios');
    expect((await ejecutar(shell, 'cd')).salida.stdout).toBe(golden('v2/m02_cd_espacios_sin_comillas.txt'));
  });

  it('m01_echo_consola y m01_echo_bat', async () => {
    const { shell } = crearShell();
    expect((await ejecutar(shell, 'echo')).salida.stdout).toBe(golden('v2/m01_echo_consola.txt'));
    await ejecutar(shell, 'echo off');
    expect((await ejecutar(shell, 'echo')).salida.stdout).toBe(golden('v2/m01_echo_bat.txt'));
  });

  it('m01_var_date_time', async () => {
    const { shell } = crearShell();
    const fecha = (await ejecutar(shell, 'echo %date%')).salida.stdout;
    const hora = (await ejecutar(shell, 'echo %time%')).salida.stdout;
    expect(fecha + hora).toBe(golden('v2/m01_var_date_time.txt'));
  });

  it('m12_pathext', async () => {
    const { shell, vfs } = crearShell();
    await ejecutar(shell, 'echo %pathext% > p.txt');
    const f = vfs.leerFichero(rutaAbsoluta('C:\\CMDQUEST_PRUEBA\\p.txt'));
    expect(f.ok && f.valor).toBe(golden('v2/m12_pathext.txt'));
  });

  it('bytes de echo: con espacio final, sin él y echo.', async () => {
    const { shell, vfs } = crearShell();
    const leer = (n: string) => {
      const f = vfs.leerFichero(rutaAbsoluta(`C:\\CMDQUEST_PRUEBA\\${n}`));
      return f.ok ? f.valor : '';
    };
    await ejecutar(shell, 'echo hola > eco.txt', 'echo hola> eco2.txt', 'echo.> punto.txt');
    expect(leer('eco.txt')).toBe(golden('v2/bytes/eco.txt'));
    expect(leer('eco2.txt')).toBe(golden('v2/bytes/eco2.txt'));
    expect(bytesHex(leer('eco.txt'))).toBe(hexDeVolcado(golden('v2/m08_echo_espacio_final.txt')));
    expect(bytesHex(leer('eco2.txt'))).toBe(hexDeVolcado(golden('v2/m08_echo_sin_espacio.txt')));
    expect(bytesHex(leer('punto.txt'))).toBe(hexDeVolcado(golden('v2/m08_echo_punto.txt')));
  });

  it('ayuda de cd, chdir, echo y cls', () => {
    expect(AYUDA.cd).toBe(golden('v2/ayuda_comandos/cd.txt'));
    expect(AYUDA.cd).toBe(golden('v2/ayuda_comandos/chdir.txt'));
    expect(AYUDA.echo).toBe(golden('v2/ayuda_comandos/echo.txt'));
    expect(AYUDA.cls).toBe(golden('v2/ayuda_comandos/cls.txt'));
  });
});
