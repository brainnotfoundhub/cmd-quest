// Órdenes del sistema (GDD 7.5): help, ver, prompt, date, time, systeminfo, exit.

import { MSG, VERSION_WINDOWS } from '../i18n/es-ES';
import { formatoFecha, formatoHoraCorta, formatoHoraLarga } from '../shell/entorno';
import { MISION_DE_COMANDO } from '../shell/politica';
import { PROMPT_POR_DEFECTO } from '../shell/prompt';
import type { ComandoInterno } from '../shell/tipos';
import { AYUDA, HELP_WINDOWS } from './ayuda';

/** `help`: la lista real de Windows, solo con las órdenes del simulador, y una nota [Aula]. */
function textoHelp(): string {
  const lineas = HELP_WINDOWS.replace(/\n$/, '').split('\n');
  const cabecera = lineas.slice(0, 2);
  const out: string[] = [...cabecera];
  let incluir = false;
  for (const l of lineas.slice(2)) {
    if (l.trim() === '') break;
    const m = /^([A-Z]+)\s/.exec(l);
    if (m) incluir = MISION_DE_COMANDO[m[1].toLowerCase()] !== undefined;
    if (incluir) out.push(l);
  }
  return out.join('\n') + '\n';
}

export const help: ComandoInterno = {
  nombres: ['help'],
  ejecutar(ctx) {
    const cual = ctx.args[0]?.toLowerCase();
    if (!cual) {
      ctx.stdout.escribir(textoHelp());
      ctx.stdout.linea();
      ctx.stdout.linea('[Aula] Solo aparecen las órdenes que usa este simulador. Escribe "orden /?" para ver la ayuda de cada una.');
      return;
    }
    // Solo las órdenes de la lista de `help` (ping o ipconfig no están: dicen que no es compatible).
    const enLista = new RegExp(`^${cual.toUpperCase()}\\s`, 'm').test(HELP_WINDOWS);
    const texto = enLista ? AYUDA[cual] : undefined;
    if (texto) ctx.stdout.escribir(texto);
    else ctx.stdout.linea(MSG.helpNoCompatible(cual.toUpperCase()));
  },
};

export const ver: ComandoInterno = {
  nombres: ['ver'],
  ejecutar(ctx) {
    ctx.stdout.linea();
    ctx.stdout.linea(VERSION_WINDOWS);
  },
};

export const prompt: ComandoInterno = {
  nombres: ['prompt'],
  conservaNivel: true,
  ejecutar(ctx) {
    const texto = ctx.resto.replace(/^[ \t]/, '');
    ctx.estado.formatoPrompt = texto.trim() === '' ? PROMPT_POR_DEFECTO : texto;
  },
};

/** dd-mm-aa, dd/mm/aaaa… con una fecha que exista. */
function fechaValida(t: string): boolean {
  const m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2}|\d{4})$/.exec(t.trim());
  if (!m) return false;
  const [d, mes, a] = [+m[1], +m[2], m[3].length === 2 ? 2000 + +m[3] : +m[3]];
  const f = new Date(a, mes - 1, d);
  return f.getFullYear() === a && f.getMonth() === mes - 1 && f.getDate() === d;
}

function horaValida(t: string): boolean {
  const m = /^(\d{1,2})(?::(\d{1,2}))?(?::(\d{1,2}))?(?:[,.](\d{1,2}))?$/.exec(t.trim());
  if (!m) return false;
  return +m[1] < 24 && +(m[2] ?? 0) < 60 && +(m[3] ?? 0) < 60;
}

export const date: ComandoInterno = {
  nombres: ['date'],
  async ejecutar(ctx) {
    const ahora = ctx.reloj.ahora();
    const arg = ctx.args[0];
    if (arg?.toLowerCase() === '/t') {
      ctx.stdout.linea(formatoFecha(ahora) + ' '); // con espacio final (capturado)
      return;
    }
    if (arg !== undefined) {
      // [Sin captura] `date 05/12/2026`: misma comprobación que al teclearla.
      if (fechaValida(ctx.resto.trim())) return ctx.error('PRIVILEGIO', MSG.privilegio);
      return ctx.error('SINTAXIS', MSG.fechaNoValida);
    }
    ctx.stdout.linea(`La fecha actual es: ${formatoFecha(ahora)} `);
    for (;;) {
      const r = await ctx.preguntar('Escriba la nueva fecha: (dd-mm-aa) ');
      if (r === null || r.trim() === '') return;
      if (fechaValida(r)) return ctx.error('PRIVILEGIO', MSG.privilegio);
      ctx.stderr.linea(MSG.fechaNoValida);
    }
  },
};

export const time: ComandoInterno = {
  nombres: ['time'],
  async ejecutar(ctx) {
    const ahora = ctx.reloj.ahora();
    const arg = ctx.args[0];
    if (arg?.toLowerCase() === '/t') {
      ctx.stdout.linea(formatoHoraCorta(ahora));
      return;
    }
    if (arg !== undefined) {
      if (horaValida(ctx.resto.trim())) return ctx.error('PRIVILEGIO', MSG.privilegio);
      return ctx.error('SINTAXIS', MSG.horaNoValida);
    }
    ctx.stdout.linea(`La hora actual es: ${formatoHoraLarga(ahora).trim()}`);
    for (;;) {
      const r = await ctx.preguntar('Escriba una nueva hora: ');
      if (r === null || r.trim() === '') return;
      if (horaValida(r)) return ctx.error('PRIVILEGIO', MSG.privilegio);
      ctx.stderr.linea(MSG.horaNoValida);
    }
  },
};

/**
 * [Sin captura] Datos ficticios (GDD 7.5). Las etiquetas siguen el formato de Windows 11 es-ES;
 * la captura real no se usó porque contiene datos del equipo del profesor.
 */
function textoSysteminfo(ahora: Date): string {
  const arranque = new Date(ahora.getTime() - 2 * 3600_000);
  const fh = (d: Date) => `${formatoFecha(d)}, ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`;
  const filas: [string, string][] = [
    ['Nombre de host', 'AULA-PC'],
    ['Nombre del sistema operativo', 'Microsoft Windows 11 Pro'],
    ['Versión del sistema operativo', '10.0.26300 N/D Compilación 26300'],
    ['Fabricante del sistema operativo', 'Microsoft Corporation'],
    ['Configuración del sistema operativo', 'Estación de trabajo independiente'],
    ['Tipo de compilación del sistema operativo', 'Multiprocessor Free'],
    ['Propiedad de', 'Alumno'],
    ['Organización registrada', ''],
    ['Id. del producto', '00330-80000-00000-AA123'],
    ['Fecha de instalación original', '01/09/2026, 9:00:00'],
    ['Tiempo de arranque del sistema', fh(arranque)],
    ['Fabricante del sistema', 'Aula Informática S.L.'],
    ['Modelo el sistema', 'PC-AULA 3000'],
    ['Tipo de sistema', 'x64-based PC'],
    ['Procesadores', '1 Procesadores instalados.'],
    ['', '[01]: Intel64 Family 6 Model 154 Stepping 3 GenuineIntel ~2100 Mhz'],
    ['Versión del BIOS', 'Aula BIOS 1.20, 15/06/2026'],
    ['Directorio de Windows', 'C:\\WINDOWS'],
    ['Directorio de sistema', 'C:\\WINDOWS\\system32'],
    ['Dispositivo de arranque', '\\Device\\HarddiskVolume1'],
    ['Configuración regional del sistema', 'es;Español (internacional)'],
    ['Idioma de entrada', 'es;Español (internacional)'],
    ['Zona horaria', '(UTC+01:00) Bruselas, Copenhague, Madrid, París'],
    ['Cantidad total de memoria física', '16.069 MB'],
    ['Memoria física disponible', '9.512 MB'],
    ['Memoria virtual: tamaño máximo', '18.501 MB'],
    ['Memoria virtual: disponible', '10.982 MB'],
    ['Memoria virtual: en uso', '7.519 MB'],
    ['Ubicaciones de archivos de paginación', 'C:\\pagefile.sys'],
    ['Dominio', 'WORKGROUP'],
    ['Servidor de inicio de sesión', '\\\\AULA-PC'],
    ['Revisiones', '1 revisión(es) instaladas.'],
    ['', '[01]: KB5000000'],
    ['Tarjetas de red', '1 Tarjetas de interfaz de red instaladas.'],
    ['', '[01]: Conexión de red Ethernet'],
    ['', '      Nombre de conexión: Ethernet'],
    ['', '      DHCP habilitado:    Sí'],
    ['Requisitos Hyper-V', 'Se detectó un hipervisor. No se mostrarán las características necesarias para Hyper-V.'],
  ];
  const ancho = 43;
  return '\n' + filas.map(([k, v]) => (k ? `${k}:` : '').padEnd(ancho) + v).join('\n') + '\n';
}

export const systeminfo: ComandoInterno = {
  nombres: ['systeminfo'],
  async ejecutar(ctx) {
    await ctx.esperar(600);
    ctx.stdout.escribir(textoSysteminfo(ctx.reloj.ahora()));
  },
};

export const exit: ComandoInterno = {
  nombres: ['exit'],
  ejecutar(ctx) {
    // `exit /b` acaba el script (o la subrutina) y sigue la consola. `exit` cierra el terminal.
    // `exit /b 3` deja ERRORLEVEL a 3; sin número lo deja como estaba.
    if (ctx.lote && ctx.args[0]?.toLowerCase() === '/b') {
      const n = ctx.args[1];
      if (n !== undefined && /^-?\d+$/.test(n)) ctx.codigoSalida(parseInt(n, 10));
      return ctx.lote.terminar('marco');
    }
    ctx.lote?.terminar('todo');
    ctx.estado.salir();
  },
};
