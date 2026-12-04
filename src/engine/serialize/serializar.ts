// Serialización del VFS a JSON para la persistencia local (GDD 7.1 y 18).

import type { Letra } from '../path/rutas';
import { clave } from '../vfs/nombres';
import { type Carpeta, type Nodo, type Unidad, attrsATexto, attrsDesdeTexto, attrsVacios } from '../vfs/tipos';
import { Vfs, type OpcionesVfs } from '../vfs/vfs';

interface NodoJson {
  n: string;
  /** 'f' fichero, 'd' carpeta */
  t: 'f' | 'd';
  a: string;
  m: string;
  c?: string;
  x?: string;
  h?: NodoJson[];
}

export interface VfsJson {
  version: 1;
  unidades: { letra: Letra; etiqueta?: string; serie: string; bytesLibres: number; raiz: NodoJson }[];
}

function nodoAJson(n: Nodo): NodoJson {
  const base = { n: n.nombre, a: attrsATexto(n.attrs), m: n.mtime.toISOString() };
  if (n.tipo === 'fichero') {
    return { ...base, t: 'f', c: n.contenido, ...(n.ejecutableSimulado !== undefined ? { x: n.ejecutableSimulado } : {}) };
  }
  return { ...base, t: 'd', h: [...n.hijos.values()].map(nodoAJson) };
}

function jsonANodo(j: NodoJson): Nodo {
  const attrs = attrsDesdeTexto(j.a, attrsVacios());
  const mtime = new Date(j.m);
  if (j.t === 'f') {
    return {
      tipo: 'fichero',
      nombre: j.n,
      attrs,
      mtime,
      contenido: j.c ?? '',
      ...(j.x !== undefined ? { ejecutableSimulado: j.x } : {}),
    };
  }
  const carpeta: Carpeta = { tipo: 'carpeta', nombre: j.n, attrs, mtime, hijos: new Map() };
  for (const h of j.h ?? []) carpeta.hijos.set(clave(h.n), jsonANodo(h));
  return carpeta;
}

export function serializarVfs(vfs: Vfs): VfsJson {
  return {
    version: 1,
    unidades: vfs.todasLasUnidades().map((u) => ({
      letra: u.letra,
      ...(u.etiqueta !== undefined ? { etiqueta: u.etiqueta } : {}),
      serie: u.serie,
      bytesLibres: u.bytesLibres,
      raiz: nodoAJson(u.raiz),
    })),
  };
}

export function deserializarVfs(json: VfsJson, opciones: OpcionesVfs = {}): Vfs {
  if (json.version !== 1) throw new Error(`Versión de VFS no soportada: ${String(json.version)}`);
  const vfs = new Vfs({}, opciones);
  const unidades: Unidad[] = json.unidades.map((u) => ({
    letra: u.letra,
    ...(u.etiqueta !== undefined ? { etiqueta: u.etiqueta } : {}),
    serie: u.serie,
    bytesLibres: u.bytesLibres,
    raiz: jsonANodo(u.raiz) as Carpeta,
  }));
  vfs.reemplazarUnidades(unidades);
  return vfs;
}
