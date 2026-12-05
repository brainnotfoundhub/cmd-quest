// Capturas de la misión 13 (Windows 11 es-ES, capturas_m13): mismo escenario que el guion de
// captura (C:\CMDQUEST_PRUEBA4) y misma orden. Las de datos del equipo (_REVISAR) no se guardan.

import { describe, expect, it } from 'vitest';
import { type Entrada, SalidaCapturada, Shell, Vfs } from '../../src/engine';
import { AYUDA } from '../../src/engine/commands/ayuda';
import { golden } from './ayudante';

const MOMENTO = new Date(2026, 11, 5, 17, 7, 18);

function crear() {
  const vfs = new Vfs(
    {
      C: {
        CMDQUEST_PRUEBA4: {
          'notas.txt': 'Primera linea de notas\nsegunda linea con PALABRA\nTercera linea: error 404\ncuarta linea sin nada\nPedro y Ana\n',
          'registro.log': '10:00 INFO arranque\n10:05 ERROR disco lleno\n10:07 info reintento\n10:09 ERROR red caida\n',
          'otro.txt': 'Ana sin notas\n',
          origen: { 'a.txt': 'a\n', 'b.txt': 'bb\n', 'c.log': 'ccc\n', sub: { 'd.txt': 'dddd\n' } },
        },
      },
    },
    { reloj: { ahora: () => new Date(MOMENTO) } },
  );
  return new Shell({ vfs, cwdInicial: 'C:\\CMDQUEST_PRUEBA4', esperar: async () => {}, equipo: 'Windows' });
}

/** Salida de las órdenes, una tras otra, como en el fichero de captura (`> f 2>&1`). */
async function correr(shell: Shell, ...lineas: string[]) {
  let texto = '';
  for (const l of lineas) {
    const salida = new SalidaCapturada();
    const sinTeclado: Entrada = { leerLinea: async () => null, leerTecla: async () => null };
    await shell.ejecutar(l, { salida, teclado: sinTeclado, salidaEsPantalla: false, modo: 'batch' });
    texto += salida.texto;
  }
  return texto;
}

/** La captura sin las líneas `ERRORLEVEL=n` que añadió el guion. */
function sinNivel(nombre: string): { texto: string; niveles: number[] } {
  const niveles: number[] = [];
  const lineas = golden(`m13/${nombre}.txt`)
    .split('\n')
    .filter((l) => {
      const m = /^ERRORLEVEL=(\d+)$/.exec(l);
      if (m) niveles.push(+m[1]);
      return !m;
    });
  return { texto: lineas.join('\n'), niveles };
}

async function comprobar(nombre: string, orden: string) {
  const shell = crear();
  const esperado = sinNivel(nombre);
  expect(await correr(shell, orden)).toBe(esperado.texto);
  if (esperado.niveles.length) expect(shell.nivelError).toBe(esperado.niveles[0]);
}

describe('golden m13: findstr', () => {
  it.each([
    ['fs_simple', 'findstr linea notas.txt'],
    ['fs_i', 'findstr /i palabra notas.txt'],
    ['fs_n', 'findstr /n linea notas.txt'],
    ['fs_v', 'findstr /v linea notas.txt'],
    ['fs_o_palabras', 'findstr "Pedro error" notas.txt'],
    ['fs_c', 'findstr /c:"linea de" notas.txt'],
    ['fs_varios', 'findstr Ana *.txt'],
    ['fs_varios_n', 'findstr /n /i error *.txt *.log'],
    ['fs_tuberia', 'type registro.log | findstr ERROR'],
    ['fs_sin_coincidencias', 'findstr zzz notas.txt'],
    ['fs_coincide_errorlevel', 'findstr Pedro notas.txt'],
    ['fs_fichero_no_existe', 'findstr hola noexiste.txt'],
    ['fs_sin_args', 'findstr'],
  ])('%s', comprobar);

  it('fs_b_e y fs_regex (dos órdenes)', async () => {
    const [b, e] = golden('m13/fs_b_e.txt').split('---\n');
    expect(await correr(crear(), 'findstr /b Tercera notas.txt')).toBe(b);
    expect(await correr(crear(), 'findstr /e nada notas.txt')).toBe(e);
    const [r1, r2] = golden('m13/fs_regex.txt').split('---\n');
    // En el .bat se escribió "^^[0-9]*:0[57]": entre comillas, ^^ llega como ^^ a findstr y vale como ^.
    expect(await correr(crear(), 'findstr "^[0-9]*:0[57]" registro.log')).toBe(r1);
    expect(await correr(crear(), 'findstr "r.d" registro.log')).toBe(r2);
  });
});

describe('golden m13: choice', () => {
  it.each([
    ['ch_defecto', 'choice /t 1 /d S'],
    ['ch_c_m', 'choice /c SN /t 1 /d N /m "Quieres seguir"'],
    ['ch_abc', 'choice /c ABC /t 1 /d B /m "Elige una opcion"'],
    ['ch_n', 'choice /c 123 /n /t 1 /d 3 /m "Opcion (1-3):"'],
    ['ch_mal', 'choice /c SN /t 1'],
  ])('%s', comprobar);
});

describe('golden m13: robocopy', () => {
  it('copia, otra vez, filtro, /e y origen que no existe', async () => {
    const shell = crear();
    for (const [nombre, orden] of [
      ['rc_copia', 'robocopy origen destino'],
      ['rc_otra_vez', 'robocopy origen destino'],
      ['rc_filtro', 'robocopy origen destino2 *.txt'],
      ['rc_e', 'robocopy origen destino3 /e'],
      ['rc_origen_no_existe', 'robocopy noexiste destino4'],
      ['rc_sin_args', 'robocopy'],
    ] as const) {
      const esperado = sinNivel(nombre);
      // Las velocidades dependen del equipo: se comparan sin ellas.
      const sinVelocidad = (t: string) => t.replace(/^Velocidad:.*\n/gm, '');
      expect(sinVelocidad(await correr(shell, orden)), nombre).toBe(sinVelocidad(esperado.texto));
      expect(shell.nivelError, nombre).toBe(esperado.niveles[0]);
    }
  });
});

describe('golden m13: red, procesos y sistema', () => {
  it.each([
    ['red_ping_127', 'ping -n 2 127.0.0.1'],
    ['red_ping_localhost', 'ping -n 1 localhost'],
    ['red_ping_sin_respuesta', 'ping -n 2 -w 1000 192.0.2.1'],
    ['red_ping_host_no_existe', 'ping -n 1 noexiste.cmdquest.invalid'],
    ['red_ping_sin_args', 'ping'],
    ['red_ipconfig_mal', 'ipconfig /xyz'],
    ['proc_tasklist_no_hay', 'tasklist /fi "imagename eq noexiste.exe"'],
    ['proc_taskkill_im_no_existe', 'taskkill /im noexiste.exe'],
    ['proc_taskkill_pid_no_existe', 'taskkill /pid 999999'],
    ['proc_taskkill_sin_args', 'taskkill'],
    ['sis_shutdown_a_sin_apagado', 'shutdown /a'],
    ['sis_shutdown_mal', 'shutdown /xyz'],
  ])('%s', comprobar);

  it('tasklist: cabecera, /nh y /fo csv', async () => {
    const fila = /^cmd\.exe {23}\d{4} Console {20}1 +[\d.]+ KB$/;
    const tabla = (await correr(crear(), 'tasklist /fi "imagename eq cmd.exe"')).split('\n');
    expect(tabla.slice(0, 3)).toEqual(golden('m13/proc_tasklist_cmd.txt').split('\n').slice(0, 3));
    expect(tabla[3]).toMatch(fila);
    const nh = (await correr(crear(), 'tasklist /fi "imagename eq cmd.exe" /nh')).split('\n');
    expect(nh[0]).toBe('');
    expect(nh[1]).toMatch(fila);
    const csv = (await correr(crear(), 'tasklist /fi "imagename eq cmd.exe" /fo csv')).split('\n');
    expect(csv[0]).toBe(golden('m13/proc_tasklist_fo_csv.txt').split('\n')[0]);
    expect(csv[1]).toMatch(/^"cmd\.exe","\d+","Console","1","[\d.]+ KB"$/);
  });

  it('taskkill por PID sin /f (señal de término) y otra vez (ya no existe)', async () => {
    const shell = crear();
    const [primero, segundo] = sinNivel('proc_taskkill_pid').texto.split('---\n');
    expect(await correr(shell, 'taskkill /pid 7340')).toBe(primero.replace('2056', '7340'));
    expect(shell.nivelError).toBe(0);
    expect(await correr(shell, 'taskkill /pid 7340 /f')).toBe(segundo.replace('2056', '7340'));
    expect(shell.nivelError).toBe(128);
  });

  it('ayuda /? de las órdenes nuevas', () => {
    for (const n of ['choice', 'findstr', 'hostname', 'ipconfig', 'ping', 'shutdown', 'taskkill', 'tasklist', 'whoami']) {
      expect(AYUDA[n], n).toBe(golden(`m13/ayuda_comandos/${n}.txt`));
    }
  });
});

describe('golden m13: errorlevel, && y ||', () => {
  it('ERRORLEVEL tras cada orden en un .bat (el_bat)', async () => {
    const shell = crear();
    await correr(shell, 'md origen2', 'cd origen2', 'cd ..');
    const pasos: [string, string][] = [
      ['dir noexiste.txt', 'dir_noexiste'],
      ['ver > nul', 'tras_ver'],
      ['echo x > nul', 'tras_echo'],
      ['cd noexiste', 'cd_noexiste'],
      ['cd .', 'cd_punto'],
      ['type noexiste.txt', 'type_noexiste'],
      ['type notas.txt > nul', 'type_ok'],
      ['del noexiste.txt', 'del_noexiste'],
      ['md origen', 'md_existe'],
      ['copy noexiste.txt x.txt', 'copy_noexiste'],
      ['find "zzz" notas.txt', 'find_no'],
      ['find "Pedro" notas.txt > nul', 'find_si'],
      ['set noexistevariable', 'set_noexiste'],
      ['dir > nul', 'dir_ok'],
      ['comandoinexistente', 'comando_desconocido'],
    ];
    const esperado = Object.fromEntries(
      golden('m13/el_bat.txt')
        .split('\n')
        .map((l) => /^(\w+)=(\d+)$/.exec(l))
        .filter((m) => m !== null)
        .map((m) => [m[1], +m[2]]),
    );
    for (const [orden, clave] of pasos) {
      await correr(shell, orden);
      expect(shell.nivelError, clave).toBe(esperado[clave]);
    }
  });

  it('if errorlevel y equ (el_if)', async () => {
    const shell = crear();
    const salida = await correr(
      shell,
      'echo inicio',
      'find "zzz" notas.txt > nul',
      'if errorlevel 1 echo if_errorlevel_1=SI',
      'if errorlevel 2 echo if_errorlevel_2=SI',
      'if not errorlevel 1 echo if_not_errorlevel_1=SI',
      'if %errorlevel% equ 1 echo equ_1=SI',
      'echo fin',
    );
    expect(salida).toBe(golden('m13/el_if.txt'));
  });

  it('&& y || en un .bat (op_bat)', async () => {
    const shell = crear();
    const salida = await correr(
      shell,
      'dir noexiste.txt >nul && echo A_SI || echo A_NO',
      'type notas.txt >nul && echo B_SI || echo B_NO',
      'cd noexiste || echo C_fallo',
      'del noexiste.txt && echo D_del_dice_bien || echo D_del_dice_mal',
      'md origen && echo E_SI || echo E_NO',
      'find "zzz" notas.txt >nul && echo F_SI || echo F_NO',
      'echo uno & echo dos',
      'findstr Pedro notas.txt >nul && echo G_SI',
      'comandoinexistente || echo H_NO',
    );
    expect(salida).toBe(golden('m13/op_bat.txt'));
  });
});
