import { describe, expect, it } from 'vitest';
import { Historial, SalidaCapturada, Shell, Vfs, politicaDeMision, rutaAbsoluta } from '../../src/engine';
import { crearShell, ejecutar, relojFijo } from './ayudante';

describe('Shell: prompt y unidades', () => {
  it('prompt por defecto $P$G y códigos', async () => {
    const { shell } = crearShell();
    expect(shell.textoPrompt()).toBe('C:\\CMDQUEST_PRUEBA>');
    shell.formatoPrompt = 'Neo$G';
    expect(shell.textoPrompt()).toBe('Neo>');
    shell.formatoPrompt = '$N$Q$D$S$T$_$$$L$B';
    expect(shell.textoPrompt()).toBe('C=04/12/2026 21:49:18,72\n$<|');
  });

  it('cambia de unidad y cada unidad recuerda su directorio', async () => {
    const { shell } = crearShell();
    await ejecutar(shell, 'D:');
    expect(shell.textoPrompt()).toBe('D:\\>');
    await ejecutar(shell, 'cd Datos');
    await ejecutar(shell, 'c:');
    expect(shell.textoPrompt()).toBe('C:\\CMDQUEST_PRUEBA>');
    await ejecutar(shell, 'D:');
    expect(shell.textoPrompt()).toBe('D:\\Datos>');
  });

  it('una unidad que no existe', async () => {
    const { shell } = crearShell();
    const r = await ejecutar(shell, 'Q:');
    expect(r.salida.stderr).toBe('El sistema no puede encontrar la unidad especificada.\n');
    expect(r.codigos).toEqual(['UNIDAD_NO_ENCONTRADA']);
  });
});

describe('cd', () => {
  it('sube, baja, va a la raíz y corrige las mayúsculas', async () => {
    const { shell } = crearShell();
    await ejecutar(shell, 'cd documentos\\FOTOS');
    expect(shell.textoPrompt()).toBe('C:\\CMDQUEST_PRUEBA\\Documentos\\Fotos>');
    await ejecutar(shell, 'cd..');
    expect(shell.textoPrompt()).toBe('C:\\CMDQUEST_PRUEBA\\Documentos>');
    await ejecutar(shell, 'cd \\');
    expect(shell.textoPrompt()).toBe('C:\\>');
    await ejecutar(shell, 'cd ..');
    expect(shell.textoPrompt()).toBe('C:\\>');
    await ejecutar(shell, 'chdir "CMDQUEST_PRUEBA\\carpeta con espacios"');
    expect(shell.textoPrompt()).toBe('C:\\CMDQUEST_PRUEBA\\carpeta con espacios>');
    await ejecutar(shell, 'CD\\Users');
    expect(shell.textoPrompt()).toBe('C:\\Users>');
  });

  it('cd a un fichero', async () => {
    const { shell } = crearShell();
    const r = await ejecutar(shell, 'cd notas.txt');
    expect(r.salida.stderr).toBe('El nombre del directorio no es válido.\n');
    expect(r.codigos).toEqual(['DIRECTORIO_NO_VALIDO']);
  });

  // [Sin captura] El profesor no tiene una segunda unidad. Comportamiento según la ayuda
  // de CD ("Use el modificador /D para cambiar la unidad actual además del directorio").
  it('cd D:\\x sin /d cambia el directorio de D: pero no la unidad actual', async () => {
    const { shell } = crearShell();
    const r = await ejecutar(shell, 'cd D:\\Datos');
    expect(r.salida.texto).toBe('');
    expect(shell.textoPrompt()).toBe('C:\\CMDQUEST_PRUEBA>');
    expect((await ejecutar(shell, 'cd D:')).salida.stdout).toBe('D:\\Datos\n');
    await ejecutar(shell, 'D:');
    expect(shell.textoPrompt()).toBe('D:\\Datos>');
  });

  it('cd /d cambia también de unidad', async () => {
    const { shell } = crearShell();
    await ejecutar(shell, 'cd /d d:\\datos');
    expect(shell.textoPrompt()).toBe('D:\\Datos>');
    await ejecutar(shell, 'cd /D C:\\Users');
    expect(shell.textoPrompt()).toBe('C:\\Users>');
  });

  it('cd /? muestra la ayuda', async () => {
    const { shell } = crearShell();
    const r = await ejecutar(shell, 'cd /?');
    expect(r.salida.stdout).toContain('CD [/D] [unidad:][ruta]');
  });
});

describe('echo', () => {
  it('formas de echo', async () => {
    const { shell } = crearShell();
    expect((await ejecutar(shell, 'echo hola mundo')).salida.stdout).toBe('hola mundo\n');
    expect((await ejecutar(shell, 'echo.')).salida.stdout).toBe('\n');
    expect((await ejecutar(shell, 'echo:hola')).salida.stdout).toBe('hola\n');
    expect((await ejecutar(shell, 'echo   ')).salida.stdout).toBe('ECHO está activado.\n');
    expect((await ejecutar(shell, 'echo "a > b"')).salida.stdout).toBe('"a > b"\n');
  });

  it('echo off y on', async () => {
    const { shell } = crearShell();
    await ejecutar(shell, 'echo off');
    expect(shell.eco).toBe(false);
    await ejecutar(shell, 'ECHO ON');
    expect(shell.eco).toBe(true);
  });
});

describe('redirecciones y tuberías', () => {
  it('> crea o sobrescribe, >> añade', async () => {
    const { shell, vfs } = crearShell();
    await ejecutar(shell, 'echo uno> f.txt', 'echo dos>>f.txt');
    expect(vfs.leerFichero(rutaAbsoluta('C:\\CMDQUEST_PRUEBA\\f.txt'))).toEqual({ ok: true, valor: 'uno\ndos\n' });
    await ejecutar(shell, 'echo tres>f.txt');
    expect(vfs.leerFichero(rutaAbsoluta('C:\\CMDQUEST_PRUEBA\\f.txt'))).toEqual({ ok: true, valor: 'tres\n' });
  });

  it('> nul descarta la salida y > con la muestra', async () => {
    const { shell } = crearShell();
    expect((await ejecutar(shell, 'echo hola > nul')).salida.texto).toBe('');
    expect((await ejecutar(shell, 'echo hola>CON')).salida.stdout).toBe('hola\n');
  });

  it('los errores van a stderr y no a la redirección', async () => {
    const { shell, vfs } = crearShell();
    const r = await ejecutar(shell, 'cd noexiste > err.txt');
    expect(r.salida.stderr).toBe('El sistema no puede encontrar la ruta especificada.\n');
    expect(vfs.leerFichero(rutaAbsoluta('C:\\CMDQUEST_PRUEBA\\err.txt'))).toEqual({ ok: true, valor: '' });
  });

  it('errores al redirigir', async () => {
    const { shell } = crearShell();
    expect((await ejecutar(shell, 'echo a > noexiste\\f.txt')).salida.stderr).toBe(
      'El sistema no puede encontrar la ruta especificada.\n',
    );
    expect((await ejecutar(shell, 'echo a > Documentos')).salida.stderr).toBe('Acceso denegado.\n');
    expect((await ejecutar(shell, 'echo a < noexiste.txt')).salida.stderr).toBe(
      'El sistema no puede encontrar el archivo especificado.\n',
    );
  });

  it('la tubería pasa la salida a la entrada de la siguiente orden', async () => {
    const recibido: string[] = [];
    const vfs = new Vfs({ C: { x: {} } }, { reloj: relojFijo() });
    const shell = new Shell({
      vfs,
      cwdInicial: 'C:\\x',
      comandos: [
        ...(await import('../../src/engine/commands')).COMANDOS_INTERNOS,
        {
          nombres: ['eco2'],
          async ejecutar(ctx) {
            recibido.push(await ctx.stdin.leerTodo());
            ctx.stdout.linea('fin');
          },
        },
      ],
    });
    const salida = new SalidaCapturada();
    await shell.ejecutar('echo hola | eco2', { salida });
    // Como en CMD, el espacio antes de | forma parte del texto de echo.
    expect(recibido).toEqual(['hola \n']);
    expect(salida.stdout).toBe('fin\n');
  });
});

describe('variables', () => {
  it('expande las predefinidas y deja tal cual las que no existen (consola)', async () => {
    const { shell } = crearShell();
    expect((await ejecutar(shell, 'echo %CD%')).salida.stdout).toBe('C:\\CMDQUEST_PRUEBA\n');
    expect((await ejecutar(shell, 'echo %username%@%COMPUTERNAME%')).salida.stdout).toBe('Alumno@AULA-PC\n');
    expect((await ejecutar(shell, 'echo %noexiste% y 100%')).salida.stdout).toBe('%noexiste% y 100%\n');
  });

  it('%time% lleva un espacio delante si la hora es menor de 10', async () => {
    const { shell } = crearShell({ fecha: new Date(2026, 0, 5, 9, 5, 3, 120) });
    expect((await ejecutar(shell, 'echo %time%')).salida.stdout).toBe(' 9:05:03,12\n');
    expect((await ejecutar(shell, 'echo %date%')).salida.stdout).toBe('05/01/2026\n');
  });

  it('avisa de lo que no soporta', async () => {
    const { shell } = crearShell();
    const r = await ejecutar(shell, 'echo %random%');
    expect(r.salida.aula).toContain('[Aula]');
    expect(r.codigos).toEqual(['FUERA_DE_AULA']);
    expect((await ejecutar(shell, 'echo %cd:~0,2%')).codigos).toEqual(['NO_SOPORTADO']);
  });
});

describe('resolución de órdenes', () => {
  it('comando desconocido, con el nombre tal como se escribió', async () => {
    const { shell } = crearShell();
    const r = await ejecutar(shell, 'Dirr /s');
    expect(r.salida.stderr).toBe(
      '"Dirr" no se reconoce como un comando interno o externo,\nprograma o archivo por lotes ejecutable.\n',
    );
    expect(r.codigos).toEqual(['NO_RECONOCIDO']);
  });

  it('fuera del aula y no aprendido', async () => {
    const { shell } = crearShell({ politica: politicaDeMision(2) });
    const color = await ejecutar(shell, 'color 0a');
    expect(color.salida.aula).toBe("[Aula] El comando 'color' existe en Windows, pero está desactivado en este simulador.\n");
    expect(color.codigos).toEqual(['FUERA_DE_AULA']);
    expect((await ejecutar(shell, 'ping 8.8.8.8')).salida.aula).toContain('misión 13');
    expect((await ejecutar(shell, 'dir && cls')).salida.aula).toBe("[Aula] Todavía no has aprendido '&&'. Llegarás a él en la misión 11.\n");
    expect((await ejecutar(shell, 'echo %errorlevel%')).codigos).toEqual(['NO_APRENDIDO']);
    const echo = await ejecutar(shell, 'echo hola');
    expect(echo.salida.aula).toBe("[Aula] Todavía no has aprendido 'echo'. Llegarás a él en la misión 8.\n");
    expect(echo.codigos).toEqual(['NO_APRENDIDO']);
    const xcopy = await ejecutar(shell, 'xcopy a b');
    expect(xcopy.salida.aula).toContain('misión 7');
    expect((await ejecutar(shell, 'cd ..')).codigos).toEqual([]);
  });

  it('exit se aprende en la misión 1 y pide cerrar la pantalla', async () => {
    const { shell } = crearShell({ politica: politicaDeMision(1) });
    const r = await ejecutar(shell, 'exit');
    expect(r.codigos).toEqual([]);
    expect(r.salir).toBe(true);
  });

  it('PATHEXT: .exe gana a .bat y las internas ganan a los ficheros', async () => {
    const { shell } = crearShell({
      semilla: {
        C: {
          x: {
            'programa.exe': { contenido: 'MZ', exe: 'Soy programa.exe' },
            'programa.bat': '@echo Soy programa.bat',
            'cd.exe': { contenido: 'MZ', exe: 'no debería salir' },
          },
        },
      },
      cwd: 'C:\\x',
    });
    expect((await ejecutar(shell, 'programa')).salida.stdout).toBe('Soy programa.exe\n');
    expect((await ejecutar(shell, 'PROGRAMA.EXE')).salida.stdout).toBe('Soy programa.exe\n');
    expect((await ejecutar(shell, 'programa.bat')).salida.stdout).toBe('Soy programa.bat\n');
    expect((await ejecutar(shell, 'cd')).salida.stdout).toBe('C:\\x\n');
  });

  it('cls pide limpiar la pantalla', async () => {
    const { shell } = crearShell();
    expect((await ejecutar(shell, 'cls')).limpiar).toBe(true);
    expect((await ejecutar(shell, 'cd')).limpiar).toBe(false);
  });

  it('error de sintaxis y operadores && y ||', async () => {
    const { shell } = crearShell();
    expect((await ejecutar(shell, 'echo a >')).salida.stderr).toBe('La sintaxis del comando no es correcta.\n');
    expect((await ejecutar(shell, 'cd noexiste && echo si || echo no')).salida.texto).toBe(
      'El sistema no puede encontrar la ruta especificada.\nno\n',
    );
    expect(shell.nivelError).toBe(1); // echo no cambia ERRORLEVEL (capturado)
  });

  it('una línea vacía o solo espacios no hace nada', async () => {
    const { shell } = crearShell();
    const r = await ejecutar(shell, '   ');
    expect(r.salida.texto).toBe('');
    expect(r.codigos).toEqual([]);
  });
});

describe('historial', () => {
  it('guarda las órdenes de consola y navega con ↑ y ↓', async () => {
    const { shell } = crearShell();
    await ejecutar(shell, 'cd', 'cd', 'echo a', '  ');
    expect(shell.historial.todas()).toEqual(['cd', 'echo a']);
    const h = shell.historial;
    expect(h.anterior()).toBe('echo a');
    expect(h.anterior()).toBe('cd');
    expect(h.anterior()).toBe('cd');
    expect(h.siguiente()).toBe('echo a');
    expect(h.siguiente()).toBe('');
    expect(h.siguiente()).toBeNull();
  });

  it('se queda con las últimas 50', () => {
    const h = new Historial();
    for (let i = 0; i < 60; i++) h.agregar(`echo ${i}`);
    expect(h.todas()).toHaveLength(50);
    expect(h.todas()[0]).toBe('echo 10');
  });
});
