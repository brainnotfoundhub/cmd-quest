// Filtros: more, sort, find (GDD 7.5). Capturado salvo lo marcado.

import { MSG } from '../i18n/es-ES';
import { quitarComillas } from '../path/rutas';
import type { ComandoInterno, ContextoOrden } from '../shell/tipos';
import { compararNtfs } from '../vfs/nombres';
import { separarModificadores } from './comun';

/** Lee un fichero de texto. `null` si no existe (ya ha escrito el error). */
function leer(ctx: ContextoOrden, texto: string): string | null {
  const r = ctx.resolver(texto);
  if (!r.ok) {
    ctx.error('NOMBRE_INVALIDO', MSG.nombreInvalido);
    return null;
  }
  const f = ctx.vfs.leerFichero(r.ruta);
  if (!f.ok) {
    if (f.error === 'ACCESO_DENEGADO') ctx.error('ACCESO_DENEGADO', MSG.accesoDenegado);
    else ctx.error('ARCHIVO_NO_ENCONTRADO', MSG.archivoNoEncontrado);
    return null;
  }
  return f.valor;
}

function lineas(texto: string): string[] {
  if (texto === '') return [];
  return texto.replace(/\n$/, '').split('\n');
}

export const more: ComandoInterno = {
  nombres: ['more'],
  async ejecutar(ctx) {
    const { resto } = separarModificadores(ctx.args);
    let texto: string;
    let desdeEntrada = false;
    if (resto.length > 0) {
      const t = leer(ctx, resto[0]);
      if (t === null) return;
      texto = t;
    } else {
      texto = await ctx.stdin.leerTodo();
      desdeEntrada = true;
    }
    const ls = lineas(texto);
    // Leyendo de la entrada, more añade una línea vacía al final (capturado con `type x | more`).
    if (desdeEntrada) ls.push('');
    if (!ctx.salidaAPantalla) {
      for (const l of ls) ctx.stdout.linea(l);
      return;
    }
    // Paginado: espacio = página, Enter = línea, q = salir.
    const pagina = Math.max(1, ctx.altoTerminal - 1);
    let i = 0;
    let limite = pagina;
    while (i < ls.length) {
      while (i < ls.length && i < limite) ctx.stdout.linea(ls[i++]);
      if (i >= ls.length) break;
      ctx.stdout.escribir(MSG.masPaginado);
      const tecla = ctx.teclado ? await ctx.teclado.leerTecla() : null;
      ctx.stdout.escribir('\r' + ' '.repeat(MSG.masPaginado.length) + '\r');
      if (tecla === null || tecla.toLowerCase() === 'q') return;
      limite = tecla === '\r' || tecla === '\n' ? i + 1 : i + pagina;
    }
  },
};

/** Orden de `sort`: sin distinguir mayúsculas (capturado: Ana, ana belen, carlos, Luis…). */
function compararSort(a: string, b: string): number {
  return compararNtfs(a, b);
}

export const sort: ComandoInterno = {
  nombres: ['sort'],
  async ejecutar(ctx) {
    const { mods, resto } = separarModificadores(ctx.args);
    const texto = resto.length > 0 ? leer(ctx, resto[0]) : await ctx.stdin.leerTodo();
    if (texto === null) return;
    const ls = lineas(texto).sort(compararSort);
    if (mods.includes('/r')) ls.reverse();
    for (const l of ls) ctx.stdout.linea(l);
  },
};

export const find: ComandoInterno = {
  nombres: ['find'],
  async ejecutar(ctx) {
    // La cadena debe ir entre comillas (capturado: "FIND: formato de parámetros incorrecto").
    const m = /^((?:\s*\/[a-zA-Z]+)*)\s*"([^"]*)"(.*)$/s.exec(ctx.resto);
    if (!m) return ctx.error('SINTAXIS', MSG.findFormato);
    const mods = (m[1].match(/\/[a-zA-Z]+/g) ?? []).map((x) => x.toLowerCase());
    const { mods: modsTras, resto: ficheros } = separarModificadores(
      m[3].trim() === '' ? [] : m[3].trim().match(/"[^"]*"|\S+/g)!.map(quitarComillas),
    );
    const todos = [...mods, ...modsTras];
    const i = todos.includes('/i');
    const c = todos.includes('/c');
    const n = todos.includes('/n');
    const v = todos.includes('/v');
    const buscado = i ? m[2].toLowerCase() : m[2];
    const coincide = (l: string) => (i ? l.toLowerCase() : l).includes(buscado) !== v;

    let alguna = false;
    const procesar = (texto: string, cabecera: string | null) => {
      const ls = lineas(texto);
      const encontradas = ls.map((l, k) => [k + 1, l] as const).filter(([, l]) => coincide(l));
      if (encontradas.length > 0) alguna = true;
      if (cabecera !== null) {
        ctx.stdout.linea();
        ctx.stdout.linea(c ? `${cabecera}: ${encontradas.length}` : cabecera);
      } else if (c) ctx.stdout.linea(String(encontradas.length));
      if (c) return;
      for (const [k, l] of encontradas) ctx.stdout.linea(n ? `[${k}]${l}` : l);
    };

    // ERRORLEVEL: 0 si encuentra alguna línea, 1 si no (también con un fichero que no existe).
    if (ficheros.length === 0) {
      procesar(await ctx.stdin.leerTodo(), null);
      ctx.codigoSalida(alguna ? 0 : 1);
      return;
    }
    for (const f of ficheros) {
      const r = ctx.resolver(f);
      const leido = r.ok ? ctx.vfs.leerFichero(r.ruta) : null;
      if (!leido || !leido.ok) {
        ctx.error('ARCHIVO_NO_ENCONTRADO', MSG.noSeEncuentraArchivo(f.toUpperCase()));
        continue;
      }
      procesar(leido.valor, `---------- ${f.toUpperCase()}`);
    }
    ctx.codigoSalida(alguna ? 0 : 1);
  },
};
