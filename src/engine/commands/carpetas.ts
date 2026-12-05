// md / mkdir, rd / rmdir, tree (GDD 7.5).

import { MSG } from '../i18n/es-ES';
import { formatearRuta, quitarComillas } from '../path/rutas';
import type { ComandoInterno, ContextoOrden } from '../shell/tipos';
import type { Carpeta } from '../vfs/tipos';
import { estaDentro, preguntarSiNo, separarModificadores } from './comun';

export const md: ComandoInterno = {
  nombres: ['md', 'mkdir'],
  ejecutar(ctx) {
    if (ctx.args.length === 0) return ctx.error('SINTAXIS', MSG.sintaxis);
    for (const arg of ctx.args) {
      const r = ctx.resolver(arg);
      if (!r.ok) {
        // Sin salto de línea final: así lo escribe Windows (capturado).
        ctx.error('NOMBRE_INVALIDO', MSG.nombreInvalido);
        continue;
      }
      const res = ctx.vfs.crearCarpeta(r.ruta, true);
      if (res.ok) continue;
      if (res.error === 'YA_EXISTE') ctx.error('YA_EXISTE', MSG.yaExiste(quitarComillas(arg)));
      else if (res.error === 'NOMBRE_INVALIDO') {
        ctx.stderr.escribir(MSG.nombreInvalido);
        ctx.error('NOMBRE_INVALIDO', '');
      } else ctx.error('RUTA_NO_ENCONTRADA', MSG.rutaNoEncontrada);
    }
  },
};

export const rd: ComandoInterno = {
  nombres: ['rd', 'rmdir'],
  conservaNivel: true,
  async ejecutar(ctx) {
    const { mods, resto } = separarModificadores(ctx.args);
    const s = mods.includes('/s');
    const q = mods.includes('/q');
    if (resto.length === 0) return ctx.error('SINTAXIS', MSG.sintaxis);
    for (const arg of resto) {
      const r = ctx.resolver(arg);
      if (!r.ok) {
        ctx.error('NOMBRE_INVALIDO', MSG.nombreInvalido);
        continue;
      }
      const nodo = ctx.vfs.buscar(r.ruta);
      if (!nodo) {
        ctx.error('ARCHIVO_NO_ENCONTRADO', MSG.archivoNoEncontrado);
        continue;
      }
      if (nodo.tipo !== 'carpeta') {
        ctx.error('DIRECTORIO_NO_VALIDO', MSG.directorioNoValido); // [Sin captura]
        continue;
      }
      // [Sin captura] No se puede borrar la carpeta actual ni una que la contenga.
      if (estaDentro(ctx.estado.rutaActual(), r.ruta)) {
        ctx.error('ACCESO_DENEGADO', MSG.rdEnUso);
        continue;
      }
      if (nodo.hijos.size > 0 && !s) {
        ctx.error('DIR_NO_VACIO', MSG.dirNoVacio);
        continue;
      }
      if (s && !q) {
        // La ruta tal como se escribió (capturado).
        const seguro = await preguntarSiNo(ctx, MSG.estaSeguro(quitarComillas(arg)));
        if (!seguro) continue;
      }
      ctx.vfs.eliminar(r.ruta, true);
    }
  },
};

/** Dibujos de tree: en pantalla, redirigido (Windows los convierte) y con /a. Capturados. */
const DIBUJOS = {
  pantalla: { rama: '├───', ultima: '└───', linea: '│   ' },
  fichero: { rama: '+---', ultima: '+---', linea: '¦   ' },
  ascii: { rama: '+---', ultima: '\\---', linea: '|   ' },
};

export const tree: ComandoInterno = {
  nombres: ['tree'],
  ejecutar(ctx: ContextoOrden) {
    const { mods, resto } = separarModificadores(ctx.args);
    const conFicheros = mods.includes('/f');
    const d = mods.includes('/a') ? DIBUJOS.ascii : ctx.salidaAPantalla ? DIBUJOS.pantalla : DIBUJOS.fichero;
    const texto = resto[0];
    const r = ctx.resolver(texto ?? '.');
    if (!r.ok) return ctx.error('NOMBRE_INVALIDO', MSG.nombreInvalido);
    const vol = ctx.vfs.unidad(r.ruta.unidad);
    // [Sin captura] Sin etiqueta de volumen la primera línea no lleva "para el volumen".
    ctx.stdout.linea(vol.etiqueta ? `Listado de rutas de carpetas para el volumen ${vol.etiqueta}` : 'Listado de rutas de carpetas');
    ctx.stdout.linea(`El número de serie del volumen es ${vol.serie}`);
    ctx.stdout.linea(texto === undefined ? `${r.ruta.unidad}:.` : formatearRuta(r.ruta).toUpperCase());

    const nodo = ctx.vfs.buscar(r.ruta);
    if (!nodo || nodo.tipo !== 'carpeta') {
      ctx.stdout.linea(MSG.treeRutaNoValida(formatearRuta(r.ruta).slice(2).toUpperCase()));
      ctx.stdout.linea(MSG.treeSinSubcarpetas);
      ctx.error('RUTA_NO_ENCONTRADA', '');
      return;
    }

    const visibles = (c: Carpeta) => ctx.vfs.listar(c).filter((n) => !(n.attrs.h || n.attrs.s));
    let haySub = false;
    const dibujar = (c: Carpeta, prefijo: string) => {
      const hijos = visibles(c);
      const carpetas = hijos.filter((n): n is Carpeta => n.tipo === 'carpeta');
      if (conFicheros) {
        const ficheros = hijos.filter((n) => n.tipo === 'fichero');
        const guia = prefijo + (carpetas.length > 0 ? d.linea : '    ');
        for (const f of ficheros) ctx.stdout.linea(guia + f.nombre);
        if (ficheros.length > 0) ctx.stdout.linea(guia);
      }
      carpetas.forEach((sub, i) => {
        haySub = true;
        const ultima = i === carpetas.length - 1;
        ctx.stdout.linea(prefijo + (ultima ? d.ultima : d.rama) + sub.nombre);
        dibujar(sub, prefijo + (ultima ? '    ' : d.linea));
      });
    };
    dibujar(nodo, '');
    // [Sin captura] Carpeta sin subcarpetas.
    if (!haySub) ctx.stdout.linea(MSG.treeSinSubcarpetas);
  },
};
