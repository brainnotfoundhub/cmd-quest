// Órdenes de los scripts (GDD 9): set, if, goto, call, for, pause, rem.
// Textos capturados en Windows 11 es-ES salvo lo marcado [Sin captura].

import { argumentosConComillas } from '../batch/marco';
import { MSG } from '../i18n/es-ES';
import { quitarComillas } from '../path/rutas';
import type { ComandoInterno, ContextoOrden } from '../shell/tipos';
import { tieneComodin } from '../vfs/nombres';
import { buscarCoincidencias, carpetaEscrita } from './comun';

const ESPACIO = /[ \t]/;

/** Lee una palabra (las comillas agrupan y se conservan). Devuelve la palabra y lo que sigue. */
function palabra(texto: string, opciones: { pararEnIgual?: boolean } = {}): { palabra: string; resto: string } {
  let i = 0;
  while (i < texto.length && ESPACIO.test(texto[i])) i++;
  const inicio = i;
  let comillas = false;
  while (i < texto.length) {
    const c = texto[i];
    if (c === '"') comillas = !comillas;
    else if (!comillas && ESPACIO.test(c)) break;
    else if (!comillas && opciones.pararEnIgual && c === '=' && texto[i + 1] === '=' && i > inicio) break;
    i++;
  }
  return { palabra: texto.slice(inicio, i), resto: texto.slice(i) };
}

/** Error de sintaxis de CMD: dentro de un .bat termina el script (capturado con `if`). */
function errorSintaxis(ctx: ContextoOrden, mensaje: string): void {
  ctx.error('SINTAXIS', mensaje);
  ctx.lote?.terminar('todo');
}

// ------------------------------------------------------------------ set

export const set: ComandoInterno = {
  nombres: ['set'],
  conservaNivel: true,
  async ejecutar(ctx) {
    const entorno = ctx.estado.entorno;
    let texto = ctx.resto.replace(/^[ \t]+/, '');

    const opcion = /^\/([a-z])(?=[ \t"]|$)/i.exec(texto);
    if (opcion) {
      const letra = opcion[1].toLowerCase();
      if (letra !== 'p') return ctx.aviso('FUERA_DE_AULA', MSG.fueraDeAula(`set /${letra}`));
      // set /p nombre=Pregunta: lo que va tras = es el texto de la pregunta (GDD 9.3).
      texto = texto.slice(2).replace(/^[ \t]+/, '');
      const dentro = texto.startsWith('"') ? texto.slice(1, texto.lastIndexOf('"') > 0 ? texto.lastIndexOf('"') : undefined) : texto;
      const igual = dentro.indexOf('=');
      if (igual <= 0) return errorSintaxis(ctx, MSG.sintaxis);
      ctx.stdout.escribir(dentro.slice(igual + 1));
      const respuesta = await ctx.stdin.leerLinea();
      // Solo Enter: la variable conserva su valor.
      if (respuesta !== null && respuesta !== '') entorno.poner(dentro.slice(0, igual), respuesta);
      return;
    }

    if (texto === '') {
      for (const v of entorno.lista()) ctx.stdout.linea(`${v.nombre}=${v.valor}`);
      return;
    }
    // set "x=valor": las comillas exteriores no forman parte del valor.
    if (texto.startsWith('"')) {
      const fin = texto.lastIndexOf('"');
      texto = fin > 0 ? texto.slice(1, fin) : texto.slice(1);
    }
    const igual = texto.indexOf('=');
    if (igual < 0) {
      // set x: muestra las variables que empiezan por x. El nombre conserva su espacio final.
      const prefijo = texto.toLowerCase();
      const encontradas = entorno.lista().filter((v) => v.nombre.toLowerCase().startsWith(prefijo));
      if (encontradas.length === 0) return ctx.error('VARIABLE_NO_DEFINIDA', MSG.variableNoDefinida(texto));
      for (const v of encontradas) ctx.stdout.linea(`${v.nombre}=${v.valor}`);
      return;
    }
    if (igual === 0) return errorSintaxis(ctx, MSG.sintaxis);
    // `set x =1` crea la variable "x " (con espacio): es lo que hace CMD.
    entorno.poner(texto.slice(0, igual), texto.slice(igual + 1));
  },
};

// ------------------------------------------------------------------ if

const COMPARADORES = new Set(['equ', 'neq', 'lss', 'leq', 'gtr', 'geq']);

export const si: ComandoInterno = {
  nombres: ['if'],
  contenedor: true,
  async ejecutar(ctx) {
    let texto = ctx.resto;
    let mayusculas = true;
    let negar = false;
    for (;;) {
      const p = palabra(texto);
      const w = p.palabra.toLowerCase();
      if (w === '/i' && mayusculas) mayusculas = false;
      else if (w === 'not' && !negar) negar = true;
      else break;
      texto = p.resto;
    }

    const primera = palabra(texto);
    const clave = primera.palabra.toLowerCase();
    if (clave === 'defined' || clave === 'cmdextversion') {
      return ctx.aviso('FUERA_DE_AULA', MSG.fueraDeAula(`if ${clave}`));
    }

    let cumple: boolean;
    let orden: string;
    if (clave === 'errorlevel') {
      // `if errorlevel 1` = "ERRORLEVEL es 1 o más" (GDD 9.9).
      const estado = ctx.permitido('errorlevel');
      if (estado.tipo === 'noAprendido') {
        return ctx.aviso('NO_APRENDIDO', MSG.noAprendido('if errorlevel', estado.mision));
      }
      const n = palabra(primera.resto);
      if (!/^-?\d+$/.test(n.palabra)) return errorSintaxis(ctx, n.palabra === '' ? MSG.sintaxis : MSG.noSeEsperaba(n.palabra));
      cumple = ctx.estado.nivelError >= parseInt(n.palabra, 10);
      orden = n.resto;
    } else if (clave === 'exist') {
      const ruta = palabra(primera.resto);
      if (ruta.palabra === '') return errorSintaxis(ctx, MSG.sintaxis);
      cumple = existe(ctx, ruta.palabra);
      orden = ruta.resto;
    } else {
      // "a"=="b". Con la variable vacía y sin comillas (`if ==1 echo uno`) CMD toma `==1` como
      // primer término y se queja de la palabra siguiente (capturado).
      const izq = palabra(texto, { pararEnIgual: true });
      if (izq.palabra === '') return errorSintaxis(ctx, MSG.sintaxis);
      let resto = izq.resto.replace(/^[ \t]+/, '');
      if (!resto.startsWith('==')) {
        const sig = palabra(resto);
        const comparador = sig.palabra.toLowerCase();
        if (!COMPARADORES.has(comparador)) {
          return errorSintaxis(ctx, sig.palabra === '' ? MSG.sintaxis : MSG.noSeEsperaba(sig.palabra));
        }
        const der = palabra(sig.resto);
        if (der.palabra === '') return errorSintaxis(ctx, MSG.sintaxis);
        cumple = comparar(izq.palabra, der.palabra, comparador, mayusculas);
        orden = der.resto;
      } else {
        resto = resto.slice(2);
        const der = palabra(resto);
        if (der.palabra === '') return errorSintaxis(ctx, MSG.sintaxis);
        cumple = mayusculas ? izq.palabra === der.palabra : izq.palabra.toLowerCase() === der.palabra.toLowerCase();
        orden = der.resto;
      }
    }
    orden = orden.replace(/^[ \t]+/, '');
    if (orden === '') return errorSintaxis(ctx, MSG.sintaxis);
    if (cumple !== negar) await ctx.ejecutar(orden);
  },
};

/** `equ`, `neq`, `lss`, `leq`, `gtr`, `geq`: con dos números compara números; si no, textos. */
function comparar(a: string, b: string, op: string, mayusculas: boolean): boolean {
  const numero = /^-?\d+$/;
  let d: number;
  if (numero.test(a) && numero.test(b)) d = parseInt(a, 10) - parseInt(b, 10);
  else {
    const x = mayusculas ? a : a.toLowerCase();
    const y = mayusculas ? b : b.toLowerCase();
    d = x < y ? -1 : x > y ? 1 : 0;
  }
  switch (op) {
    case 'equ': return d === 0;
    case 'neq': return d !== 0;
    case 'lss': return d < 0;
    case 'leq': return d <= 0;
    case 'gtr': return d > 0;
    default: return d >= 0;
  }
}

function existe(ctx: ContextoOrden, escrito: string): boolean {
  if (tieneComodin(escrito)) {
    const c = buscarCoincidencias(ctx, escrito, { ocultos: true });
    return typeof c !== 'string' && c.nodos.length > 0;
  }
  const r = ctx.resolver(quitarComillas(escrito));
  return r.ok && ctx.vfs.buscar(r.ruta) !== null && ctx.vfs.buscar(r.ruta) !== undefined;
}

// ------------------------------------------------------------------ goto

export const goto: ComandoInterno = {
  nombres: ['goto'],
  conservaNivel: true,
  ejecutar(ctx) {
    const etiqueta = palabra(ctx.resto).palabra.replace(/^:/, '');
    if (!ctx.lote) return ctx.aviso('NO_SOPORTADO', MSG.soloEnBatch('goto'));
    if (etiqueta === '') return errorSintaxis(ctx, MSG.sintaxis);
    if (etiqueta.toLowerCase() === 'eof') {
      return ctx.aviso('NO_SOPORTADO', MSG.noSoportado("'goto :eof'")); // GDD 9.8
    }
    if (!ctx.lote.saltar(etiqueta)) {
      // El script termina (capturado).
      ctx.error('ETIQUETA_NO_ENCONTRADA', MSG.etiquetaNoEncontrada(etiqueta));
      ctx.lote.terminar('todo');
    }
  },
};

// ------------------------------------------------------------------ call

export const call: ComandoInterno = {
  nombres: ['call'],
  contenedor: true,
  async ejecutar(ctx) {
    const texto = ctx.resto.trim();
    if (texto === '') return;
    if (texto.startsWith(':')) {
      if (!ctx.lote) return ctx.aviso('NO_SOPORTADO', MSG.soloEnBatch('call :etiqueta'));
      const p = palabra(texto);
      const etiqueta = p.palabra;
      if (etiqueta.toLowerCase() === ':eof') return ctx.aviso('NO_SOPORTADO', MSG.noSoportado("'call :eof'"));
      // Con call el script sigue tras el error (capturado).
      if (!(await ctx.lote.llamarEtiqueta(etiqueta, argumentosConComillas(p.resto)))) {
        ctx.error('ETIQUETA_NO_ENCONTRADA', MSG.etiquetaNoEncontrada(etiqueta.slice(1)));
      }
      return;
    }
    await ctx.ejecutar(texto, { llamada: true });
  },
};

// ------------------------------------------------------------------ for

export const para: ComandoInterno = {
  nombres: ['for'],
  contenedor: true,
  async ejecutar(ctx) {
    const opcion = /^[ \t]*\/([a-z])/i.exec(ctx.resto);
    if (opcion) return ctx.aviso('FUERA_DE_AULA', MSG.fueraDeAula(`for /${opcion[1].toLowerCase()}`));

    const variable = palabra(ctx.resto);
    // En consola es %i; en un .bat se escribe %%i y al leer la línea queda %i (capturado).
    if (!/^%[A-Za-z]$/.test(variable.palabra)) {
      return errorSintaxis(ctx, variable.palabra === '' ? MSG.sintaxis : MSG.noSeEsperaba(variable.palabra));
    }
    const m = /^[ \t]+in[ \t]*\(([^)]*)\)[ \t]*do[ \t]+(.*)$/i.exec(variable.resto);
    if (!m) return errorSintaxis(ctx, MSG.sintaxis);
    const [, conjunto, orden] = m;
    if (orden.trim() === '') return errorSintaxis(ctx, MSG.sintaxis);

    const valores: string[] = [];
    for (const elemento of conjunto.split(/[ \t,;]+/).filter((e) => e !== '')) {
      if (!tieneComodin(elemento)) {
        valores.push(elemento);
        continue;
      }
      // Con comodines: los ficheros visibles que coinciden, con la carpeta tal como se escribió.
      const c = buscarCoincidencias(ctx, elemento);
      if (typeof c === 'string') continue;
      for (const n of c.nodos) if (n.tipo === 'fichero') valores.push(carpetaEscrita(elemento) + n.nombre);
    }

    const saltos = ctx.lote?.saltos ?? 0;
    for (const valor of valores) {
      if (ctx.senal?.aborted) return;
      if (ctx.lote && (!ctx.lote.activo() || ctx.lote.saltos !== saltos)) return; // un goto sale del for
      // La variable distingue mayúsculas: %i no es %I.
      await ctx.ejecutar(orden.split(variable.palabra).join(valor), { eco: true });
    }
  },
};

// ------------------------------------------------------------------ pause y rem

export const pause: ComandoInterno = {
  nombres: ['pause'],
  conservaNivel: true,
  async ejecutar(ctx) {
    ctx.stdout.escribir(MSG.pausa);
    await ctx.stdin.leerTecla();
    ctx.stdout.escribir('\n');
  },
};

export const rem: ComandoInterno = {
  nombres: ['rem'],
  conservaNivel: true,
  ejecutar() {
    // Comentario: no hace nada.
  },
};
