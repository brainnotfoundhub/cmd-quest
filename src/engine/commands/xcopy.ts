// xcopy (GDD 7.5). Capturado: lista de ficheros, pregunta F/D en tres líneas (solo F o D),
// pregunta de sobrescritura con ruta completa (también en un .bat), copia cíclica, /s /e /i /y.

import { MSG } from '../i18n/es-ES';
import { type RutaAbs, formatearRuta, quitarComillas, rutaPadre } from '../path/rutas';
import type { ComandoInterno } from '../shell/tipos';
import { crearComodin, tieneComodin } from '../vfs/nombres';
import type { Carpeta, Fichero } from '../vfs/tipos';
import { estaDentro, hijo, preguntarSiNoTodo, separarModificadores } from './comun';

interface Tarea {
  origen: RutaAbs;
  destino: RutaAbs;
  mostrar: string;
}

export const xcopy: ComandoInterno = {
  nombres: ['xcopy'],
  async ejecutar(ctx) {
    const { mods, resto } = separarModificadores(ctx.args);
    if (resto.length === 0 || resto.length > 2) return ctx.error('SINTAXIS', MSG.sintaxis);
    const s = mods.includes('/s') || mods.includes('/e');
    const e = mods.includes('/e');
    const i = mods.includes('/i');
    const y = mods.includes('/y') && !mods.includes('/-y');
    const [origenTxt, destinoTxt = '.'] = resto;
    const origenEscrito = quitarComillas(origenTxt);
    const destinoEscrito = quitarComillas(destinoTxt);
    const fin = (n: number) => ctx.stdout.linea(MSG.copiadosXcopy(n));

    const ro = ctx.resolver(origenTxt);
    if (!ro.ok) return ctx.error('NOMBRE_INVALIDO', MSG.nombreInvalido);
    const nodoOrigen = ctx.vfs.buscar(ro.ruta);
    const visible = (n: { attrs: { h: boolean; s: boolean } }) => !n.attrs.h && !n.attrs.s; // sin /h

    // Qué se copia
    let base: RutaAbs;
    let patron: (n: string) => boolean = () => true;
    let origenEsCarpeta = false;
    if (nodoOrigen?.tipo === 'carpeta' && !tieneComodin(origenTxt)) {
      base = ctx.vfs.canonica(ro.ruta)!;
      origenEsCarpeta = true;
    } else {
      const p = rutaPadre(ro.ruta);
      if (!p || !ctx.vfs.esCarpeta(p)) {
        ctx.error('ARCHIVO_NO_ENCONTRADO', MSG.noSeEncuentraArchivo(origenEscrito));
        return fin(0);
      }
      base = ctx.vfs.canonica(p)!;
      patron = crearComodin(ro.ruta.partes[ro.ruta.partes.length - 1]);
    }

    const rd = ctx.resolver(destinoTxt);
    if (!rd.ok) return ctx.error('NOMBRE_INVALIDO', MSG.nombreInvalido);
    if (origenEsCarpeta && estaDentro(rd.ruta, base)) {
      ctx.error('DESTINO_INVALIDO', MSG.copiaCiclica);
      return fin(0);
    }

    // Lista de ficheros y carpetas vacías (para /e)
    const tareas: { rel: string[]; f: Fichero }[] = [];
    const vacias: string[][] = [];
    const recorrer = (c: Carpeta, rel: string[], primera: boolean) => {
      const hijos = ctx.vfs.listar(c).filter(visible);
      const ficheros = hijos.filter((n): n is Fichero => n.tipo === 'fichero' && (!primera || origenEsCarpeta || patron(n.nombre)));
      const filtrados = primera && !origenEsCarpeta ? ficheros.filter((f) => patron(f.nombre)) : ficheros;
      for (const f of filtrados) tareas.push({ rel, f });
      if (!s) return;
      for (const sub of hijos.filter((n): n is Carpeta => n.tipo === 'carpeta')) {
        const antes = tareas.length;
        recorrer(sub, [...rel, sub.nombre], false);
        if (tareas.length === antes && e) vacias.push([...rel, sub.nombre]);
      }
    };
    recorrer(ctx.vfs.buscar(base) as Carpeta, [], true);

    if (tareas.length === 0 && vacias.length === 0) {
      ctx.error('ARCHIVO_NO_ENCONTRADO', MSG.noSeEncuentraArchivo(origenEscrito));
      return fin(0);
    }

    // ¿El destino es una carpeta?
    const nodoDestino = ctx.vfs.buscar(rd.ruta);
    let destinoCarpeta: boolean;
    if (nodoDestino) destinoCarpeta = nodoDestino.tipo === 'carpeta';
    else if (/\\$/.test(destinoEscrito)) destinoCarpeta = true;
    else if (i && (origenEsCarpeta || tareas.length > 1)) destinoCarpeta = true;
    else {
      for (;;) {
        const r = await ctx.preguntar(MSG.xcopyFD(destinoEscrito));
        if (r === null) return; // sin más entrada: se abandona
        const c = r.trim().toUpperCase();
        if (c === 'F' || c === 'D') {
          destinoCarpeta = c === 'D';
          break;
        }
      }
    }

    const destinoBase = rd.ruta;
    const plan: Tarea[] = tareas.map(({ rel, f }) => ({
      origen: hijo({ unidad: base.unidad, partes: [...base.partes, ...rel] }, f.nombre),
      destino: destinoCarpeta ? { unidad: destinoBase.unidad, partes: [...destinoBase.partes, ...rel, f.nombre] } : destinoBase,
      // Carpeta de origen: `Documentos\Fotos\foto1.jpg`. Un fichero suelto: `C:notas.txt` (capturado).
      mostrar: origenEsCarpeta
        ? [origenEscrito.replace(/\\$/, ''), ...rel, f.nombre].join('\\')
        : /^[A-Za-z]:/.test(origenEscrito)
          ? (origenEscrito.includes('\\') ? origenEscrito.slice(0, origenEscrito.lastIndexOf('\\') + 1) : origenEscrito.slice(0, 2)) + f.nombre
          : `${base.unidad}:${origenEscrito.includes('\\') ? origenEscrito.slice(0, origenEscrito.lastIndexOf('\\') + 1) : ''}${f.nombre}`,
    }));

    let copiados = 0;
    let todos = y;
    for (const t of plan) {
      const existente = ctx.vfs.buscar(t.destino);
      if (existente && !todos) {
        const completa = formatearRuta(ctx.vfs.canonica(t.destino) ?? t.destino);
        const r = await preguntarSiNoTodo(ctx, MSG.sobrescribirXcopy(completa));
        if (r === 'N') continue;
        if (r === 'T') todos = true;
      }
      const padre = rutaPadre(t.destino)!;
      if (!ctx.vfs.esCarpeta(padre)) ctx.vfs.crearCarpeta(padre, true);
      ctx.stdout.linea(t.mostrar);
      const res = ctx.vfs.copiarFichero(t.origen, t.destino);
      if (!res.ok) {
        ctx.error('ACCESO_DENEGADO', MSG.accesoDenegado);
        continue;
      }
      copiados++;
    }
    if (destinoCarpeta) {
      if (!ctx.vfs.esCarpeta(destinoBase)) ctx.vfs.crearCarpeta(destinoBase, true);
      for (const v of vacias) ctx.vfs.crearCarpeta({ unidad: destinoBase.unidad, partes: [...destinoBase.partes, ...v] }, true);
    }
    fin(copiados);
  },
};
