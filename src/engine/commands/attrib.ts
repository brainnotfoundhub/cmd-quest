// attrib (GDD 7.5). Columnas fijas capturadas: A en la 1, S en la 4, H en la 5, R en la 6
// y la ruta completa desde la 22.

import { MSG } from '../i18n/es-ES';
import { type RutaAbs, formatearRuta, quitarComillas, rutaPadre } from '../path/rutas';
import type { ComandoInterno } from '../shell/tipos';
import { crearComodin } from '../vfs/nombres';
import type { Attrs, Carpeta, Fichero } from '../vfs/tipos';
import { hijo } from './comun';

function lineaAttrib(a: Attrs, ruta: string): string {
  return `${a.a ? 'A' : ' '}  ${a.s ? 'S' : ' '}${a.h ? 'H' : ' '}${a.r ? 'R' : ' '}`.padEnd(21) + ruta;
}

export const attrib: ComandoInterno = {
  nombres: ['attrib'],
  ejecutar(ctx) {
    const cambios: Partial<Attrs> = {};
    let recursivo = false;
    let rutaTxt: string | undefined;
    for (const a of ctx.args) {
      const m = /^([+-])([rahs])$/i.exec(a);
      if (m) {
        cambios[m[2].toLowerCase() as keyof Attrs] = m[1] === '+';
        continue;
      }
      if (a.toLowerCase() === '/s') {
        recursivo = true;
        continue;
      }
      if (a.startsWith('/')) continue; // /d, /l: sin efecto en el simulador
      if (rutaTxt !== undefined) return ctx.error('SINTAXIS', MSG.sintaxis);
      rutaTxt = a;
    }

    const r = ctx.resolver(rutaTxt ?? '*');
    if (!r.ok) return ctx.error('NOMBRE_INVALIDO', MSG.nombreInvalido);
    const nodo = ctx.vfs.buscar(r.ruta);
    let carpeta: RutaAbs;
    let patron: string;
    if (nodo?.tipo === 'carpeta' && !recursivo) {
      // `attrib carpeta`: actúa sobre la propia carpeta.
      carpeta = rutaPadre(r.ruta)!;
      patron = nodo.nombre;
    } else {
      const p = rutaPadre(r.ruta);
      const np = p ? ctx.vfs.buscar(p) : null;
      if (!p || !np || np.tipo !== 'carpeta') {
        return ctx.error('RUTA_NO_ENCONTRADA', MSG.noSeEncuentraRuta(formatearRuta(r.ruta)));
      }
      carpeta = ctx.vfs.canonica(p)!;
      patron = r.ruta.partes[r.ruta.partes.length - 1];
    }
    const coincide = crearComodin(patron);
    const hayCambios = Object.keys(cambios).length > 0;
    let encontrados = 0;

    const procesar = (ruta: RutaAbs, n: Fichero | Carpeta) => {
      encontrados++;
      const completa = formatearRuta(ruta);
      if (!hayCambios) {
        ctx.stdout.linea(lineaAttrib(n.attrs, completa));
        return;
      }
      // Sin tocar S o H no se pueden cambiar otros atributos de un fichero de sistema u oculto (capturado).
      if (n.attrs.s && cambios.s === undefined) return ctx.error('ACCESO_DENEGADO', MSG.attribSistema(completa));
      if (n.attrs.h && cambios.h === undefined) return ctx.error('ACCESO_DENEGADO', MSG.attribOculto(completa));
      ctx.vfs.ponerAttrs(ruta, cambios);
    };

    const recorrer = (ruta: RutaAbs) => {
      const c = ctx.vfs.buscar(ruta) as Carpeta;
      for (const n of ctx.vfs.listar(c)) {
        const rn = hijo(ruta, n.nombre);
        if (n.tipo === 'fichero' && coincide(n.nombre)) procesar(rn, n);
        else if (n.tipo === 'carpeta') {
          if (nodo?.tipo === 'carpeta' && !recursivo && coincide(n.nombre)) procesar(rn, n);
          if (recursivo) recorrer(rn);
        }
      }
    };
    recorrer(carpeta);

    if (encontrados === 0) ctx.error('ARCHIVO_NO_ENCONTRADO', MSG.noSeEncuentraArchivo(quitarComillas(rutaTxt ?? '*')));
  },
};
