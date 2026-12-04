// Variables de entorno y su expansión (GDD 7.9).

import { VERSION_WINDOWS } from '../i18n/es-ES';

export { VERSION_WINDOWS };

const dos = (n: number) => String(n).padStart(2, '0');

/** `04/12/2026` (sShortDate dd/MM/yyyy, capturado). `date /t` añade un espacio final. */
export function formatoFecha(d: Date): string {
  return `${dos(d.getDate())}/${dos(d.getMonth() + 1)}/${d.getFullYear()}`;
}

/**
 * `%time%`: `21:49:18,72` (capturado). Con sTimeFormat `H:mm:ss` la hora menor de 10 va
 * con un espacio delante (` 9:05:03,12`) [Sin captura: comportamiento conocido de CMD].
 */
export function formatoHoraLarga(d: Date): string {
  const cs = Math.floor(d.getMilliseconds() / 10);
  return `${String(d.getHours()).padStart(2, ' ')}:${dos(d.getMinutes())}:${dos(d.getSeconds())},${dos(cs)}`;
}

/** `time /t`: `21:49` (capturado). */
export function formatoHoraCorta(d: Date): string {
  return `${dos(d.getHours())}:${dos(d.getMinutes())}`;
}

export const PATHEXT = '.COM;.EXE;.BAT;.CMD;.VBS;.VBE;.JS;.JSE;.WSF;.WSH;.MSC';

/** Variables que el simulador no soporta (avisan con [Aula]). */
const VARIABLES_FUERA = new Set(['errorlevel', 'random', 'cmdcmdline', 'cmdextversion']);

export class Entorno {
  /** Clave en minúsculas; se guarda el nombre original para `set`. */
  private vars = new Map<string, { nombre: string; valor: string }>();

  obtener(nombre: string): string | undefined {
    return this.vars.get(nombre.toLowerCase())?.valor;
  }

  poner(nombre: string, valor: string): void {
    if (valor === '') this.vars.delete(nombre.toLowerCase());
    else {
      // Como CMD, conserva cómo se escribió el nombre la primera vez (`Path`, `SystemRoot`).
      const previa = this.vars.get(nombre.toLowerCase());
      this.vars.set(nombre.toLowerCase(), { nombre: previa?.nombre ?? nombre, valor });
    }
  }

  /** Definidas con `set` y fijas, ordenadas sin distinguir mayúsculas (como `set`). */
  lista(): { nombre: string; valor: string }[] {
    const k = (x: { nombre: string }) => x.nombre.toUpperCase();
    return [...this.vars.values()].sort((a, b) => (k(a) < k(b) ? -1 : k(a) > k(b) ? 1 : 0));
  }
}

export interface FuenteVariables {
  /** Variables dinámicas (`cd`, `date`, `time`) o definidas. `undefined` si no existe. */
  valor(nombre: string): string | undefined;
  /** %0 a %9 dentro de un .bat. */
  parametro?(n: number): string;
}

export type ResultadoExpansion = { ok: true; texto: string } | { ok: false; que: string; codigo: 'FUERA_DE_AULA' | 'NO_SOPORTADO' };

/**
 * Expande `%var%` al leer la línea. En consola una variable que no existe se deja tal cual
 * (`%x%`); en un .bat se sustituye por nada y `%%` es un `%` (GDD 9.3).
 */
export function expandirVariables(linea: string, fuente: FuenteVariables, modo: 'consola' | 'batch'): ResultadoExpansion {
  let out = '';
  let i = 0;
  while (i < linea.length) {
    const c = linea[i];
    if (c !== '%') {
      out += c;
      i++;
      continue;
    }
    const sig = linea[i + 1];
    if (modo === 'batch' && sig === '%') {
      out += '%';
      i += 2;
      continue;
    }
    if (sig === '*') return { ok: false, que: "El parámetro '%*'", codigo: 'NO_SOPORTADO' };
    if (sig === '~') return { ok: false, que: "Los modificadores '%~'", codigo: 'NO_SOPORTADO' };
    if (modo === 'batch' && sig !== undefined && /[0-9]/.test(sig)) {
      out += fuente.parametro ? fuente.parametro(+sig) : '';
      i += 2;
      continue;
    }
    const fin = linea.indexOf('%', i + 1);
    if (fin === -1) {
      if (modo === 'consola') out += linea.slice(i);
      i = linea.length;
      continue;
    }
    const nombre = linea.slice(i + 1, fin);
    if (nombre.includes(':')) return { ok: false, que: "Las subcadenas y sustituciones '%var:…%'", codigo: 'NO_SOPORTADO' };
    if (VARIABLES_FUERA.has(nombre.toLowerCase())) return { ok: false, que: `%${nombre}%`, codigo: 'FUERA_DE_AULA' };
    const v = nombre === '' ? undefined : fuente.valor(nombre);
    if (v !== undefined) {
      out += v;
      i = fin + 1;
    } else if (modo === 'consola') {
      // Se deja el primer % y se sigue desde el segundo, que puede abrir otra variable.
      out += '%' + nombre;
      i = fin;
    } else {
      i = fin + 1;
    }
  }
  return { ok: true, texto: out };
}
