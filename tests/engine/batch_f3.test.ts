// Intérprete Batch, copy con y notepad (F3, GDD 8 y 9).

import { describe, expect, it } from 'vitest';
import {
  type Editor,
  type Entrada,
  Interrupcion,
  type OpcionesShell,
  SalidaCapturada,
  Shell,
  type SemillaVfs,
  Vfs,
  politicaDeMision,
  rutaAbsoluta,
} from '../../src/engine';
import { relojFijo } from './ayudante';

const ESC = '\x1a';

function montar(ficheros: SemillaVfs['C'] = {}, opciones: Partial<OpcionesShell> = {}) {
  const vfs = new Vfs({ C: { s: { ...ficheros }, otra: {} } }, { reloj: relojFijo() });
  const guardados: string[] = [];
  const shell = new Shell({
    vfs,
    cwdInicial: 'C:\\s',
    esperar: async () => {},
    alGuardarFichero: (r) => guardados.push('C:\\' + r.partes.join('\\')),
    ...opciones,
  });
  /** Ejecuta una línea. `entrada`: líneas del teclado (también para teclas), que se pintan como en el terminal. */
  const ejecutar = async (
    linea: string,
    op: { entrada?: string[]; editor?: Editor; interrupcion?: Interrupcion; alLeer?: () => void } = {},
  ) => {
    const salida = new SalidaCapturada();
    const cola = [...(op.entrada ?? [])];
    const teclado: Entrada = {
      leerLinea: async () => {
        op.alLeer?.();
        if (op.interrupcion?.pendiente) return null;
        const r = cola.shift();
        if (r !== undefined) salida.escribir(r + '\n', 'stdout');
        return r ?? null;
      },
      leerTecla: async () => {
        op.alLeer?.();
        if (op.interrupcion?.pendiente) return null;
        return cola.shift() ?? null;
      },
    };
    const r = await shell.ejecutar(linea, { salida, teclado, editor: op.editor, interrupcion: op.interrupcion });
    return { ...r, salida, texto: salida.texto };
  };
  const leer = (ruta: string) => {
    const n = vfs.buscar(rutaAbsoluta(ruta));
    return n?.tipo === 'fichero' ? n.contenido : undefined;
  };
  return { vfs, shell, ejecutar, leer, guardados };
}

describe('eco de las órdenes en un .bat', () => {
  it('internas con espacio final, redirecciones como 1>, rem sí y etiquetas no', async () => {
    const { ejecutar, leer } = montar({
      'a.bat': 'echo hola > f.txt\nrem un comentario > nada.txt\n:etiqueta\n:: otro comentario\n\n@echo sin eco\nxcopy /?x\n',
    });
    const r = await ejecutar('a');
    expect(r.texto.startsWith('\nC:\\s>echo hola  1>f.txt\n\nC:\\s>rem un comentario > nada.txt \nsin eco\n\nC:\\s>xcopy /?x\n')).toBe(true);
    expect(leer('C:\\s\\f.txt')).toBe('hola \n');
    expect(leer('C:\\s\\nada.txt')).toBeUndefined(); // rem no abre redirecciones
  });

  it('echo off dentro del script no cambia la consola al acabar', async () => {
    const { shell, ejecutar } = montar({ 'a.bat': '@echo off\necho dentro\n' });
    expect((await ejecutar('a.bat')).texto).toBe('dentro\n');
    expect(shell.eco).toBe(true);
  });

  it('echo off en la consola: los scripts empiezan sin eco', async () => {
    const { ejecutar } = montar({ 'a.bat': 'echo dentro\n' });
    await ejecutar('echo off');
    expect((await ejecutar('a')).texto).toBe('dentro\n');
  });

  it('cls dentro de un .bat limpia en el momento', async () => {
    const { ejecutar } = montar({ 'a.bat': '@echo off\necho antes\ncls\necho despues\n' });
    const r = await ejecutar('a');
    expect(r.salida.limpiezas).toBe(1);
    expect(r.texto).toBe('despues\n');
    expect(r.limpiar).toBe(false);
  });

  it('la salida de un .bat se puede redirigir, eco incluido', async () => {
    const { ejecutar, leer } = montar({ 'a.bat': 'echo uno\n@echo dos\n' });
    expect((await ejecutar('a > salida.txt')).texto).toBe('');
    expect(leer('C:\\s\\salida.txt')).toBe('\nC:\\s>echo uno \nuno\ndos\n');
  });
});

describe('parámetros, variables y set', () => {
  it('parámetros que faltan valen cadena vacía y %% es un %', async () => {
    const { ejecutar } = montar({ 'p.bat': '@echo off\necho [%1][%2][%9] 100%%\n' });
    expect((await ejecutar('p.bat a')).texto).toBe('[a][][] 100%\n');
  });

  it('set: define, muestra, borra; las comillas exteriores no cuentan', async () => {
    const { ejecutar, shell } = montar();
    await ejecutar('set nombre=Trinity');
    await ejecutar('set "frase=hola mundo"');
    expect((await ejecutar('set n')).texto).toBe('nombre=Trinity\n');
    expect((await ejecutar('echo %frase%')).texto).toBe('hola mundo\n');
    await ejecutar('set nombre=');
    expect(shell.variable('nombre')).toBeUndefined();
    const todo = (await ejecutar('set')).texto;
    expect(todo).toContain('COMPUTERNAME=AULA-PC\n');
    expect(todo).toContain('USERNAME=Alumno\n');
    expect(todo).toContain('frase=hola mundo\n');
  });

  it('set x =1 crea la variable "x " (con espacio)', async () => {
    const { ejecutar, shell } = montar();
    await ejecutar('set x =1');
    expect(shell.variable('x ')).toBe('1');
    expect(shell.variable('x')).toBeUndefined();
  });

  it('set /p: pregunta, guarda lo escrito y con Enter conserva el valor', async () => {
    const { ejecutar, shell } = montar();
    expect((await ejecutar('set /p nombre=Nombre: ', { entrada: ['Neo'] })).texto).toBe('Nombre: Neo\n');
    expect(shell.variable('nombre')).toBe('Neo');
    await ejecutar('set /p nombre=Nombre: ', { entrada: [''] });
    expect(shell.variable('nombre')).toBe('Neo');
  });

  it('set /a y %random% quedan fuera del aula', async () => {
    const { ejecutar } = montar();
    expect((await ejecutar('set /a x=1+1')).codigos).toEqual(['FUERA_DE_AULA']);
    expect((await ejecutar('echo %random%')).codigos).toEqual(['FUERA_DE_AULA']);
  });
});

describe('if', () => {
  const casos: [string, string][] = [
    ['if "a"=="a" echo si', 'si\n'],
    ['if "a"=="A" echo si', ''],
    ['if /i "a"=="A" echo si', 'si\n'],
    ['if not "a"=="b" echo si', 'si\n'],
    ['if a == a echo si', 'si\n'],
    ['if exist datos.txt echo si', 'si\n'],
    ['if exist *.txt echo si', 'si\n'],
    ['if exist C:\\otra echo si', 'si\n'],
    ['if not exist nada.txt echo no esta', 'no esta\n'],
    ['if exist nada.txt echo si', ''],
  ];
  it.each(casos)('%s', async (linea, esperado) => {
    const { ejecutar } = montar({ 'datos.txt': 'x' });
    expect((await ejecutar(linea)).texto).toBe(esperado);
  });

  it('if errorlevel y los comparadores EQU, NEQ, LSS, LEQ, GTR y GEQ', async () => {
    const { ejecutar } = montar();
    expect((await ejecutar('if errorlevel 0 echo x')).texto).toBe('x\n');
    expect((await ejecutar('if errorlevel 1 echo x')).texto).toBe('');
    expect((await ejecutar('if 1 EQU 1 echo x')).texto).toBe('x\n');
    expect((await ejecutar('if 10 GTR 9 echo x')).texto).toBe('x\n'); // números, no textos
    expect((await ejecutar('if abc LSS abd echo x')).texto).toBe('x\n');
    expect((await ejecutar('if 2 NEQ 2 echo x')).texto).toBe('');
    expect((await ejecutar('if 1 XYZ 1 echo x')).texto).toBe('No se esperaba XYZ en este momento.\n');
  });

  it('error de sintaxis: en la consola solo avisa; en un .bat lo termina', async () => {
    const { ejecutar } = montar({ 'v.bat': '@echo off\nif %x%==1 echo uno\necho no\n' });
    expect((await ejecutar('if ==1 echo uno')).texto).toBe('No se esperaba echo en este momento.\n');
    expect((await ejecutar('v')).texto).toBe('No se esperaba echo en este momento.\n');
  });
});

describe('goto y call', () => {
  it('goto salta a la etiqueta (sin distinguir mayúsculas)', async () => {
    const { ejecutar } = montar({ 'g.bat': '@echo off\ngoto FIN\necho no\n:fin\necho si\n' });
    expect((await ejecutar('g')).texto).toBe('si\n');
  });

  it('goto :eof avisa (GDD 9.8) y goto en la consola también', async () => {
    const { ejecutar } = montar({ 'g.bat': '@echo off\ngoto :eof\necho sigue\n' });
    const r = await ejecutar('g');
    expect(r.codigos).toEqual(['NO_SOPORTADO']);
    expect(r.salida.stdout).toBe('sigue\n');
    expect((await ejecutar('goto fin')).codigos).toEqual(['NO_SOPORTADO']);
  });

  it('call otro.bat con parámetros vuelve; sin call no vuelve', async () => {
    const { ejecutar } = montar({
      'otro.bat': '@echo off\necho otro %0 %1\n',
      'con_call.bat': '@echo off\ncall otro.bat "a b"\necho de vuelta\n',
      'sin_call.bat': '@echo off\notro x\necho de vuelta\n',
    });
    expect((await ejecutar('con_call')).texto).toBe('otro otro.bat "a b"\nde vuelta\n');
    expect((await ejecutar('sin_call')).texto).toBe('otro otro x\n');
  });

  it('call :etiqueta ejecuta hasta el final con sus parámetros y vuelve', async () => {
    const { ejecutar } = montar({
      's.bat': '@echo off\ncall :saluda Neo\necho fin\ngoto salir\n:saluda\necho hola %1 desde %0\n:salir\n',
    });
    expect((await ejecutar('s')).texto).toBe('hola Neo desde :saluda\nfin\n');
  });

  it('un bucle con goto que no termina se para', async () => {
    const { ejecutar } = montar({ 'b.bat': '@echo off\n:a\ngoto a\n' }, { maxPasosBatch: 1000 });
    const r = await ejecutar('b');
    expect(r.codigos).toEqual(['NO_SOPORTADO']);
    expect(r.salida.aula).toContain('demasiadas líneas');
  });
});

describe('for', () => {
  it('en consola muestra cada orden si no lleva @', async () => {
    const { ejecutar } = montar();
    expect((await ejecutar('for %i in (rojo verde) do echo %i')).texto).toBe(
      '\nC:\\s>echo rojo \nrojo\n\nC:\\s>echo verde \nverde\n',
    );
  });

  it('comodines con la carpeta tal como se escribió; la variable distingue mayúsculas', async () => {
    const { ejecutar } = montar({ docs: { 'b.txt': '', 'a.txt': '', 'c.log': '', 'o.txt': { contenido: '', attrs: 'h' } } });
    expect((await ejecutar('for %i in (docs\\*.txt) do @echo %i %I')).texto).toBe('docs\\a.txt %I\ndocs\\b.txt %I\n');
  });

  it('en un .bat, goto dentro del for sale del bucle', async () => {
    const { ejecutar } = montar({ 'f.bat': '@echo off\nfor %%i in (1 2 3) do if "%%i"=="2" goto fuera\necho no\n:fuera\necho fuera\n' });
    expect((await ejecutar('f')).texto).toBe('fuera\n');
  });

  it('un goto dentro del .bat llamado con call no corta el for', async () => {
    const { ejecutar } = montar({
      'f.bat': '@echo off\nfor %%i in (1 2 3) do call g.bat %%i\necho fin\n',
      'g.bat': '@echo off\nif "%1"=="1" goto uno\necho otro %1\ngoto salir\n:uno\necho uno\n:salir\n',
    });
    expect((await ejecutar('f')).texto).toBe('uno\notro 2\notro 3\nfin\n');
  });

  it('las redirecciones y tuberías tras do son de la orden del for, en cada vuelta', async () => {
    const { ejecutar } = montar({
      'f.bat': '@echo off\nfor %%i in (a b) do echo %%i > ultimo.txt\nfor %%i in (a b) do echo %%i >> todos.txt\nfor %%i in (a b) do find "a" nada%%i.txt > nul && echo si %%i || echo no %%i\nfor %%i in (a b) do echo %%i | find "b"\n',
      'nadaa.txt': 'a',
      'nadab.txt': 'b',
    });
    expect((await ejecutar('f')).texto).toBe('si a \nno b\nb \n');
    expect((await ejecutar('type ultimo.txt')).texto).toMatch(/^b\s*$/);
    expect((await ejecutar('type todos.txt')).texto).toMatch(/^a\s+b\s*$/);
  });

  it('un if que no se cumple no crea el fichero de su redirección', async () => {
    const { ejecutar } = montar({ 'f.bat': '@echo off\nif "a"=="b" echo x > nuevo.txt\nif exist nuevo.txt echo mal\necho fin ^> aqui\nif "a"=="a" echo b ^> c\n' });
    expect((await ejecutar('f')).texto).toBe('fin > aqui\nb > c\n');
  });

  it('for /f y compañía quedan fuera; %%i en la consola da error', async () => {
    const { ejecutar } = montar();
    expect((await ejecutar('for /f %i in (a) do echo %i')).codigos).toEqual(['FUERA_DE_AULA']);
    expect((await ejecutar('for %%i in (a) do echo %%i')).texto).toBe('No se esperaba %%i en este momento.\n');
  });
});

describe('pause, exit y Ctrl+C', () => {
  it('pause espera una tecla', async () => {
    const { ejecutar } = montar({ 'p.bat': '@echo off\npause\necho sigue\n' });
    expect((await ejecutar('p', { entrada: ['x'] })).texto).toBe('Presione una tecla para continuar . . . \nsigue\n');
  });

  it('exit /b termina el script; exit cierra el terminal', async () => {
    const { ejecutar } = montar({
      'b.bat': '@echo off\necho uno\nexit /b\necho dos\n',
      'llama.bat': '@echo off\ncall b\necho tres\n',
      'e.bat': '@echo off\nexit\necho no\n',
    });
    const r = await ejecutar('llama');
    expect(r.texto).toBe('uno\ntres\n');
    expect(r.salir).toBe(false);
    const e = await ejecutar('e');
    expect(e.texto).toBe('');
    expect(e.salir).toBe(true);
  });

  it('Ctrl+C en pause: pregunta si terminar; S para, N sigue', async () => {
    const script = { 'c.bat': '@echo off\npause\necho sigue\n' };
    for (const [resp, esperado] of [
      ['s', 'Presione una tecla para continuar . . . \n¿Desea terminar el trabajo por lotes (S/N)? s\n'],
      ['N', 'Presione una tecla para continuar . . . \n¿Desea terminar el trabajo por lotes (S/N)? N\nsigue\n'],
    ]) {
      const { ejecutar } = montar(script);
      const interrupcion = new Interrupcion();
      let primera = true;
      const r = await ejecutar('c', {
        interrupcion,
        entrada: [resp],
        alLeer: () => {
          if (primera) interrupcion.pedir(); // el alumno pulsa Ctrl+C en la pausa
          primera = false;
        },
      });
      expect(r.texto).toBe(esperado);
    }
  });

  it('un .bat no se puede ejecutar antes de la misión 9', async () => {
    const { ejecutar } = montar({ 'a.bat': 'echo hola\n' }, { politica: politicaDeMision(8) });
    const r = await ejecutar('a');
    expect(r.codigos).toEqual(['NO_APRENDIDO']);
    expect(r.salida.aula).toContain("'a.bat'");
  });
});

describe('copy con (GDD 8.2)', () => {
  it('crea el fichero hasta ^Z y avisa para validar', async () => {
    const { ejecutar, leer, guardados } = montar();
    const r = await ejecutar('copy con hola.bat', { entrada: ['@echo off', 'echo Hola Matrix', ESC] });
    expect(r.texto).toBe(`@echo off\necho Hola Matrix\n${ESC}\n        1 archivo(s) copiado(s).\n`);
    expect(leer('C:\\s\\hola.bat')).toBe('@echo off\necho Hola Matrix\n');
    expect(guardados).toEqual(['C:\\s\\hola.bat']);
  });

  it('^Z en mitad de una línea: se guarda hasta ahí, sin salto final', async () => {
    const { ejecutar, leer } = montar();
    await ejecutar('copy con a.txt', { entrada: ['uno', `hola${ESC}adios`] });
    expect(leer('C:\\s\\a.txt')).toBe('uno\nhola');
  });

  it('fichero existente: pregunta tras la primera línea; vacío repite, N termina en el acto', async () => {
    const { ejecutar, leer } = montar({ 'b.txt': 'viejo\n' });
    const r = await ejecutar('copy con b.txt', { entrada: ['nueva', '', 'No', 'nunca se lee'] });
    expect(r.texto).toBe('nueva\n¿Sobrescribir b.txt? (Sí/No/Todo): \n¿Sobrescribir b.txt? (Sí/No/Todo): No\n        0 archivo(s) copiado(s).\n');
    expect(leer('C:\\s\\b.txt')).toBe('viejo\n');
  });

  it('fichero existente con S: se guarda también la primera línea', async () => {
    const { ejecutar, leer } = montar({ 'b.txt': 'viejo\n' });
    await ejecutar('copy con b.txt', { entrada: ['uno', 'Sí', 'dos', ESC] });
    expect(leer('C:\\s\\b.txt')).toBe('uno\ndos\n');
  });

  it('Ctrl+C cancela sin crear el fichero', async () => {
    const { ejecutar, leer } = montar();
    const interrupcion = new Interrupcion();
    let n = 0;
    const r = await ejecutar('copy con c.txt', {
      interrupcion,
      entrada: ['uno', 'dos'],
      alLeer: () => {
        if (++n === 2) interrupcion.pedir();
      },
    });
    expect(r.texto).toBe('uno\n^C\n');
    expect(leer('C:\\s\\c.txt')).toBeUndefined();
  });

  it('carpeta que no existe, dentro de un .bat y antes de la misión 9', async () => {
    const { ejecutar } = montar({ 'cc.bat': '@copy con x.txt\n' });
    const r = await ejecutar('copy con nada\\x.txt');
    expect(r.salida.stderr).toBe('El sistema no puede encontrar la ruta especificada.\n');
    expect(r.salida.stdout).toBe('        0 archivo(s) copiado(s).\n');
    expect((await ejecutar('cc')).codigos).toEqual(['NO_SOPORTADO']);
    const antes = montar({}, { politica: politicaDeMision(8) });
    expect((await antes.ejecutar('copy con x.txt')).codigos).toEqual(['NO_APRENDIDO']);
  });
});

describe('notepad (GDD 8.1)', () => {
  /** Editor de prueba: guarda el texto que se le dé. */
  const editor = (texto: string | null, visto: { ruta?: string; contenido?: string; resultado?: string } = {}): Editor => ({
    async abrir(datos) {
      visto.ruta = datos.ruta;
      visto.contenido = datos.contenido;
      if (texto !== null) visto.resultado = datos.guardar(texto);
    },
  });

  it('abre el fichero existente y guarda en el VFS', async () => {
    const { ejecutar, leer, guardados } = montar({ 'a.bat': 'echo viejo' });
    const visto: { ruta?: string; contenido?: string; resultado?: string } = {};
    await ejecutar('notepad A.BAT', { editor: editor('echo nuevo', visto) });
    expect(visto).toEqual({ ruta: 'C:\\s\\a.bat', contenido: 'echo viejo', resultado: 'ok' });
    expect(leer('C:\\s\\a.bat')).toBe('echo nuevo');
    expect(guardados).toEqual(['C:\\s\\a.bat']);
  });

  it('fichero nuevo; sin extensión añade .txt como el Bloc de notas', async () => {
    const { ejecutar, leer } = montar();
    await ejecutar('notepad "C:\\otra\\nuevo.bat"', { editor: editor('x') });
    expect(leer('C:\\otra\\nuevo.bat')).toBe('x');
    await ejecutar('notepad hola', { editor: editor('y') });
    expect(leer('C:\\s\\hola.txt')).toBe('y');
  });

  it('solo lectura: no guarda', async () => {
    const { ejecutar, leer } = montar({ 'r.bat': { contenido: 'v', attrs: 'r' } });
    const visto: { resultado?: string } = {};
    await ejecutar('notepad r.bat', { editor: editor('n', visto) });
    expect(visto.resultado).toBe('ACCESO_DENEGADO');
    expect(leer('C:\\s\\r.bat')).toBe('v');
  });

  it('avisos: sin fichero, carpeta inexistente, carpeta, desde un .bat y sin editor', async () => {
    const { ejecutar } = montar({ sub: {}, 'n.bat': 'notepad x.bat\n' });
    const e = editor(null);
    expect((await ejecutar('notepad', { editor: e })).salida.aula).toBe(
      '[Aula] Escribe notepad y el nombre del fichero. Ejemplo: notepad hola.bat\n',
    );
    expect((await ejecutar('notepad no\\x.bat', { editor: e })).salida.aula).toBe('[Aula] No existe la carpeta C:\\s\\no.\n');
    expect((await ejecutar('notepad sub', { editor: e })).codigos).toEqual(['NO_SOPORTADO']);
    expect((await ejecutar('n', { editor: e })).codigos).toEqual(['NO_SOPORTADO']);
    expect((await ejecutar('notepad x.bat')).salida.aula).toBe('[Aula] El editor no está disponible en esta pantalla.\n');
  });

  it('nano no existe en Windows', async () => {
    const { ejecutar } = montar();
    expect((await ejecutar('nano a.bat')).codigos).toEqual(['NO_RECONOCIDO']);
  });
});
