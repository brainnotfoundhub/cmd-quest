// findstr (misión 13): busca textos o patrones en ficheros o en la entrada.
// Capturado en Windows 11 es-ES (tests/golden/windows/m13) salvo lo marcado [Sin captura].
//
// Como en Windows: varias palabras separadas por espacios = cualquiera de ellas (O), salvo
// con /c:"frase". Por defecto las palabras son expresiones regulares de findstr
// (. * ^ $ [abc] [a-z] [^abc] \< \> y \ para escapar); /l las toma literales.

import { MSG } from '../i18n/es-ES';
import { rutaPadre } from '../path/rutas';
import type { ComandoInterno, ContextoOrden } from '../shell/tipos';
import { crearComodin, tieneComodin } from '../vfs/nombres';
import type { Fichero } from '../vfs/tipos';

/** Pasa una expresión de findstr a RegExp de JavaScript. `null` si no es válida. */
export function regexFindstr(patron: string, opciones: { literal: boolean; mayusculas: boolean; principio: boolean; fin: boolean; exacta: boolean }): RegExp | null {
  let js = '';
  if (opciones.literal) {
    js = patron.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  } else {
    for (let i = 0; i < patron.length; i++) {
      const c = patron[i];
      if (c === '\\') {
        const sig = patron[i + 1];
        if (sig === '<') js += '(?<![A-Za-z0-9_ÁÉÍÓÚÜÑáéíóúüñ])';
        else if (sig === '>') js += '(?![A-Za-z0-9_ÁÉÍÓÚÜÑáéíóúüñ])';
        else if (sig !== undefined) js += sig.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
        i++;
      } else if (c === '[') {
        const fin = patron.indexOf(']', i + 2);
        if (fin < 0) return null;
        js += '[' + patron.slice(i + 1, fin).replace(/\\/g, '\\\\') + ']';
        i = fin;
      } else if (c === '.' || c === '*') js += c;
      else if (c === '^') js += i === 0 ? '^' : '\\^';
      else if (c === '$') js += i === patron.length - 1 ? '$' : '\\$';
      else js += c.replace(/[+?{}()|/]/g, '\\$&');
    }
  }
  if (opciones.exacta) js = `^(?:${js})$`;
  else {
    if (opciones.principio && !js.startsWith('^')) js = '^' + js;
    if (opciones.fin && !js.endsWith('$')) js += '$';
  }
  try {
    return new RegExp(js, opciones.mayusculas ? 'u' : 'iu');
  } catch {
    return null;
  }
}

/** Separa el texto en argumentos, respetando comillas y `/c:"frase con espacios"`. */
function trocear(texto: string): string[] {
  const out: string[] = [];
  const re = /\/[cCgGfFdDaA]:"[^"]*"|"[^"]*"|\S+/g;
  for (const m of texto.match(re) ?? []) out.push(m);
  return out;
}

const sinComillas = (t: string) => (t.startsWith('"') && t.endsWith('"') && t.length >= 2 ? t.slice(1, -1) : t);

export const findstr: ComandoInterno = {
  nombres: ['findstr'],
  async ejecutar(ctx) {
    const args = trocear(ctx.resto);
    const mods = new Set<string>();
    const frases: string[] = [];
    const resto: string[] = [];
    for (const a of args) {
      const c = /^\/c:"?(.*?)"?$/i.exec(a);
      if (c) {
        frases.push(c[1]);
        continue;
      }
      if (/^\/[a-z]+$/i.test(a) && resto.length === 0) {
        for (const l of a.slice(1).toLowerCase()) mods.add(l);
        continue;
      }
      if (/^\/[a-z]:/i.test(a)) {
        return ctx.aviso('NO_SOPORTADO', MSG.noSoportado(`La opción ${a.slice(0, 3)} de findstr`));
      }
      resto.push(a);
    }
    for (const m of mods) {
      if (!'invbelrxms'.includes(m)) {
        ctx.stderr.linea(`FINDSTR: se omitirá /${m.toUpperCase()}.`); // [Sin captura]
        mods.delete(m);
      }
    }

    // Lo que se busca: /c:"..." o la primera palabra (que puede llevar varias separadas por espacios).
    let patrones: string[];
    let ficheros: string[];
    if (frases.length > 0) {
      patrones = frases;
      ficheros = resto.map(sinComillas);
    } else {
      if (resto.length === 0) {
        ctx.error('SINTAXIS', 'FINDSTR: error en la línea de comandos');
        return ctx.codigoSalida(2);
      }
      patrones = sinComillas(resto[0]).split(/\s+/).filter((p) => p !== '');
      ficheros = resto.slice(1).map(sinComillas);
    }
    if (patrones.length === 0) {
      ctx.error('SINTAXIS', 'FINDSTR: error en la línea de comandos');
      return ctx.codigoSalida(2);
    }
    // Con /c: la frase es literal salvo /r; sin /c:, regular salvo /l.
    const literal = frases.length > 0 ? !mods.has('r') : mods.has('l');
    const regs: RegExp[] = [];
    for (const p of patrones) {
      const r = regexFindstr(p, {
        literal,
        mayusculas: !mods.has('i'),
        principio: mods.has('b'),
        fin: mods.has('e'),
        exacta: mods.has('x'),
      });
      if (!r) {
        ctx.error('SINTAXIS', 'FINDSTR: expresión regular incorrecta.'); // [Sin captura]
        return ctx.codigoSalida(2);
      }
      regs.push(r);
    }
    const coincide = (l: string) => regs.some((r) => r.test(l)) !== mods.has('v');
    const numerar = mods.has('n');
    const soloNombres = mods.has('m');
    let alguna = false;

    const procesar = (texto: string, prefijo: string | null): void => {
      const ls = texto === '' ? [] : texto.replace(/\n$/, '').split('\n');
      for (let k = 0; k < ls.length; k++) {
        if (!coincide(ls[k])) continue;
        alguna = true;
        if (soloNombres && prefijo !== null) {
          ctx.stdout.linea(prefijo);
          return;
        }
        ctx.stdout.linea((prefijo !== null ? prefijo + ':' : '') + (numerar ? `${k + 1}:` : '') + ls[k]);
      }
    };

    if (ficheros.length === 0) {
      procesar(await ctx.stdin.leerTodo(), null);
      return ctx.codigoSalida(alguna ? 0 : 1);
    }

    // Ficheros, con comodines y /s (subcarpetas). Con más de uno, cada línea lleva su nombre.
    const lista: { mostrar: string; contenido: string }[] = [];
    let varios = ficheros.length > 1 || mods.has('s');
    for (const f of ficheros) {
      if (tieneComodin(f) || mods.has('s')) {
        varios = true;
        const encontrados = buscar(ctx, f, mods.has('s'));
        if (encontrados === null || encontrados.length === 0) {
          ctx.error('ARCHIVO_NO_ENCONTRADO', `FINDSTR: No se puede abrir ${f}`);
          continue;
        }
        lista.push(...encontrados);
        continue;
      }
      const r = ctx.resolver(f);
      const leido = r.ok ? ctx.vfs.leerFichero(r.ruta) : null;
      if (!leido || !leido.ok) {
        ctx.error('ARCHIVO_NO_ENCONTRADO', `FINDSTR: No se puede abrir ${f}`);
        continue;
      }
      lista.push({ mostrar: f, contenido: leido.valor });
    }
    for (const x of lista) procesar(x.contenido, varios || soloNombres ? x.mostrar : null);
    ctx.codigoSalida(alguna ? 0 : 1);
  },
};

/** Ficheros que cumplen el patrón en su carpeta (y en las subcarpetas con /s), con la ruta como se muestra. */
function buscar(ctx: ContextoOrden, escrito: string, subcarpetas: boolean): { mostrar: string; contenido: string }[] | null {
  const r = ctx.resolver(escrito);
  if (!r.ok) return null;
  const padre = rutaPadre(r.ruta);
  if (!padre || !ctx.vfs.esCarpeta(padre)) return null;
  const base = ctx.vfs.canonica(padre)!;
  const patron = crearComodin(r.ruta.partes[r.ruta.partes.length - 1]);
  const prefijo = escrito.includes('\\') ? escrito.slice(0, escrito.lastIndexOf('\\') + 1) : '';
  const out: { mostrar: string; contenido: string }[] = [];
  const recorrer = (partes: string[], rel: string) => {
    const nodo = ctx.vfs.buscar({ unidad: base.unidad, partes });
    if (!nodo || nodo.tipo !== 'carpeta') return;
    const hijos = ctx.vfs.listar(nodo).filter((n) => !n.attrs.h && !n.attrs.s);
    for (const n of hijos) {
      if (n.tipo === 'fichero' && patron(n.nombre)) out.push({ mostrar: prefijo + rel + n.nombre, contenido: (n as Fichero).contenido });
    }
    if (!subcarpetas) return;
    for (const n of hijos) if (n.tipo === 'carpeta') recorrer([...partes, n.nombre], rel + n.nombre + '\\');
  };
  recorrer(base.partes, '');
  return out;
}
