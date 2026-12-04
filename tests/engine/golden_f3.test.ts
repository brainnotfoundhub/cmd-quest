// Golden tests de la F3: los scripts del guion de captura (sección 8 de captura_cmdquest.bat),
// comparados con la salida real de Windows 11 es-ES (tests/golden/windows/v2).

import { describe, expect, it } from 'vitest';
import { golden } from './ayudante';
import { crearEscenario } from './escenario_capturas';

const g = (nombre: string) => golden(`v2/${nombre}.txt`);

/** Los .bat que escribe el guion en C:\CMDQUEST_PRUEBA\scripts. */
const SCRIPTS: Record<string, string> = {
  'if_vacia.bat': '@echo off\nset x=\nif %x%==1 echo uno\necho esta linea no deberia verse\n',
  'goto_no_existe.bat': '@echo off\ngoto noexiste\necho esta linea no deberia verse\n',
  'call_no_existe.bat': '@echo off\ncall :noexiste\necho sigue despues del call\n',
  'eco_activado.bat': 'echo hola\ndir /b noexiste.txt\ncomandoraro\necho sigue tras los errores\n',
  'set_p.bat': '@echo off\nset /p "nombre=Como te llamas? "\necho Hola %nombre%\n',
  'parametros.bat': '@echo off\necho 0=%0\necho 1=%1\necho 2=%2\necho 3=[%3]\n',
  'for_bat.bat': '@echo off\nfor %%i in (*.bat) do echo %%i\n',
};

function escenario() {
  const esc = crearEscenario();
  esc.vfs.aplicarSemilla({ C: { CMDQUEST_PRUEBA: { scripts: { ...SCRIPTS } } } });
  return esc;
}

describe('golden F3: scripts del guion de captura', () => {
  // [captura, línea]. Cada `cmd /d /c x` del guion es un CMD nuevo: el eco empieza activado.
  const casos: [string, string][] = [
    ['m09_pause', 'pause < nul'],
    ['m09_bat_eco_activado', 'eco_activado.bat'],
    ['m10_set_p', 'echo Ana| set_p.bat'],
    ['m10_parametros', 'parametros.bat uno "dos con espacios"'],
    ['m10_parametros_sin_extension', 'parametros uno'],
    ['m10_set_no_definida', 'set zzcmdquest '], // `set zzcmdquest > F`: el espacio va con el nombre
    ['m11_if_variable_vacia', 'if_vacia.bat'],
    ['m11_goto_no_existe', 'goto_no_existe.bat'],
    ['m12_call_no_existe', 'call_no_existe.bat'],
    ['m12_for_bat', 'for_bat.bat'],
    ['m12_for_consola', 'for %i in (*.bat) do @echo %i '],
    ['m12_for_consola_doble', 'for %%i in (*.bat) do @echo %%i '],
    ['m12_pathext', 'echo %PATHEXT% '],
  ];

  it.each(casos)('%s', async (captura, linea) => {
    const esc = escenario();
    await esc.ejecutar('cd scripts');
    const r = await esc.ejecutar(linea);
    expect(r.salida.texto).toBe(g(captura));
  });

  it('m12_exe_vs_bat: con prueba.exe y prueba.bat gana el .exe', async () => {
    const esc = escenario();
    // where.exe sin argumentos no escribe nada en la captura.
    esc.vfs.aplicarSemilla({
      C: { CMDQUEST_PRUEBA: { scripts: { 'prueba.exe': { contenido: 'MZ', exe: '' }, 'prueba.bat': '@echo HA GANADO EL .BAT\n' } } },
    });
    await esc.ejecutar('cd scripts');
    const r = await esc.ejecutar('prueba');
    expect(r.salida.texto).toBe(g('m12_exe_vs_bat'));
  });

  it('códigos para el Tutor', async () => {
    const esc = escenario();
    await esc.ejecutar('cd scripts');
    expect((await esc.ejecutar('if_vacia.bat')).codigos).toEqual(['SINTAXIS']);
    expect((await esc.ejecutar('goto_no_existe.bat')).codigos).toEqual(['ETIQUETA_NO_ENCONTRADA']);
    expect((await esc.ejecutar('eco_activado.bat')).codigos).toEqual(['ARCHIVO_NO_ENCONTRADO', 'NO_RECONOCIDO']);
    expect((await esc.ejecutar('set zzcmdquest')).codigos).toEqual(['VARIABLE_NO_DEFINIDA']);
  });
});

describe('golden F3: ayuda /? de las órdenes de Batch', () => {
  it.each(['set', 'if', 'goto', 'call', 'for', 'pause', 'rem'])('%s /?', async (n) => {
    const { AYUDA } = await import('../../src/engine/commands/ayuda');
    const esc = escenario();
    const r = await esc.ejecutar(`${n} /?`);
    expect(r.salida.stdout).toBe(AYUDA[n]);
    expect(AYUDA[n]).toBeTruthy();
  });
});
