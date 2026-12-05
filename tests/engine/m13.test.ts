// Misión 13 en el simulador: la red, los procesos y el apagado ficticios, y lo que no se capturó.

import { describe, expect, it } from 'vitest';
import { SalidaCapturada, Shell, Vfs } from '../../src/engine';

function crear() {
  const vfs = new Vfs(
    {
      C: {
        Zion: {
          'a.txt': 'Neo\nTrinity\nMorfeo agente\n',
          'b.txt': 'Smith agente\nOraculo\n',
          sub: { 'c.txt': 'agente Brown\n' },
          Datos: { 'x.txt': 'x\n', Sub: { 'y.txt': 'y\n' }, Vacia: {} },
        },
        Copia: { 'x.txt': 'x\n', 'sobra.txt': 'fuera\n' },
      },
    },
    { reloj: { ahora: () => new Date(2026, 11, 5, 10, 0, 0) } },
  );
  return new Shell({ vfs, cwdInicial: 'C:\\Zion', esperar: async () => {} });
}

async function ej(shell: Shell, linea: string, teclas: string[] = []) {
  const salida = new SalidaCapturada();
  const teclado = { leerLinea: async () => teclas.shift() ?? null, leerTecla: async () => teclas.shift() ?? null };
  const r = await shell.ejecutar(linea, { salida, teclado });
  return { ...r, salida, nivel: shell.nivelError };
}

describe('red ficticia', () => {
  it('hostname, whoami e ipconfig', async () => {
    const s = crear();
    expect((await ej(s, 'hostname')).salida.texto).toBe('AULA-PC\n');
    expect((await ej(s, 'whoami')).salida.texto).toBe('aula-pc\\alumno\n');
    const ip = (await ej(s, 'ipconfig')).salida.texto;
    expect(ip.startsWith('\nConfiguración IP de Windows\n\n\nAdaptador de Ethernet Ethernet:\n')).toBe(true);
    expect(ip).toContain('   Dirección IPv4. . . . . . . . . . . . . . : 192.168.10.25\n');
    const todo = (await ej(s, 'ipconfig /all')).salida.texto;
    expect(todo).toContain('   Nombre de host. . . . . . . . . : AULA-PC\n');
    expect(todo).toContain('   Dirección física. . . . . . . . . . . . . : 3C-7C-3F-1A-2B-3C\n');
    expect(todo).toContain('Concesión obtenida. . . . . . . . . . . . : sábado, 5 de diciembre de 2026 8:00:00');
    expect((await ej(s, 'hostname otro')).nivel).toBe(1);
  });

  it('ping: responde, no responde, no existe; ERRORLEVEL 0 o 1', async () => {
    const s = crear();
    const zion = await ej(s, 'ping zion');
    expect(zion.salida.texto).toContain('Haciendo ping a zion [192.168.10.2] con 32 bytes de datos:\n');
    expect(zion.salida.texto).toContain('Respuesta desde 192.168.10.2: bytes=32 tiempo=2ms TTL=128\n');
    expect(zion.salida.texto).toContain('Paquetes: enviados = 4, recibidos = 4, perdidos = 0');
    expect(zion.nivel).toBe(0);
    const oraculo = await ej(s, 'ping -n 3 oraculo');
    expect(oraculo.salida.texto.match(/Tiempo de espera agotado/g)).toHaveLength(3);
    expect(oraculo.salida.texto).not.toContain('Tiempos aproximados');
    expect(oraculo.nivel).toBe(1);
    expect(oraculo.codigos).toEqual([]); // no es un fallo del alumno
    const nada = await ej(s, 'ping matrix');
    expect(nada.codigos).toEqual(['HOST_NO_ENCONTRADO']);
    expect((await ej(s, 'ping -n 1 -l 64 8.8.8.8')).salida.texto).toContain('bytes=64 tiempo=12ms TTL=116');
    expect((await ej(s, 'ping -4 -n 1 localhost')).salida.texto).toContain('Respuesta desde 127.0.0.1: bytes=32 tiempo<1m TTL=128');
    expect((await ej(s, 'ping -x zion')).salida.texto).toBe('Opción -x incorrecta.\n');
  });
});

describe('procesos', () => {
  it('tasklist con filtros y comodín', async () => {
    const s = crear();
    const t = (await ej(s, 'tasklist /fi "imagename eq agente*"')).salida.texto.split('\n');
    expect(t.slice(3, 6).map((l) => l.split(' ')[0])).toEqual(['agente_smith.exe', 'agente_brown.exe', 'agente_jones.exe']);
    expect((await ej(s, 'tasklist /fi "pid eq 7340" /fo list')).salida.texto).toBe(
      '\nNombre de imagen: notepad.exe\nPID:              7340\nNombre de sesión: Console\nNúm. de sesión:   1\nUso de memoria:   18.452 KB\n',
    );
    expect((await ej(s, 'tasklist | find "centinela"')).salida.texto).toContain('centinela.exe');
  });

  it('taskkill: normal, forzado, protegido, propio y comodín', async () => {
    const s = crear();
    const smith = await ej(s, 'taskkill /im agente_smith.exe');
    expect(smith.codigos).toEqual(['PROCESO_NO_TERMINADO']);
    expect(smith.salida.stderr).toContain('/F');
    expect(smith.nivel).toBe(1);
    expect((await ej(s, 'taskkill /im agente* /f')).salida.stdout).toBe(
      'Correcto: se terminó el proceso "agente_smith.exe" con PID 6660.\n' +
        'Correcto: se terminó el proceso "agente_brown.exe" con PID 6661.\n' +
        'Correcto: se terminó el proceso "agente_jones.exe" con PID 6662.\n',
    );
    expect((await ej(s, 'tasklist /fi "imagename eq agente*"')).salida.texto).toContain('INFORMACIÓN: no hay tareas');
    expect((await ej(s, 'taskkill /pid 4 /f')).salida.stderr).toContain('Motivo: Acceso denegado.');
    const propio = await ej(s, 'taskkill /im cmd.exe /f');
    expect(propio.salida.aula).toContain('[Aula]');
    expect(propio.codigos).toEqual([]);
    expect((await ej(s, 'taskkill /im notepad.exe')).salida.stdout).toBe(
      'Correcto: se envío la señal de término al proceso "notepad.exe" con PID 7340.\n',
    );
    expect((await ej(s, 'taskkill /im notepad.exe')).nivel).toBe(128);
  });

  it('shutdown simulado: programar, repetir, anular', async () => {
    const s = crear();
    const apagar = await ej(s, 'shutdown /s /t 60');
    expect(apagar.salida.aula).toContain('dentro de 60 segundos');
    expect(apagar.codigos).toEqual([]);
    expect((await ej(s, 'shutdown /r')).nivel).toBe(1190);
    expect((await ej(s, 'shutdown /a')).nivel).toBe(0);
    expect((await ej(s, 'shutdown /a')).nivel).toBe(1116);
    expect((await ej(s, 'shutdown /p')).codigos).toEqual(['FUERA_DE_AULA']);
  });
});

describe('findstr, choice y robocopy', () => {
  it('findstr: /s, /m, /x, \\< y comodines', async () => {
    const s = crear();
    expect((await ej(s, 'findstr /s agente *.txt')).salida.texto).toBe(
      'a.txt:Morfeo agente\nb.txt:Smith agente\nsub\\c.txt:agente Brown\n',
    );
    expect((await ej(s, 'findstr /m agente *.txt')).salida.texto).toBe('a.txt\nb.txt\n');
    expect((await ej(s, 'findstr /x Neo a.txt')).salida.texto).toBe('Neo\n');
    expect((await ej(s, 'findstr "\\<age" a.txt')).salida.texto).toBe('Morfeo agente\n');
    expect((await ej(s, 'findstr /l "a.e" a.txt')).nivel).toBe(1);
  });

  it('choice: tecla válida, inválida y ERRORLEVEL', async () => {
    const s = crear();
    const r = await ej(s, 'choice /c abc /m "Elige"', ['x', 'c']);
    expect(r.salida.texto).toBe('Elige [a,b,c]?c\n');
    expect(r.nivel).toBe(3);
    expect((await ej(s, 'choice', ['n'])).nivel).toBe(2);
    expect((await ej(s, 'choice /c sn /d s')).salida.stderr).toContain('/D puede especificarse solo si se especifica /T.');
  });

  it('robocopy /mir borra lo que sobra; /njh /njs /nfl /ndl lo callan', async () => {
    const s = crear();
    const r = await ej(s, 'robocopy Datos C:\\Copia /mir /njh /njs /nfl /ndl');
    expect(r.salida.texto).toBe('');
    expect(r.nivel).toBe(3); // 1 copió + 2 había extras
    expect(s.vfs.buscar({ unidad: 'C', partes: ['Copia', 'sobra.txt'] })).toBeNull();
    expect(s.vfs.esCarpeta({ unidad: 'C', partes: ['Copia', 'Vacia'] })).toBe(true);
    expect((await ej(s, 'robocopy Datos C:\\Copia /mir /njh /njs /nfl /ndl')).nivel).toBe(0);
    expect((await ej(s, 'robocopy Datos C:\\Copia /xyz')).nivel).toBe(16);
  });
});
