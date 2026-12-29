// Sistema de ficheros virtual en memoria (GDD 7.3). Sin DOM: se prueba en Node.

import { LETRAS, type Letra, type RutaAbs, formatearRuta, nombreFinal, rutaPadre } from '../path/rutas';
import { clave, compararNtfs, crearComodin, nombreValido } from './nombres';
import {
  type Attrs,
  type Carpeta,
  type Fichero,
  type Nodo,
  type NodoSemilla,
  type SemillaVfs,
  type Unidad,
  type Volumen,
  attrsDesdeTexto,
  attrsVacios,
} from './tipos';

export type ErrorVfs =
  | 'RUTA_NO_ENCONTRADA'
  | 'ARCHIVO_NO_ENCONTRADO'
  | 'ACCESO_DENEGADO'
  | 'NOMBRE_INVALIDO'
  | 'YA_EXISTE'
  | 'DIR_NO_VACIO';

export type Resultado<T = void> = { ok: true; valor: T } | { ok: false; error: ErrorVfs };

const ok = <T>(valor: T): Resultado<T> => ({ ok: true, valor });
const fallo = <T = never>(error: ErrorVfs): Resultado<T> => ({ ok: false, error });

export interface Reloj {
  ahora(): Date;
  /** Pone el reloj en hora (`date` y `time` como administrador). Sin él, el reloj no se puede cambiar. */
  ajustar?(nueva: Date): void;
}

export const relojSistema: Reloj = { ahora: () => new Date() };

/** El reloj simulado del equipo: sigue corriendo, pero se puede cambiar sin tocar el del PC. */
export class RelojAjustable implements Reloj {
  private desfase: number;

  constructor(desfase = 0) {
    this.desfase = desfase;
  }

  ahora(): Date {
    return new Date(Date.now() + this.desfase);
  }

  ajustar(nueva: Date): void {
    this.desfase = nueva.getTime() - Date.now();
  }

  copia(): RelojAjustable {
    return new RelojAjustable(this.desfase);
  }
}

export const VOLUMENES_POR_DEFECTO: Record<Letra, Volumen> = {
  C: { serie: '4A2F-91C3', bytesLibres: 52_428_800_000 },
  D: { etiqueta: 'Datos', serie: '7C1E-03B8', bytesLibres: 104_857_600_000 },
  E: { etiqueta: 'PENDRIVE', serie: '1D4A-77F0', bytesLibres: 7_516_192_768 },
};

export interface OpcionesVfs {
  reloj?: Reloj;
  volumenes?: Partial<Record<Letra, Partial<Volumen>>>;
}

const OPCIONES_FICHERO = new Set(['contenido', 'attrs', 'mtime', 'exe']);

/** Un objeto de la semilla es un fichero con opciones si solo tiene claves de opciones y trae `contenido` o `exe`. */
function esFicheroConOpciones(
  n: object,
): n is { contenido?: string; attrs?: string; mtime?: string; exe?: string } {
  const claves = Object.keys(n);
  return (
    claves.length > 0 &&
    claves.every((k) => OPCIONES_FICHERO.has(k)) &&
    ('contenido' in n || 'exe' in n) &&
    claves.every((k) => typeof (n as Record<string, unknown>)[k] === 'string')
  );
}

/** Interpreta `dd/mm/aaaa hh:mm` o ISO. */
export function leerFecha(texto: string): Date {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2}))?$/.exec(texto.trim());
  if (m) return new Date(+m[3], +m[2] - 1, +m[1], +(m[4] ?? 0), +(m[5] ?? 0));
  const d = new Date(texto);
  if (Number.isNaN(d.getTime())) throw new Error(`Fecha no válida en la semilla: ${texto}`);
  return d;
}

export class Vfs {
  readonly reloj: Reloj;
  private unidades: Record<Letra, Unidad>;

  constructor(semilla: SemillaVfs = {}, opciones: OpcionesVfs = {}) {
    this.reloj = opciones.reloj ?? relojSistema;
    const ahora = this.reloj.ahora();
    const unidades = {} as Record<Letra, Unidad>;
    for (const letra of LETRAS) {
      unidades[letra] = {
        letra,
        ...VOLUMENES_POR_DEFECTO[letra],
        ...opciones.volumenes?.[letra],
        raiz: this.nuevaCarpeta('', ahora),
      };
    }
    this.unidades = unidades;
    this.aplicarSemilla(semilla);
  }

  // ---------------------------------------------------------------- semillas

  /** Añade o sustituye nodos (sirve también para el `setup` de un reto, que es un parche). */
  aplicarSemilla(semilla: SemillaVfs): void {
    const ahora = this.reloj.ahora();
    for (const letra of LETRAS) {
      const arbol = semilla[letra];
      if (arbol) this.sembrarEn(this.unidades[letra].raiz, arbol, ahora);
    }
  }

  private sembrarEn(carpeta: Carpeta, arbol: { [nombre: string]: NodoSemilla }, ahora: Date): void {
    for (const [nombre, valor] of Object.entries(arbol)) {
      if (!nombreValido(nombre)) throw new Error(`Nombre no válido en la semilla: ${nombre}`);
      if (typeof valor === 'string') {
        carpeta.hijos.set(clave(nombre), this.nuevoFichero(nombre, valor, ahora));
      } else if (esFicheroConOpciones(valor)) {
        const f = this.nuevoFichero(nombre, valor.contenido ?? '', valor.mtime ? leerFecha(valor.mtime) : ahora);
        f.attrs = attrsDesdeTexto(valor.attrs, f.attrs);
        if (valor.exe !== undefined) f.ejecutableSimulado = valor.exe;
        carpeta.hijos.set(clave(nombre), f);
      } else {
        let hijo = carpeta.hijos.get(clave(nombre));
        if (!hijo || hijo.tipo !== 'carpeta') {
          hijo = this.nuevaCarpeta(nombre, ahora);
          carpeta.hijos.set(clave(nombre), hijo);
        }
        this.sembrarEn(hijo, valor as { [nombre: string]: NodoSemilla }, ahora);
      }
    }
  }

  private nuevaCarpeta(nombre: string, mtime: Date): Carpeta {
    return { tipo: 'carpeta', nombre, attrs: attrsVacios(), mtime, hijos: new Map() };
  }

  private nuevoFichero(nombre: string, contenido: string, mtime: Date): Fichero {
    return { tipo: 'fichero', nombre, attrs: { ...attrsVacios(), a: true }, mtime, contenido };
  }

  // ---------------------------------------------------------------- consulta

  unidad(letra: Letra): Unidad {
    return this.unidades[letra];
  }

  buscar(ruta: RutaAbs): Nodo | null {
    let actual: Nodo = this.unidades[ruta.unidad].raiz;
    for (const parte of ruta.partes) {
      if (actual.tipo !== 'carpeta') return null;
      const sig: Nodo | undefined = actual.hijos.get(clave(parte));
      if (!sig) return null;
      actual = sig;
    }
    return actual;
  }

  /** La misma ruta con las mayúsculas reales de cada nombre (como hace `cd`). */
  canonica(ruta: RutaAbs): RutaAbs | null {
    const partes: string[] = [];
    let actual: Nodo = this.unidades[ruta.unidad].raiz;
    for (const parte of ruta.partes) {
      if (actual.tipo !== 'carpeta') return null;
      const sig: Nodo | undefined = actual.hijos.get(clave(parte));
      if (!sig) return null;
      partes.push(sig.nombre);
      actual = sig;
    }
    return { unidad: ruta.unidad, partes };
  }

  esCarpeta(ruta: RutaAbs): boolean {
    return this.buscar(ruta)?.tipo === 'carpeta';
  }

  /** Hijos ordenados como NTFS. */
  listar(carpeta: Carpeta, patron?: string): Nodo[] {
    const filtro = patron ? crearComodin(patron) : () => true;
    return [...carpeta.hijos.values()].filter((n) => filtro(n.nombre)).sort((a, b) => compararNtfs(a.nombre, b.nombre));
  }

  /** Tamaño en bytes: UTF-8 con saltos CRLF (GDD 7.3). */
  static tamano(f: Fichero): number {
    const texto = f.contenido.replace(/\r?\n/g, '\r\n');
    return new TextEncoder().encode(texto).length;
  }

  leerFichero(ruta: RutaAbs): Resultado<string> {
    const n = this.buscar(ruta);
    if (!n) return fallo(this.carpetaPadre(ruta) ? 'ARCHIVO_NO_ENCONTRADO' : 'RUTA_NO_ENCONTRADA');
    if (n.tipo === 'carpeta') return fallo('ACCESO_DENEGADO');
    return ok(n.contenido);
  }

  // ---------------------------------------------------------------- escritura

  private carpetaPadre(ruta: RutaAbs): Carpeta | null {
    const padre = rutaPadre(ruta);
    if (!padre) return null;
    const n = this.buscar(padre);
    return n && n.tipo === 'carpeta' ? n : null;
  }

  /**
   * Comprueba si se puede escribir en `ruta` sin tocar nada (una redirección `>` lo hace
   * antes de ejecutar la orden).
   */
  comprobarEscritura(ruta: RutaAbs, modo: 'crear' | 'anadir'): Resultado {
    const nombre = nombreFinal(ruta);
    if (!nombre) return fallo('ACCESO_DENEGADO');
    const padre = this.carpetaPadre(ruta);
    if (!padre) return fallo('RUTA_NO_ENCONTRADA');
    if (!nombreValido(nombre)) return fallo('NOMBRE_INVALIDO');
    const existente = padre.hijos.get(clave(nombre));
    if (existente) {
      if (existente.tipo === 'carpeta') return fallo('ACCESO_DENEGADO');
      if (existente.attrs.r) return fallo('ACCESO_DENEGADO');
      // Abrir con truncado un fichero oculto o de sistema falla en Windows.
      if (modo === 'crear' && (existente.attrs.h || existente.attrs.s)) return fallo('ACCESO_DENEGADO');
    }
    return ok(undefined);
  }

  /** Crea, sobrescribe o añade. Actualiza la fecha y marca el atributo A. */
  escribirFichero(ruta: RutaAbs, contenido: string, modo: 'crear' | 'anadir' = 'crear'): Resultado {
    const comprobacion = this.comprobarEscritura(ruta, modo);
    if (!comprobacion.ok) return comprobacion;
    const padre = this.carpetaPadre(ruta)!;
    const nombre = nombreFinal(ruta);
    const ahora = this.reloj.ahora();
    const existente = padre.hijos.get(clave(nombre));
    if (existente && existente.tipo === 'fichero') {
      existente.contenido = modo === 'anadir' ? existente.contenido + contenido : contenido;
      existente.mtime = ahora;
      existente.attrs.a = true;
    } else {
      padre.hijos.set(clave(nombre), this.nuevoFichero(nombre, contenido, ahora));
    }
    return ok(undefined);
  }

  /** Crea una carpeta. Con `intermedias` crea también las que falten (como `md a\b\c`). */
  crearCarpeta(ruta: RutaAbs, intermedias = false): Resultado {
    if (ruta.partes.length === 0) return fallo('YA_EXISTE');
    if (!ruta.partes.every(nombreValido)) return fallo('NOMBRE_INVALIDO');
    const ahora = this.reloj.ahora();
    let actual = this.unidades[ruta.unidad].raiz;
    for (let i = 0; i < ruta.partes.length; i++) {
      const parte = ruta.partes[i];
      const ultimo = i === ruta.partes.length - 1;
      const sig = actual.hijos.get(clave(parte));
      if (sig) {
        if (ultimo) return fallo('YA_EXISTE');
        if (sig.tipo !== 'carpeta') return fallo('RUTA_NO_ENCONTRADA');
        actual = sig;
        continue;
      }
      if (!ultimo && !intermedias) return fallo('RUTA_NO_ENCONTRADA');
      const nueva = this.nuevaCarpeta(parte, ahora);
      actual.hijos.set(clave(parte), nueva);
      actual.mtime = ahora;
      actual = nueva;
    }
    return ok(undefined);
  }

  /** Borra un fichero o una carpeta (vacía, o con todo su contenido si `recursivo`). */
  eliminar(ruta: RutaAbs, recursivo = false): Resultado {
    const padre = this.carpetaPadre(ruta);
    const n = this.buscar(ruta);
    if (!padre || !n) return fallo('ARCHIVO_NO_ENCONTRADO');
    if (n.tipo === 'carpeta' && n.hijos.size > 0 && !recursivo) return fallo('DIR_NO_VACIO');
    if (n.tipo === 'fichero' && n.attrs.r) return fallo('ACCESO_DENEGADO');
    padre.hijos.delete(clave(n.nombre));
    padre.mtime = this.reloj.ahora();
    return ok(undefined);
  }

  /**
   * Copia un fichero (como `copy`): el destino conserva la fecha del origen y lleva el
   * atributo A. No se puede sobrescribir uno de solo lectura, oculto o de sistema.
   */
  copiarFichero(origen: RutaAbs, destino: RutaAbs): Resultado {
    const o = this.buscar(origen);
    if (!o || o.tipo !== 'fichero') return fallo('ARCHIVO_NO_ENCONTRADO');
    const padre = this.carpetaPadre(destino);
    if (!padre) return fallo('RUTA_NO_ENCONTRADA');
    const nombre = nombreFinal(destino);
    if (!nombreValido(nombre)) return fallo('NOMBRE_INVALIDO');
    const existente = padre.hijos.get(clave(nombre));
    if (existente) {
      if (existente.tipo === 'carpeta' || existente.attrs.r || existente.attrs.h || existente.attrs.s) {
        return fallo('ACCESO_DENEGADO');
      }
      existente.contenido = o.contenido;
      existente.mtime = o.mtime;
      existente.attrs.a = true;
      if (o.ejecutableSimulado !== undefined) existente.ejecutableSimulado = o.ejecutableSimulado;
      return ok(undefined);
    }
    const copia = this.nuevoFichero(nombre, o.contenido, o.mtime);
    if (o.ejecutableSimulado !== undefined) copia.ejecutableSimulado = o.ejecutableSimulado;
    padre.hijos.set(clave(nombre), copia);
    padre.mtime = this.reloj.ahora();
    return ok(undefined);
  }

  /** Mueve (o renombra) un nodo a `destino`. Si hay un fichero, lo sustituye. */
  mover(origen: RutaAbs, destino: RutaAbs): Resultado {
    const padreOrigen = this.carpetaPadre(origen);
    const n = this.buscar(origen);
    if (!padreOrigen || !n) return fallo('ARCHIVO_NO_ENCONTRADO');
    const padreDestino = this.carpetaPadre(destino);
    if (!padreDestino) return fallo('RUTA_NO_ENCONTRADA');
    const nombre = nombreFinal(destino);
    if (!nombreValido(nombre)) return fallo('NOMBRE_INVALIDO');
    const existente = padreDestino.hijos.get(clave(nombre));
    if (existente && existente !== n) {
      if (existente.tipo === 'carpeta' || existente.attrs.r) return fallo('ACCESO_DENEGADO');
    }
    padreOrigen.hijos.delete(clave(n.nombre));
    if (existente && existente !== n) padreDestino.hijos.delete(clave(nombre));
    n.nombre = nombre;
    padreDestino.hijos.set(clave(nombre), n);
    const ahora = this.reloj.ahora();
    padreOrigen.mtime = ahora;
    padreDestino.mtime = ahora;
    return ok(undefined);
  }

  /** Cambia el nombre de un nodo dentro de su carpeta. */
  renombrar(ruta: RutaAbs, nuevoNombre: string): Resultado {
    const padre = this.carpetaPadre(ruta);
    const n = this.buscar(ruta);
    if (!padre || !n) return fallo('ARCHIVO_NO_ENCONTRADO');
    if (!nombreValido(nuevoNombre)) return fallo('NOMBRE_INVALIDO');
    const destino = padre.hijos.get(clave(nuevoNombre));
    if (destino && destino !== n) return fallo('YA_EXISTE');
    padre.hijos.delete(clave(n.nombre));
    n.nombre = nuevoNombre;
    padre.hijos.set(clave(nuevoNombre), n);
    return ok(undefined);
  }

  /** Cambia atributos. */
  ponerAttrs(ruta: RutaAbs, cambios: Partial<Attrs>): Resultado {
    const n = this.buscar(ruta);
    if (!n) return fallo('ARCHIVO_NO_ENCONTRADO');
    Object.assign(n.attrs, cambios);
    return ok(undefined);
  }

  /** Texto de la ruta, para mensajes. */
  static texto(ruta: RutaAbs): string {
    return formatearRuta(ruta);
  }

  /** Acceso interno para serializar. */
  todasLasUnidades(): Unidad[] {
    return LETRAS.map((l) => this.unidades[l]);
  }

  /** Sustituye el estado completo (deserializar). */
  reemplazarUnidades(unidades: Unidad[]): void {
    for (const u of unidades) this.unidades[u.letra] = u;
  }
}
