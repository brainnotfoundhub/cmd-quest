// Golden tests de la F2: repite en orden lo que hizo captura_cmdquest.bat y compara cada
// salida con la captura real de Windows 11 es-ES (tests/golden/windows/v2).

import { beforeAll, describe, expect, it } from 'vitest';
import { AYUDA, HELP_WINDOWS } from '../../src/engine/commands/ayuda';
import { golden } from './ayudante';
import { crearEscenario, sinBytesLibres } from './escenario_capturas';

const g = (nombre: string) => golden(`v2/${nombre}.txt`);

describe('golden F2: el guion de captura completo, en orden', () => {
  const esc = crearEscenario();
  const salidas = new Map<string, string>();
  const tambien = new Map<string, { stdout: string; stderr: string }>();

  // Cada paso: [captura, línea, opciones]. Los que no tienen captura preparan el estado.
  const pasos: [string | null, string, { respuestas?: string[]; batch?: boolean }?][] = [
    ['01_entorno_ver', 'ver'],
    ['m01_help_dir', 'help dir'],
    ['m01_date_t', 'date /t'],
    ['m01_time_t', 'time /t'],
    ['m01_date_cambiar', 'date', { respuestas: ['04/12/2026'] }],
    ['m01_date_invalida', 'date', { respuestas: ['99-99-99'] }],
    ['m02_dir', 'dir'],
    ['m02_dir_b', 'dir /b'],
    ['m02_dir_s', 'dir Documentos /s'],
    ['m02_dir_s_b', 'dir Documentos /s /b'],
    ['m02_dir_vacia', 'dir vacia'],
    ['m02_dir_no_existe_fichero', 'dir noexiste.txt'],
    ['m02_dir_no_existe_comodin', 'dir *.xyz'],
    ['m02_dir_no_existe_ruta', 'dir C:\\noexiste_cmdquest'],
    ['m03_md_existente', 'md Documentos'],
    ['m03_md_nombre_invalido', 'md "mal?nombre"'],
    ['m03_md_intermedias', 'md nueva\\sub\\interior'],
    ['m03_rd_no_vacio', 'rd rd_prueba\\llena'],
    ['m03_rd_no_existe', 'rd noexiste'],
    ['m03_rd_s_pregunta_N', 'rd /s rd_prueba\\llena', { respuestas: ['N'] }],
    ['m03_rd_s_pregunta_S', 'rd /s rd_prueba\\llena', { respuestas: ['S'] }],
    ['m03_rd_vacia', 'rd rd_prueba\\vacia2'],
    ['m03_tree', 'tree'],
    ['m03_tree_f', 'tree Documentos /f'],
    ['m03_tree_no_existe', 'tree noexiste'],
    ['m04_type', 'type notas.txt'],
    ['m04_type_comodin_todo', 'type type_prueba\\*.txt'],
    ['m04_type_no_existe', 'type noexiste.txt'],
    ['m04_type_carpeta', 'type Documentos'],
    [null, 'cd copy_prueba'],
    ['m04_copy_simple', 'copy origen.txt nuevo.txt'],
    ['m04_copy_sobrescribir_N', 'copy origen.txt destino.txt', { batch: true }],
    ['m04_copy_sobrescribir_S', 'copy origen.txt destino.txt', { batch: true }],
    ['m04_copy_sobrescribir_Y', 'copy origen.txt nuevo.txt', { batch: true }],
    ['m04_copy_comodin', 'copy *.txt destino', { batch: true }],
    ['m04_copy_comodin_todos_T', 'copy *.txt destino', { batch: true }],
    ['m04_copy_comodin_todos_A', 'copy *.txt destino', { batch: true }],
    ['m04_copy_en_bat_sin_y', 'copy origen.txt destino.txt', { batch: true }],
    ['m04_copy_en_bat_menos_y', 'copy /-y origen.txt destino.txt', { batch: true, respuestas: ['N'] }],
    ['m04_copy_y', 'copy /y origen.txt destino.txt', { batch: true }],
    ['m04_copy_no_existe', 'copy noexiste.txt x.txt'],
    ['m04_copy_sobre_si_mismo', 'copy origen.txt origen.txt'],
    [null, 'cd ..'],
    [null, 'cd ren_prueba'],
    ['m04_ren_destino_existe', 'ren uno.txt dos.txt'],
    ['m04_ren_no_existe', 'ren noexiste.txt otro.txt'],
    ['m04_ren_con_ruta', 'ren uno.txt carpeta\\nuevo.txt'],
    ['m04_ren_comodin', 'ren *.txt *.bak'],
    ['+m04_ren_comodin', 'dir /b'],
    ['m04_ren_carpeta', 'ren carpeta carpeta2'],
    ['+m04_ren_carpeta', 'dir /b'],
    [null, 'cd ..'],
    [null, 'cd move_prueba'],
    ['m04_move_simple', 'move m2.txt destino', { batch: true }],
    ['m04_move_sobrescribir_N', 'move m1.txt destino', { batch: true }],
    ['m04_move_carpeta', 'move subcarpeta destino', { batch: true }],
    ['m04_move_no_existe', 'move noexiste.txt destino', { batch: true }],
    [null, 'cd ..'],
    ['m04_del_comodin_N', 'del del_prueba\\*', { respuestas: ['N'] }],
    ['m04_del_carpeta_N', 'del del_prueba', { respuestas: ['N'] }],
    ['m04_del_solo_lectura', 'del solo_lectura.txt'],
    ['m04_del_no_existe', 'del noexiste.txt'],
    ['m04_del_q', 'del /q del_prueba\\*'],
    ['+m04_del_q', 'dir /b del_prueba'],
    ['m06_attrib', 'attrib'],
    ['m06_attrib_fichero', 'attrib solo_lectura.txt'],
    ['m06_attrib_s', 'attrib Documentos\\* /s'],
    ['m06_attrib_no_existe', 'attrib noexiste.txt'],
    ['m06_attrib_oculto_sistema', 'attrib -h sistema.txt'],
    ['m06_attrib_menos_r_con_h', 'attrib -r oculto_rl.txt'],
    ['m06_del_oculto', 'del oculto.txt'],
    ['m06_del_comodin_con_oculto', 'del /q oculto_prueba\\*.txt'],
    ['+m06_del_comodin_con_oculto', 'dir /a /b oculto_prueba'],
    ['m06_dir_a', 'dir /a'],
    ['m06_dir_a_h', 'dir /a:h'],
    ['m06_dir_a_menos_h', 'dir /a:-h'],
    ['m06_dir_a_d', 'dir /a:d'],
    ['m06_dir_a_r', 'dir /a:r'],
    ['m06_dir_a_s', 'dir /a:s'],
    ['m07_xcopy_s_i', 'xcopy Documentos copia_s /s /i'],
    ['m07_xcopy_e_i', 'xcopy Documentos copia_e /e /i'],
    ['+m07_xcopy_e_i', 'tree copia_e /f'],
    ['m07_xcopy_pregunta_D', 'xcopy Documentos copia_d /s', { respuestas: ['D'] }],
    ['m07_xcopy_pregunta_F', 'xcopy notas.txt notas_copia.txt', { respuestas: ['F'] }],
    ['m07_xcopy_pregunta_A', 'xcopy notas.txt notas_copia2.txt', { respuestas: ['A'] }],
    ['m07_xcopy_ciclica', 'xcopy Documentos Documentos\\dentro /s /i'],
    ['m07_xcopy_no_existe', 'xcopy noexiste.txt copia_s\\'],
    [null, 'xcopy notas.txt copia_s\\ > nul'],
    ['m07_xcopy_sobrescribir_N', 'xcopy notas.txt copia_s\\', { respuestas: ['N'] }],
    ['m07_xcopy_y', 'xcopy notas.txt copia_s\\ /y'],
    [null, 'echo hola > eco.txt'],
    [null, 'echo hola>eco2.txt'],
    [null, 'echo.>eco3.txt'],
    ['m08_sort', 'sort lista.txt'],
    ['m08_sort_r', 'sort /r lista.txt'],
    ['m08_sort_entrada', 'sort < lista.txt'],
    ['m08_find', 'find "Ana" lista.txt'],
    ['m08_find_i', 'find /i "ana" lista.txt'],
    ['m08_find_c', 'find /c "a" lista.txt'],
    ['m08_find_n', 'find /n "a" lista.txt'],
    ['m08_find_sin_coincidencias', 'find "xyz" lista.txt'],
    ['m08_find_varios_ficheros', 'find "linea" notas.txt lista.txt'],
    ['m08_find_no_existe', 'find "Ana" noexiste.txt'],
    ['m08_find_sin_comillas', 'find Ana lista.txt'],
    ['m08_find_tuberia', 'dir | find "archivo"'],
    ['m08_more_fichero', 'more lista.txt'],
    ['m08_more_tuberia', 'type lista.txt | more'],
  ];

  beforeAll(async () => {
    for (const [captura, linea, op] of pasos) {
      const r = await esc.ejecutar(linea, op);
      if (!captura) continue;
      const clave = captura.replace(/^\+/, '');
      salidas.set(clave, (captura.startsWith('+') ? (salidas.get(clave) ?? '') : '') + r.salida.texto);
      if (!captura.startsWith('+')) tambien.set(clave, { stdout: r.salida.stdout, stderr: r.salida.stderr });
    }
  });

  const comparables = pasos
    .map(([c]) => c)
    .filter((c): c is string => c !== null && !c.startsWith('+') && c !== 'm07_xcopy_pregunta_A');

  it.each(comparables)('%s', (captura) => {
    expect(sinBytesLibres(salidas.get(captura)!)).toBe(sinBytesLibres(g(captura)));
  });

  it('m07_xcopy_pregunta_A: con otra letra vuelve a preguntar', () => {
    // La captura sigue preguntando varias veces al acabarse la entrada; aquí se abandona.
    const esperado = g('m07_xcopy_pregunta_A').split('(F = archivo, D = directorio)? ').slice(0, 2).join('(F = archivo, D = directorio)? ');
    expect(salidas.get('m07_xcopy_pregunta_A')).toBe(esperado + '(F = archivo, D = directorio)? ');
  });

  it('type con comodín: nombres a la salida de error y contenido a la normal', () => {
    const t = tambien.get('m04_type_comodin_todo')!;
    expect(t.stdout).toBe(g('m04_type_comodin_solo_stdout'));
    expect(t.stderr).toBe(g('m04_type_comodin_solo_stderr'));
  });
});

describe('golden F2: otras capturas', () => {
  it('m01_time_cambiar', async () => {
    const esc = crearEscenario();
    esc.reloj.t = new Date(2026, 11, 4, 21, 49, 18, 810);
    const r = await esc.ejecutar('time', { respuestas: ['21:49:18,79'] });
    expect(r.salida.texto).toBe(g('m01_time_cambiar'));
    expect(r.codigos).toEqual(['PRIVILEGIO']);
  });

  it('help: solo órdenes del simulador, con su texto real', async () => {
    const esc = crearEscenario();
    const r = await esc.ejecutar('help');
    const lineas = r.salida.texto.split('\n');
    expect(lineas[0]).toBe(HELP_WINDOWS.split('\n')[0]);
    for (const n of ['ATTRIB', 'CD ', 'XCOPY', 'FIND ', 'SORT', 'TREE']) expect(r.salida.texto).toContain(`\n${n}`);
    for (const n of ['ASSOC', 'BCDEDIT', 'WMIC']) expect(r.salida.texto).not.toContain(n);
    for (const n of ['ROBOCOPY', 'SHUTDOWN', 'TASKLIST', 'FINDSTR']) expect(r.salida.texto).toContain(`\n${n}`);
    for (const l of lineas.slice(0, lineas.indexOf(''))) expect(HELP_WINDOWS).toContain(l);
  });

  it('cada orden del temario responde a /? con la ayuda capturada', async () => {
    const esc = crearEscenario();
    for (const n of ['dir', 'md', 'mkdir', 'rd', 'tree', 'type', 'copy', 'ren', 'move', 'del', 'erase', 'attrib', 'xcopy', 'more', 'sort', 'find', 'date', 'time', 'ver', 'prompt', 'cls', 'echo', 'cd', 'help', 'exit']) {
      const r = await esc.ejecutar(`${n} /?`);
      expect(r.salida.stdout, n).toBe(AYUDA[n]);
    }
  });

  // Respuestas tecleadas a mano (captura extra v3, carpeta c_X con a.txt, b.txt y destino\ con los dos).
  const escenarioCopy = () => {
    const esc = crearEscenario();
    for (const x of ['A', 'N', 'S', 'T', 'Y']) {
      esc.vfs.aplicarSemilla({ C: { CMDQUEST_PRUEBA: { [`c_${x}`]: { 'a.txt': 'a nuevo\n', 'b.txt': 'b nuevo\n', destino: { 'a.txt': 'a viejo\n', 'b.txt': 'b viejo\n' } } } } });
    }
    return esc;
  };
  it.each([
    ['N', ['N ', 'N ']],
    ['S', ['S ', 'S ']],
    ['T', ['T ']],
    ['A', ['A ', 'A ']],
    ['Y', ['Y ', 'Y ']],
  ])('copy pregunta al sobrescribir en consola: respuesta %s', async (x, respuestas) => {
    const esc = escenarioCopy();
    const r = await esc.ejecutar(`copy c_${x}\\*.txt c_${x}\\destino`, { respuestas });
    expect(r.salida.texto).toBe(golden(`extra_v3/copy_respuesta_${x}.txt`));
  });

  it.each(['N', 'S', 'T'])('move pregunta con la ruta completa: respuesta %s', async (x) => {
    const esc = crearEscenario();
    esc.vfs.aplicarSemilla({ C: { CMDQUEST_PRUEBA3: { [`m_${x}`]: { 'a.txt': 'a nuevo\n', destino: { 'a.txt': 'a viejo\n' } } } } });
    await esc.ejecutar('cd \\CMDQUEST_PRUEBA3');
    const r = await esc.ejecutar(`move m_${x}\\a.txt m_${x}\\destino`, { respuestas: [x] });
    const t = await esc.ejecutar(`type m_${x}\\destino\\a.txt`);
    expect(r.salida.texto + t.salida.texto).toBe(golden(`extra_v3/move_respuesta_${x}.txt`));
  });

  it.each([
    ['tree_850', 'tree ARBOL /f'],
    ['tree_a', 'tree ARBOL /a'],
  ])('%s', async (captura, linea) => {
    const esc = crearEscenario();
    esc.vfs.aplicarSemilla({ C: { CMDQUEST_PRUEBA3: { arbol: { tres: {}, uno: { 'f.txt': 'f\n', dos: {} } } } } });
    await esc.ejecutar('cd \\CMDQUEST_PRUEBA3');
    const r = await esc.ejecutar(linea);
    expect(r.salida.texto).toBe(golden(`extra_v3/${captura}.txt`));
  });
});
