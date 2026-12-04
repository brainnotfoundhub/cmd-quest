// dir (GDD 7.5 y 7.7). Formato verificado con capturas: columnas, miles con '.', orden NTFS,
// '..' oculto y de sistema en carpetas que cuelgan de la raíz, /a, /a:x, /b, /s.

import { MSG } from '../i18n/es-ES';
import type { ContextoOrden, ComandoInterno } from '../shell/tipos';
import { type RutaAbs, formatearRuta, rutaPadre } from '../path/rutas';
import { crearComodin, tieneComodin } from '../vfs/nombres';
import type { Attrs, Carpeta, Nodo } from '../vfs/tipos';
import { Vfs } from '../vfs/vfs';
import { fechaDir, hijo, miles, separarModificadores } from './comun';

interface Entrada {
  nombre: string;
  carpeta: boolean;
  attrs: Attrs;
  mtime: Date;
  bytes: number;
  nodo: Nodo | null;
}

type FiltroAttrs = (e: Entrada) => boolean;

/** `/a` → todo; `/a:h`, `/ah`, `/a:-h`, `/a:hs`… (D R H A S); sin /a → sin ocultos ni de sistema. */
function filtroAtributos(mods: string[]): FiltroAttrs | 'SINTAXIS' {
  const a = [...mods].reverse().find((m) => m.startsWith('/a'));
  if (a === undefined) return (e) => !e.attrs.h && !e.attrs.s;
  const spec = a.slice(2).replace(/^:/, '');
  const conds: ((e: Entrada) => boolean)[] = [];
  for (let i = 0; i < spec.length; i++) {
    let neg = false;
    if (spec[i] === '-') {
      neg = true;
      i++;
    }
    const c = spec[i];
    const f: ((e: Entrada) => boolean) | undefined = {
      d: (e: Entrada) => e.carpeta,
      r: (e: Entrada) => e.attrs.r,
      h: (e: Entrada) => e.attrs.h,
      a: (e: Entrada) => e.attrs.a,
      s: (e: Entrada) => e.attrs.s,
    }[c];
    if (!f) return 'SINTAXIS';
    conds.push(neg ? (e) => !f(e) : f);
  }
  return (e) => conds.every((f) => f(e));
}

function entradaDe(n: Nodo): Entrada {
  return {
    nombre: n.nombre,
    carpeta: n.tipo === 'carpeta',
    attrs: n.attrs,
    mtime: n.mtime,
    bytes: n.tipo === 'fichero' ? Vfs.tamano(n) : 0,
    nodo: n,
  };
}

/** Entradas de una carpeta, con '.' y '..' (salvo en la raíz). */
function entradas(ctx: ContextoOrden, ruta: RutaAbs, carpeta: Carpeta): Entrada[] {
  const out: Entrada[] = [];
  if (ruta.partes.length > 0) {
    out.push({ nombre: '.', carpeta: true, attrs: carpeta.attrs, mtime: carpeta.mtime, bytes: 0, nodo: null });
    const padre = ctx.vfs.buscar(rutaPadre(ruta)!) as Carpeta;
    // '..' que apunta a la raíz: la raíz es oculta y de sistema (capturado).
    const attrsPadre = ruta.partes.length === 1 ? { r: false, a: false, h: true, s: true } : padre.attrs;
    out.push({ nombre: '..', carpeta: true, attrs: attrsPadre, mtime: padre.mtime, bytes: 0, nodo: null });
  }
  for (const n of ctx.vfs.listar(carpeta)) out.push(entradaDe(n));
  return out;
}

function lineaEntrada(e: Entrada): string {
  const col = e.carpeta ? '    <DIR>          ' : miles(e.bytes).padStart(18) + ' ';
  return `${fechaDir(e.mtime)}${col}${e.nombre}`;
}

const resumenFicheros = (n: number, bytes: number) => `${String(n).padStart(16)} archivos${miles(bytes).padStart(15)} bytes`;
const resumenDirs = (n: number, libres: number) => `${String(n).padStart(16)} dirs${miles(libres).padStart(16)} bytes libres`;

export const dir: ComandoInterno = {
  nombres: ['dir'],
  ejecutar(ctx) {
    const { mods, resto } = separarModificadores(ctx.args);
    const filtro = filtroAtributos(mods);
    if (filtro === 'SINTAXIS') return ctx.error('SINTAXIS', MSG.sintaxis);
    const desnudo = mods.includes('/b');
    const recursivo = mods.includes('/s');

    // Carpeta y patrón
    const texto = resto[0] ?? '.';
    const r = ctx.resolver(texto);
    if (!r.ok) {
      return r.error === 'UNIDAD_NO_ENCONTRADA'
        ? ctx.error('UNIDAD_NO_ENCONTRADA', MSG.unidadNoEncontrada)
        : ctx.error('NOMBRE_INVALIDO', MSG.nombreInvalido);
    }
    let base: RutaAbs;
    let patron: string | null = null;
    const nodo = ctx.vfs.buscar(r.ruta);
    if (nodo?.tipo === 'carpeta' && !tieneComodin(texto)) {
      base = ctx.vfs.canonica(r.ruta)!;
    } else {
      const padre = rutaPadre(r.ruta);
      const nodoPadre = padre ? ctx.vfs.buscar(padre) : null;
      if (!padre || !nodoPadre || nodoPadre.tipo !== 'carpeta') {
        // [Sin captura] La carpeta padre no existe.
        return ctx.error('RUTA_NO_ENCONTRADA', MSG.rutaNoEncontrada);
      }
      base = ctx.vfs.canonica(padre)!;
      patron = r.ruta.partes[r.ruta.partes.length - 1];
    }
    const coincide = patron ? crearComodin(patron) : () => true;
    const vol = ctx.vfs.unidad(base.unidad);

    if (!desnudo) {
      ctx.stdout.linea(
        vol.etiqueta ? ` El volumen de la unidad ${base.unidad} es ${vol.etiqueta}` : ` El volumen de la unidad ${base.unidad} no tiene etiqueta.`,
      );
      ctx.stdout.linea(` El número de serie del volumen es: ${vol.serie}`);
    }

    let totalFicheros = 0;
    let totalBytes = 0;
    let totalDirs = 0;
    let secciones = 0;

    const listarCarpeta = (ruta: RutaAbs, carpeta: Carpeta) => {
      const lista = entradas(ctx, ruta, carpeta).filter((e) => coincide(e.nombre) && filtro(e));
      if (lista.length > 0) {
        if (desnudo) {
          for (const e of lista) {
            if (e.nombre === '.' || e.nombre === '..') continue;
            ctx.stdout.linea(recursivo ? formatearRuta(hijo(ruta, e.nombre)) : e.nombre);
          }
        } else {
          ctx.stdout.linea();
          ctx.stdout.linea(` Directorio de ${formatearRuta(ruta)}`);
          ctx.stdout.linea();
          let f = 0;
          let b = 0;
          let d = 0;
          for (const e of lista) {
            ctx.stdout.linea(lineaEntrada(e));
            if (e.carpeta) d++;
            else {
              f++;
              b += e.bytes;
            }
          }
          ctx.stdout.linea(resumenFicheros(f, b));
          if (!recursivo) ctx.stdout.linea(resumenDirs(d, vol.bytesLibres));
          totalFicheros += f;
          totalBytes += b;
          totalDirs += d;
        }
        secciones++;
      }
      if (recursivo) {
        // Se entra en las subcarpetas visibles según /a (sin /a, no en las ocultas).
        for (const n of ctx.vfs.listar(carpeta)) {
          if (n.tipo === 'carpeta' && (mods.some((m) => m.startsWith('/a')) || !(n.attrs.h || n.attrs.s))) {
            listarCarpeta(hijo(ruta, n.nombre), n);
          }
        }
      }
    };

    listarCarpeta(base, ctx.vfs.buscar(base) as Carpeta);

    if (secciones === 0) {
      if (!desnudo) {
        ctx.stdout.linea();
        ctx.stdout.linea(` Directorio de ${formatearRuta(base)}`);
        ctx.stdout.linea();
      }
      return ctx.error('ARCHIVO_NO_ENCONTRADO', MSG.noEncontradoArchivo);
    }
    if (recursivo && !desnudo) {
      ctx.stdout.linea();
      ctx.stdout.linea('     Total de archivos en la lista:');
      ctx.stdout.linea(resumenFicheros(totalFicheros, totalBytes));
      ctx.stdout.linea(resumenDirs(totalDirs, vol.bytesLibres));
    }
  },
};
