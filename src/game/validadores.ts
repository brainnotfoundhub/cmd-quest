// Motor de validadores (GDD 10). Se valida el resultado, no el texto exacto del comando.
//
// Cada orden que ejecuta el alumno se anota como un `EventoOrden`. Los validadores de
// historia (`ran`, `out`, `cwd`, `prompt`) buscan en esos eventos; los de estado (`fs`,
// `script`) miran el sistema de ficheros actual. `seq` exige que cada objetivo se cumpla
// después del anterior; `all`, en cualquier orden.

import type { CasoScript, FsAssert, SeedNode, Validator } from '../content/missions/types';
import {
  type CodigoError,
  type Entrada,
  type Nodo,
  SalidaCapturada,
  Shell,
  type Vfs,
  deserializarVfs,
  formatoFecha,
  formatoHoraCorta,
  formatearRuta,
  rutaAbsoluta,
  rutaPadre,
  serializarVfs,
} from '../engine';

export interface EventoOrden {
  /** La línea tal como se escribió. */
  linea: string;
  /** Lo que salió en pantalla (stdout, stderr y avisos). */
  salida: string;
  codigos: CodigoError[];
  /** Directorio actual tras la orden (`C:\Users\Alumno`). */
  cwd: string;
  /** Prompt ya dibujado tras la orden (`Neo>`). */
  prompt: string;
  /** Formato del prompt tras la orden (`$P$G`). */
  formatoPrompt: string;
  /** Lo que marca el reloj del equipo tras la orden (`dd/mm/aaaa hh:mm`). */
  reloj?: string;
}

export interface Contexto {
  eventos: readonly EventoOrden[];
  vfs: Vfs;
}

export interface Objetivo {
  ok: boolean;
  /** Lo que ve el alumno en la lista de objetivos. */
  nombre?: string;
}

export interface ResultadoValidacion {
  ok: boolean;
  /** Objetivos parciales de un `all` o `seq` (GDD 10.4). Vacío en un validador simple. */
  objetivos: Objetivo[];
}

/** Reloj fijo de los validadores `script` (NOTAS_misiones: 04/12/2026 10:00). */
const RELOJ_SCRIPTS = { ahora: () => new Date(2026, 11, 4, 10, 0, 0) };

export async function validar(v: Validator, ctx: Contexto): Promise<ResultadoValidacion> {
  const objetivos: Objetivo[] = [];
  if (v.t === 'all') {
    for (const item of v.items) objetivos.push({ ok: (await momento(item, ctx, 0)) >= 0, nombre: item.nombre });
    return { ok: objetivos.every((o) => o.ok), objetivos };
  }
  if (v.t === 'seq') {
    let desde = 0;
    let roto = false;
    for (const item of v.items) {
      const m = roto ? -1 : await momento(item, ctx, esEstado(item) ? 0 : desde);
      if (m < 0) roto = true;
      else if (!esEstado(item)) desde = m + 1;
      objetivos.push({ ok: m >= 0, nombre: item.nombre });
    }
    return { ok: !roto, objetivos };
  }
  return { ok: (await momento(v, ctx, 0)) >= 0, objetivos };
}

/** Avance de un resultado: objetivos cumplidos (o 1 si está superado). Para contar fallos (GDD 6.3). */
export function avance(r: ResultadoValidacion): number {
  return r.objetivos.length ? r.objetivos.filter((o) => o.ok).length : r.ok ? 1 : 0;
}

/** Primer evento (desde `desde`) en el que se cumple el validador, o -1. */
async function momento(v: Validator, ctx: Contexto, desde: number): Promise<number> {
  const ev = ctx.eventos;
  const buscar = (f: (e: EventoOrden) => boolean) => {
    for (let i = desde; i < ev.length; i++) if (f(ev[i])) return i;
    return -1;
  };
  /** Validadores de estado: se cumplen "ahora", es decir, en el último evento. */
  const ahora = (ok: boolean) => (ok && ev.length > 0 ? Math.max(desde, ev.length - 1) : -1);

  switch (v.t) {
    case 'ran': {
      const re = new RegExp(v.patron, v.flags);
      const salida = v.salida === undefined ? null : new RegExp(v.salida, 'm');
      return buscar((e) => re.test(e.linea.trim()) && (v.en === undefined || mismaRuta(e.cwd, v.en)) && (salida === null || salida.test(e.salida)));
    }
    case 'reloj':
      return buscar((e) => {
        const [fecha, hora] = (e.reloj ?? '').split(' ');
        return (v.fecha === undefined || fecha === v.fecha) && (v.hora === undefined || hora === v.hora);
      });
    case 'cwd':
      if (v.ambito === 'ultimo') return ahora(ev.length > 0 && mismaRuta(ev[ev.length - 1].cwd, v.ruta));
      return buscar((e) => mismaRuta(e.cwd, v.ruta));
    case 'prompt':
      return buscar((e) => e.prompt === v.igual || e.formatoPrompt.toLowerCase() === v.igual.toLowerCase());
    case 'out': {
      const re = v.regex ? new RegExp(v.regex, `m${v.flags ?? ''}`) : null;
      const cumple = (e: EventoOrden) =>
        (v.contiene === undefined || e.salida.includes(v.contiene)) &&
        (re === null || re.test(e.salida)) &&
        (v.noContiene === undefined || !e.salida.includes(v.noContiene));
      if (v.ambito === 'ultimo') {
        const i = ev.length - 1;
        return i >= desde && cumple(ev[i]) ? i : -1;
      }
      return buscar(cumple);
    }
    case 'nunca': {
      const re = new RegExp(v.patron, v.flags);
      return ahora(!ev.some((e) => re.test(e.linea.trim())));
    }
    case 'fs':
      return ahora(v.asserts.every((a) => comprobarFs(ctx.vfs, a) === null));
    case 'script': {
      for (const caso of v.casos) if ((await probarCaso(ctx.vfs, v.ruta, caso)) !== null) return -1;
      return ahora(true);
    }
    case 'all': {
      let max = -1;
      for (const item of v.items) {
        const m = await momento(item, ctx, desde);
        if (m < 0) return -1;
        max = Math.max(max, m);
      }
      return max;
    }
    case 'seq': {
      let d = desde;
      let m = -1;
      for (const item of v.items) {
        const estado = esEstado(item);
        const mi = await momento(item, ctx, estado ? 0 : d);
        if (mi < 0) return -1;
        m = Math.max(m, mi);
        if (!estado) d = mi + 1;
      }
      return m;
    }
  }
}

/**
 * Validadores de estado (`fs`, `script`) y `nunca` (todo el historial): se miran ahora, no en un momento.
 * En un `seq` no ocupan posición: si no, un `out` posterior nunca podría ir "después".
 */
function esEstado(v: Validator): boolean {
  return v.t === 'fs' || v.t === 'script' || v.t === 'nunca';
}

function mismaRuta(a: string, b: string): boolean {
  const n = (x: string) => x.replace(/\\+$/, '').toLowerCase();
  return n(a) === n(b);
}

/** Lo que marca el reloj del equipo, para `EventoOrden.reloj`. */
export function marcaReloj(s: Shell): string {
  const ahora = s.reloj.ahora();
  return `${formatoFecha(ahora)} ${formatoHoraCorta(ahora)}`;
}

// ------------------------------------------------------------------ sistema de ficheros

/** Normalización de GDD 10.3: sin `\r`, sin espacios finales y sin líneas vacías al final. */
export function lineas(texto: string): string[] {
  const l = texto.replace(/\r/g, '').split('\n').map((x) => x.trimEnd());
  while (l.length && l[l.length - 1] === '') l.pop();
  return l;
}

function buscar(vfs: Vfs, ruta: string): Nodo | undefined {
  return vfs.buscar(rutaAbsoluta(ruta)) ?? undefined;
}

/** `null` si se cumple; si no, una descripción del fallo (para los tests). */
export function comprobarFs(vfs: Vfs, a: FsAssert): string | null {
  if ('existe' in a) return buscar(vfs, a.existe) ? null : `No existe ${a.existe}`;
  if ('noExiste' in a) return buscar(vfs, a.noExiste) ? `Existe ${a.noExiste}` : null;
  if ('esCarpeta' in a) return buscar(vfs, a.esCarpeta)?.tipo === 'carpeta' ? null : `${a.esCarpeta} no es una carpeta`;
  if ('esFichero' in a) return buscar(vfs, a.esFichero)?.tipo === 'fichero' ? null : `${a.esFichero} no es un fichero`;
  if ('contenido' in a) {
    const n = buscar(vfs, a.contenido);
    if (n?.tipo !== 'fichero') return `${a.contenido} no es un fichero`;
    const c = n.contenido;
    if (a.igual !== undefined && lineas(c).join('\n') !== lineas(a.igual).join('\n')) return `${a.contenido}: contenido distinto`;
    if (a.contiene !== undefined && !c.includes(a.contiene)) return `${a.contenido}: no contiene ${a.contiene}`;
    if (a.lineas && lineas(c).join('\n') !== a.lineas.join('\n')) return `${a.contenido}: líneas distintas`;
    if (a.regex !== undefined && !new RegExp(a.regex, 'i').test(c)) return `${a.contenido}: no cumple ${a.regex}`;
    if (a.todasContienen !== undefined && !lineas(c).filter((x) => x !== '').every((x) => x.includes(a.todasContienen!))) {
      return `${a.contenido}: no todas las líneas contienen ${a.todasContienen}`;
    }
    return null;
  }
  if ('attrs' in a) {
    const n = buscar(vfs, a.attrs);
    if (!n) return `No existe ${a.attrs}`;
    for (const k of ['r', 'h', 'a', 's'] as const) {
      if (a[k] !== undefined && n.attrs[k] !== a[k]) return `${a.attrs}: atributo ${k.toUpperCase()} distinto`;
    }
    return null;
  }
  if ('arbolIgual' in a) {
    const n = buscar(vfs, a.arbolIgual);
    return n && arbolIgual(n, a.esperado) ? null : `${a.arbolIgual}: la estructura no coincide`;
  }
  return null;
}

/** Compara nombres y tipos (no contenidos). Un string o un objeto con `contenido` es un fichero. */
function arbolIgual(n: Nodo, esperado: SeedNode): boolean {
  const esFichero = typeof esperado === 'string' || 'contenido' in esperado || 'attrs' in esperado || 'exe' in esperado;
  if (esFichero) return n.tipo === 'fichero';
  if (n.tipo !== 'carpeta') return false;
  const hijos = esperado as Record<string, SeedNode>;
  const nombres = Object.keys(hijos);
  if (nombres.length !== n.hijos.size) return false;
  return nombres.every((nombre) => {
    const hijo = [...n.hijos.values()].find((h) => h.nombre.toLowerCase() === nombre.toLowerCase());
    return hijo !== undefined && arbolIgual(hijo, hijos[nombre]);
  });
}

// ------------------------------------------------------------------ scripts

/**
 * Ejecuta el .bat en una copia aislada del VFS con un caso (GDD 10.2), desde su carpeta y con
 * variables limpias. `null` si lo supera; si no, la salida obtenida.
 */
export async function probarCaso(vfs: Vfs, ruta: string, caso: CasoScript): Promise<string | null> {
  const nodo = buscar(vfs, ruta);
  if (nodo?.tipo !== 'fichero') return `No existe ${ruta}`;
  const copia = deserializarVfs(serializarVfs(vfs), { reloj: RELOJ_SCRIPTS });
  if (caso.fsAdicional) copia.aplicarSemilla(caso.fsAdicional);
  const abs = rutaAbsoluta(ruta);
  const shell = new Shell({
    vfs: copia,
    cwdInicial: formatearRuta(rutaPadre(abs) ?? abs),
    esperar: async () => {},
    maxPasosBatch: 20_000,
  });
  const entrada = [...(caso.stdin ?? [])];
  const teclado: Entrada = {
    leerLinea: async () => entrada.shift() ?? null,
    leerTecla: async () => entrada.shift() ?? null,
  };
  const salida = new SalidaCapturada();
  await shell.ejecutar([`"${formatearRuta(abs)}"`, ...(caso.args ?? [])].join(' '), {
    salida,
    teclado,
    guardarEnHistorial: false,
  });
  const obtenidas = lineas(salida.texto);
  let ok: boolean;
  if (caso.modo === 'igual') {
    ok = obtenidas.length === caso.salidaEsperada.length && obtenidas.every((l, i) => l === caso.salidaEsperada[i]);
  } else {
    // Cada texto esperado, como subcadena de alguna línea y en orden (NOTAS_misiones).
    let i = 0;
    for (const l of obtenidas) if (i < caso.salidaEsperada.length && l.includes(caso.salidaEsperada[i])) i++;
    ok = i === caso.salidaEsperada.length;
  }
  if (ok && caso.noContiene?.some((t) => salida.texto.includes(t))) ok = false;
  if (ok && caso.efectosFs?.some((a) => comprobarFs(copia, a) !== null)) ok = false;
  return ok ? null : salida.texto;
}
