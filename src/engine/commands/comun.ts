// Utilidades compartidas por las órdenes.

import { MSG } from '../i18n/es-ES';
import { type RutaAbs, formatearRuta, quitarComillas, rutaPadre } from '../path/rutas';
import type { ContextoOrden } from '../shell/tipos';
import { crearComodin, tieneComodin } from '../vfs/nombres';
import type { Carpeta, Nodo } from '../vfs/tipos';

/** `1265664` → `1.265.664` (separador de miles es-ES). */
export function miles(n: number): string {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/** `dd/mm/aaaa  hh:mm` como en `dir`. */
export function fechaDir(d: Date): string {
  const dos = (n: number) => String(n).padStart(2, '0');
  return `${dos(d.getDate())}/${dos(d.getMonth() + 1)}/${d.getFullYear()}  ${dos(d.getHours())}:${dos(d.getMinutes())}`;
}

/** Separa los modificadores (`/s`, `/A:H`…) de los demás argumentos. */
export function separarModificadores(args: string[]): { mods: string[]; resto: string[] } {
  const mods: string[] = [];
  const resto: string[] = [];
  for (const a of args) {
    if (a.startsWith('/') && a.length > 1) {
      // `/s/b` pegados
      for (const m of a.split(/(?=\/)/)) mods.push(m.toLowerCase());
    } else resto.push(a);
  }
  return { mods, resto };
}

/** La parte de carpeta de una ruta tal como se escribió: `type_prueba\*.txt` → `type_prueba\`. */
export function carpetaEscrita(texto: string): string {
  const t = quitarComillas(texto);
  const i = t.lastIndexOf('\\');
  if (i >= 0) return t.slice(0, i + 1);
  if (/^[A-Za-z]:/.test(t)) return t.slice(0, 2);
  return '';
}

export interface Coincidencias {
  /** Carpeta donde se buscan. */
  carpeta: RutaAbs;
  nodoCarpeta: Carpeta;
  /** Nodos que cumplen el patrón (orden NTFS). */
  nodos: Nodo[];
  /** Patrón (último componente) o null si la ruta es la propia carpeta. */
  patron: string | null;
  comodin: boolean;
}

/**
 * Resuelve `texto` a una carpeta y un patrón. Si `texto` es una carpeta existente y
 * `carpetaComoTodo` está activo, devuelve todo su contenido (como `del carpeta`).
 * Devuelve `null` si la carpeta padre no existe (y ya ha escrito el error si `errorRuta`).
 */
export function buscarCoincidencias(
  ctx: ContextoOrden,
  texto: string,
  opciones: { carpetaComoTodo?: boolean; ocultos?: boolean } = {},
): Coincidencias | 'RUTA' | 'UNIDAD' | 'NOMBRE' {
  const r = ctx.resolver(texto);
  if (!r.ok) return r.error === 'UNIDAD_NO_ENCONTRADA' ? 'UNIDAD' : 'NOMBRE';
  const filtroOcultos = (n: Nodo) => opciones.ocultos || !(n.attrs.h || n.attrs.s);
  const nodo = ctx.vfs.buscar(r.ruta);
  if (nodo?.tipo === 'carpeta' && opciones.carpetaComoTodo && !tieneComodin(texto)) {
    return {
      carpeta: ctx.vfs.canonica(r.ruta)!,
      nodoCarpeta: nodo,
      nodos: ctx.vfs.listar(nodo).filter(filtroOcultos),
      patron: null,
      comodin: true,
    };
  }
  const padre = rutaPadre(r.ruta);
  if (!padre) return 'RUTA';
  const nodoPadre = ctx.vfs.buscar(padre);
  if (!nodoPadre || nodoPadre.tipo !== 'carpeta') return 'RUTA';
  const patron = r.ruta.partes[r.ruta.partes.length - 1];
  const comodin = tieneComodin(patron);
  const coincide = crearComodin(patron);
  return {
    carpeta: ctx.vfs.canonica(padre)!,
    nodoCarpeta: nodoPadre,
    nodos: ctx.vfs.listar(nodoPadre).filter((n) => coincide(n.nombre) && filtroOcultos(n)),
    patron,
    comodin,
  };
}

export function hijo(ruta: RutaAbs, nombre: string): RutaAbs {
  return { unidad: ruta.unidad, partes: [...ruta.partes, nombre] };
}

export function texto(ruta: RutaAbs): string {
  return formatearRuta(ruta);
}

/** ¿`a` está dentro de `b` (o es la misma)? */
export function estaDentro(a: RutaAbs, b: RutaAbs): boolean {
  if (a.unidad !== b.unidad || a.partes.length < b.partes.length) return false;
  return b.partes.every((p, i) => p.toLowerCase() === a.partes[i].toLowerCase());
}

/** Mensaje y código de un error de búsqueda de ruta. */
export function errorBusqueda(ctx: ContextoOrden, e: 'RUTA' | 'UNIDAD' | 'NOMBRE'): void {
  if (e === 'UNIDAD') ctx.error('UNIDAD_NO_ENCONTRADA', MSG.unidadNoEncontrada);
  else if (e === 'NOMBRE') ctx.error('NOMBRE_INVALIDO', MSG.nombreInvalido);
  else ctx.error('RUTA_NO_ENCONTRADA', MSG.rutaNoEncontrada);
}

/**
 * Pregunta `(Sí/No/Todo)` de copy, move y xcopy. Devuelve 'S', 'N' o 'T'.
 * Con otra letra (también `Y` o `A`) vuelve a preguntar (capturado). Sin más entrada: 'N'.
 */
export async function preguntarSiNoTodo(ctx: ContextoOrden, pregunta: string): Promise<'S' | 'N' | 'T'> {
  for (;;) {
    const r = await ctx.preguntar(pregunta);
    if (r === null) {
      ctx.stdout.escribir('\n');
      return 'N';
    }
    const c = r.trim().toUpperCase();
    if (c === 'S' || c === 'N' || c === 'T') return c;
  }
}

/** Pregunta `(S/N)` de del y rd. Sin más entrada: 'N'. */
export async function preguntarSiNo(ctx: ContextoOrden, pregunta: string): Promise<boolean> {
  for (;;) {
    const r = await ctx.preguntar(pregunta);
    if (r === null) {
      ctx.stdout.escribir('\n');
      return false;
    }
    const c = r.trim().toUpperCase();
    if (c === 'S' || c === 'N') {
      ctx.anotar({ t: 'confirmacion', orden: ctx.nombre.toLowerCase(), si: c === 'S' });
      return c === 'S';
    }
  }
}
