// type, copy, ren / rename, move, del / erase (GDD 7.5). Textos y comportamiento capturados
// en Windows 11 es-ES salvo lo marcado [Sin captura].

import { MSG } from '../i18n/es-ES';
import { formatearRuta, nombreFinal, quitarComillas, rutaPadre } from '../path/rutas';
import type { ComandoInterno, ContextoOrden } from '../shell/tipos';
import { tieneComodin } from '../vfs/nombres';
import type { Carpeta, Fichero } from '../vfs/tipos';
import {
  buscarCoincidencias,
  carpetaEscrita,
  errorBusqueda,
  estaDentro,
  hijo,
  preguntarSiNo,
  preguntarSiNoTodo,
  separarModificadores,
} from './comun';
import { copyCon } from './editor';

// ------------------------------------------------------------------ type

export const type: ComandoInterno = {
  nombres: ['type'],
  ejecutar(ctx) {
    if (ctx.args.length === 0) return ctx.error('SINTAXIS', MSG.sintaxis);
    const varios = ctx.args.length > 1;
    for (const arg of ctx.args) {
      const c = buscarCoincidencias(ctx, arg);
      if (typeof c === 'string') {
        ctx.error(c === 'RUTA' ? 'RUTA_NO_ENCONTRADA' : 'NOMBRE_INVALIDO', c === 'RUTA' ? MSG.rutaNoEncontrada : MSG.nombreInvalido);
        continue;
      }
      if (!c.comodin) {
        const n = ctx.vfs.buscar(hijo(c.carpeta, c.patron!));
        if (!n) {
          ctx.error('ARCHIVO_NO_ENCONTRADO', MSG.archivoNoEncontrado);
          continue;
        }
        if (n.tipo === 'carpeta') {
          ctx.error('ACCESO_DENEGADO', MSG.accesoDenegado);
          continue;
        }
        if (varios) ctx.stderr.escribir(`\n${quitarComillas(arg)}\n\n\n`);
        ctx.stdout.escribir(n.contenido);
        continue;
      }
      const ficheros = c.nodos.filter((n): n is Fichero => n.tipo === 'fichero');
      if (ficheros.length === 0) {
        ctx.error('ARCHIVO_NO_ENCONTRADO', MSG.archivoNoEncontrado);
        continue;
      }
      // Con comodín: el nombre va a la salida de error, el contenido a la normal (capturado).
      for (const f of ficheros) {
        ctx.stderr.escribir(`\n${carpetaEscrita(arg)}${f.nombre}\n\n\n`);
        ctx.stdout.escribir(f.contenido);
      }
    }
  },
};

// ------------------------------------------------------------------ copy

/** ¿Pregunta antes de sobrescribir? En consola sí; en un .bat no, salvo /-y (capturado). */
function debePreguntar(ctx: ContextoOrden, mods: string[]): boolean {
  const ultimo = [...mods].reverse().find((m) => m === '/y' || m === '/-y');
  if (ultimo === '/y') return false;
  if (ultimo === '/-y') return true;
  return ctx.modo === 'consola';
}

export const copy: ComandoInterno = {
  nombres: ['copy'],
  async ejecutar(ctx) {
    const { mods, resto } = separarModificadores(ctx.args);
    if (resto.length === 0) return ctx.error('SINTAXIS', MSG.sintaxis);
    if (resto[0].toLowerCase() === 'con') return copyCon(ctx, resto[1]);
    if (resto.join(' ').includes('+')) {
      return ctx.aviso('NO_SOPORTADO', MSG.noSoportado("Unir ficheros con '+'"));
    }
    const [origenTxt, destinoTxt] = resto;
    const c = buscarCoincidencias(ctx, origenTxt, { carpetaComoTodo: true });
    if (typeof c === 'string') {
      if (c === 'RUTA') return ctx.error('ARCHIVO_NO_ENCONTRADO', MSG.archivoNoEncontrado);
      return errorBusqueda(ctx, c);
    }
    const origenes = c.nodos.filter((n): n is Fichero => n.tipo === 'fichero');
    if (origenes.length === 0) return ctx.error('ARCHIVO_NO_ENCONTRADO', MSG.archivoNoEncontrado);

    // Destino: carpeta existente, fichero o (sin destino) la carpeta actual.
    const rd = ctx.resolver(destinoTxt ?? '.');
    if (!rd.ok) return errorBusqueda(ctx, rd.error === 'UNIDAD_NO_ENCONTRADA' ? 'UNIDAD' : 'NOMBRE');
    const nodoDestino = ctx.vfs.buscar(rd.ruta);
    const destinoEsCarpeta = nodoDestino?.tipo === 'carpeta';
    const destinoEscrito = destinoTxt === undefined ? '' : quitarComillas(destinoTxt);
    const preguntar = debePreguntar(ctx, mods);
    const listarNombres = c.comodin;

    if (!destinoEsCarpeta && rutaPadre(rd.ruta) && !ctx.vfs.esCarpeta(rutaPadre(rd.ruta)!)) {
      ctx.error('RUTA_NO_ENCONTRADA', MSG.rutaNoEncontrada); // [Sin captura]
      ctx.stdout.linea(MSG.copiadosCopy(0));
      return;
    }

    // Varios orígenes hacia un fichero: Windows los une en uno [Sin captura].
    if (!destinoEsCarpeta && origenes.length > 1) {
      for (const f of origenes) ctx.stdout.linea(carpetaEscrita(origenTxt) + f.nombre);
      const res = ctx.vfs.escribirFichero(rd.ruta, origenes.map((f) => f.contenido).join(''));
      if (!res.ok) {
        ctx.error('ACCESO_DENEGADO', MSG.accesoDenegado);
        ctx.stdout.linea(MSG.copiadosCopy(0));
        return;
      }
      ctx.stdout.linea(MSG.copiadosCopy(1));
      return;
    }

    let copiados = 0;
    let todos = false;
    for (const f of origenes) {
      const origen = hijo(c.carpeta, f.nombre);
      const destino = destinoEsCarpeta ? hijo(ctx.vfs.canonica(rd.ruta)!, f.nombre) : rd.ruta;
      if (listarNombres) ctx.stdout.linea(carpetaEscrita(origenTxt) + f.nombre);
      if (ctx.vfs.buscar(destino) === ctx.vfs.buscar(origen)) {
        ctx.error('DESTINO_INVALIDO', MSG.copiaSobreSiMismo);
        continue;
      }
      const existente = ctx.vfs.buscar(destino);
      if (existente && preguntar && !todos) {
        // La ruta del destino tal como se escribió (capturado).
        const escrito = destinoEsCarpeta
          ? (destinoEscrito ? destinoEscrito.replace(/\\?$/, '\\') : '') + f.nombre
          : destinoEscrito;
        const r = await preguntarSiNoTodo(ctx, MSG.sobrescribir(escrito));
        if (r === 'N') continue;
        if (r === 'T') todos = true;
      }
      if (existente?.tipo === 'carpeta') {
        ctx.error('ACCESO_DENEGADO', MSG.accesoDenegado);
        continue;
      }
      const res = ctx.vfs.copiarFichero(origen, destino);
      if (!res.ok) {
        ctx.error('ACCESO_DENEGADO', MSG.accesoDenegado);
        continue;
      }
      copiados++;
    }
    ctx.stdout.linea(MSG.copiadosCopy(copiados));
  },
};

// ------------------------------------------------------------------ ren

/** Aplica un patrón de nombre nuevo con `*` y `?` (simplificación: por nombre y extensión). */
export function nombreConPatron(original: string, patron: string): string {
  if (!tieneComodin(patron)) return patron;
  const partir = (s: string) => {
    const i = s.lastIndexOf('.');
    return i > 0 ? [s.slice(0, i), s.slice(i + 1)] : [s, ''];
  };
  const [ob, oe] = partir(original);
  const i = patron.lastIndexOf('.');
  const [pb, pe] = i >= 0 ? [patron.slice(0, i), patron.slice(i + 1)] : [patron, null];
  const aplicar = (p: string, o: string) => {
    let out = '';
    for (let k = 0; k < p.length; k++) {
      if (p[k] === '*') return out + o.slice(k);
      out += p[k] === '?' ? (o[k] ?? '') : p[k];
    }
    return out;
  };
  const base = aplicar(pb, ob);
  if (pe === null) return base;
  const ext = aplicar(pe, oe);
  return ext ? `${base}.${ext}` : base;
}

export const ren: ComandoInterno = {
  nombres: ['ren', 'rename'],
  ejecutar(ctx) {
    if (ctx.args.length !== 2) return ctx.error('SINTAXIS', MSG.sintaxis);
    const [origenTxt, nuevoTxt] = ctx.args;
    // El nombre nuevo no lleva ruta (capturado: error de sintaxis).
    if (/[\\:]/.test(nuevoTxt)) return ctx.error('SINTAXIS', MSG.sintaxis);
    const c = buscarCoincidencias(ctx, origenTxt);
    if (typeof c === 'string') return ctx.error('ARCHIVO_NO_ENCONTRADO', MSG.archivoNoEncontrado);
    if (c.nodos.length === 0) return ctx.error('ARCHIVO_NO_ENCONTRADO', MSG.archivoNoEncontrado);
    for (const n of c.nodos) {
      const nuevo = nombreConPatron(n.nombre, nuevoTxt);
      const res = ctx.vfs.renombrar(hijo(c.carpeta, n.nombre), nuevo);
      if (!res.ok) {
        if (res.error === 'YA_EXISTE') ctx.error('YA_EXISTE', MSG.renDestinoExiste);
        else ctx.error('NOMBRE_INVALIDO', MSG.sintaxis);
      }
    }
  },
};

// ------------------------------------------------------------------ move

export const move: ComandoInterno = {
  nombres: ['move'],
  async ejecutar(ctx) {
    const { mods, resto } = separarModificadores(ctx.args);
    if (resto.length !== 2) return ctx.error('SINTAXIS', MSG.sintaxis);
    const [origenTxt, destinoTxt] = resto;
    const c = buscarCoincidencias(ctx, origenTxt);
    if (typeof c === 'string' || c.nodos.length === 0) {
      return ctx.error('ARCHIVO_NO_ENCONTRADO', MSG.archivoNoEncontrado);
    }
    const rd = ctx.resolver(destinoTxt);
    if (!rd.ok) return errorBusqueda(ctx, rd.error === 'UNIDAD_NO_ENCONTRADA' ? 'UNIDAD' : 'NOMBRE');
    const destinoNodo = ctx.vfs.buscar(rd.ruta);
    const destinoEsCarpeta = destinoNodo?.tipo === 'carpeta';
    if (!destinoEsCarpeta && c.nodos.length > 1) return ctx.error('SINTAXIS', MSG.sintaxis); // [Sin captura]
    const preguntar = debePreguntar(ctx, mods);

    let ficheros = 0;
    let carpetas = 0;
    let todos = false;
    for (const n of c.nodos) {
      const origen = hijo(c.carpeta, n.nombre);
      const destino = destinoEsCarpeta ? hijo(ctx.vfs.canonica(rd.ruta)!, n.nombre) : rd.ruta;
      if (c.comodin) ctx.stdout.linea(formatearRuta(origen)); // [Sin captura] lista cada fichero
      if (n.tipo === 'carpeta' && estaDentro(destino, origen)) {
        ctx.error('ACCESO_DENEGADO', MSG.accesoDenegado);
        continue;
      }
      const existente = ctx.vfs.buscar(destino);
      if (existente && existente !== n) {
        if (existente.tipo === 'carpeta' || n.tipo === 'carpeta') {
          ctx.error('ACCESO_DENEGADO', MSG.accesoDenegado);
          continue;
        }
        if (preguntar && !todos) {
          // Aquí sí sale la ruta completa (capturado).
          const r = await preguntarSiNoTodo(ctx, MSG.sobrescribir(formatearRuta(ctx.vfs.canonica(destino)!)));
          if (r === 'N') continue;
          if (r === 'T') todos = true;
        }
      }
      const res = ctx.vfs.mover(origen, destino);
      if (!res.ok) {
        if (res.error === 'RUTA_NO_ENCONTRADA') ctx.error('RUTA_NO_ENCONTRADA', MSG.rutaNoEncontrada);
        else ctx.error('ACCESO_DENEGADO', MSG.accesoDenegado);
        continue;
      }
      if (n.tipo === 'carpeta') carpetas++;
      else ficheros++;
    }
    if (carpetas > 0 && ficheros === 0) ctx.stdout.linea(MSG.movidosDirs(carpetas));
    else ctx.stdout.linea(MSG.movidosArchivos(ficheros));
  },
};

// ------------------------------------------------------------------ del

export const del: ComandoInterno = {
  nombres: ['del', 'erase'],
  async ejecutar(ctx) {
    const { mods, resto } = separarModificadores(ctx.args);
    if (resto.length === 0) return ctx.error('SINTAXIS', MSG.sintaxis);
    const silencioso = mods.includes('/q');
    for (const arg of resto) {
      const r = ctx.resolver(arg);
      if (!r.ok) {
        errorBusqueda(ctx, r.error === 'UNIDAD_NO_ENCONTRADA' ? 'UNIDAD' : 'NOMBRE');
        continue;
      }
      const nodo = ctx.vfs.buscar(r.ruta);
      const esCarpeta = nodo?.tipo === 'carpeta' && !tieneComodin(arg);
      const patron = esCarpeta ? '*' : nombreFinal(r.ruta);
      const carpetaRuta = esCarpeta ? r.ruta : rutaPadre(r.ruta);
      const carpeta = carpetaRuta ? ctx.vfs.buscar(carpetaRuta) : null;
      if (!carpetaRuta || !carpeta || carpeta.tipo !== 'carpeta') {
        ctx.error('RUTA_NO_ENCONTRADA', MSG.rutaNoEncontrada); // [Sin captura]
        continue;
      }
      const canon = ctx.vfs.canonica(carpetaRuta)!;
      const textoCompleto = formatearRuta(hijo(canon, patron));
      // del ignora ocultos y de sistema (capturado).
      const ficheros = ctx.vfs
        .listar(carpeta as Carpeta, patron)
        .filter((n): n is Fichero => n.tipo === 'fichero' && !n.attrs.h && !n.attrs.s);
      if (ficheros.length === 0 && !esCarpeta) {
        ctx.error('ARCHIVO_NO_ENCONTRADO', MSG.delNoEncontrado(textoCompleto));
        // Capturado: aun así, ERRORLEVEL queda a 0 y `&&` sigue (`del noexiste.txt && echo …`).
        ctx.codigoSalida(0);
        continue;
      }
      const todo = esCarpeta || patron === '*' || patron === '*.*';
      if (todo && !silencioso) {
        const seguro = await preguntarSiNo(ctx, MSG.estaSeguro(formatearRuta(hijo(canon, '*'))));
        if (!seguro) continue;
      }
      for (const f of ficheros) {
        const ruta = hijo(canon, f.nombre);
        const res = ctx.vfs.eliminar(ruta);
        if (!res.ok) {
          ctx.stderr.linea(formatearRuta(ruta));
          ctx.error('ACCESO_DENEGADO', MSG.accesoDenegado);
        }
      }
    }
  },
};
