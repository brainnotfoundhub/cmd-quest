import type { Letra } from '../path/rutas';

export interface Attrs {
  r: boolean;
  h: boolean;
  a: boolean;
  s: boolean;
}

interface NodoBase {
  nombre: string;
  attrs: Attrs;
  mtime: Date;
}

export interface Fichero extends NodoBase {
  tipo: 'fichero';
  /** Texto con saltos `\n`. Se cuenta como CRLF para el tamaño. */
  contenido: string;
  /** `.exe` falso: al ejecutarlo imprime este texto (GDD 7.3). */
  ejecutableSimulado?: string;
}

export interface Carpeta extends NodoBase {
  tipo: 'carpeta';
  /** Clave en minúsculas. */
  hijos: Map<string, Nodo>;
}

export type Nodo = Fichero | Carpeta;

export interface Volumen {
  etiqueta?: string;
  /** Formato `XXXX-XXXX`. */
  serie: string;
  bytesLibres: number;
}

export interface Unidad extends Volumen {
  letra: Letra;
  raiz: Carpeta;
}

/** Semilla declarativa de un escenario (GDD 7.3). Compatible con `VfsSeed` de las misiones. */
export type NodoSemilla =
  | string
  | { contenido?: string; attrs?: string; mtime?: string; exe?: string }
  | { [nombre: string]: NodoSemilla };

export type SemillaVfs = { [u in Letra]?: { [nombre: string]: NodoSemilla } };

export function attrsVacios(): Attrs {
  return { r: false, h: false, a: false, s: false };
}

export function attrsDesdeTexto(t: string | undefined, porDefecto: Attrs): Attrs {
  if (t === undefined) return { ...porDefecto };
  const x = t.toLowerCase();
  return { r: x.includes('r'), h: x.includes('h'), a: x.includes('a'), s: x.includes('s') };
}

export function attrsATexto(a: Attrs): string {
  return (a.r ? 'r' : '') + (a.h ? 'h' : '') + (a.a ? 'a' : '') + (a.s ? 's' : '');
}
