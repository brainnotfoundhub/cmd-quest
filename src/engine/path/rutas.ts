// Rutas de Windows: análisis, resolución contra el directorio actual de cada unidad y formato.

export const LETRAS = ['C', 'D', 'E'] as const;
export type Letra = (typeof LETRAS)[number];

/** Ruta absoluta lógica: unidad + componentes (sin '.', '..' ni vacíos). */
export interface RutaAbs {
  unidad: Letra;
  partes: string[];
}

export type ErrorRuta = 'UNIDAD_NO_ENCONTRADA' | 'NOMBRE_INVALIDO';

export type ResultadoRuta = { ok: true; ruta: RutaAbs } | { ok: false; error: ErrorRuta };

export interface ContextoRutas {
  unidadActual: Letra;
  /** Directorio actual de cada unidad (CMD recuerda uno por unidad). */
  cwd(unidad: Letra): string[];
}

export function esLetra(x: string): x is Letra {
  return (LETRAS as readonly string[]).includes(x);
}

/** Quita todas las comillas dobles, como hace CMD con las rutas. */
export function quitarComillas(texto: string): string {
  return texto.replace(/"/g, '');
}

/**
 * Windows ignora los puntos y espacios finales de cada componente (`docs.` = `docs`).
 * '.' y '..' se conservan.
 */
function limpiarComponente(c: string): string {
  if (c === '.' || c === '..') return c;
  return c.replace(/[. ]+$/, '');
}

/** Resuelve `texto` (sin comillas) a una ruta absoluta. No comprueba que exista. */
export function resolverRuta(texto: string, ctx: ContextoRutas): ResultadoRuta {
  let resto = quitarComillas(texto);
  let unidad: Letra = ctx.unidadActual;
  let base: string[];

  const m = /^([A-Za-z]):/.exec(resto);
  if (m) {
    const letra = m[1].toUpperCase();
    if (!esLetra(letra)) return { ok: false, error: 'UNIDAD_NO_ENCONTRADA' };
    unidad = letra;
    resto = resto.slice(2);
  }
  if (resto.startsWith('\\\\')) return { ok: false, error: 'NOMBRE_INVALIDO' }; // UNC: fuera de alcance
  if (resto.startsWith('\\')) {
    base = [];
  } else {
    base = [...ctx.cwd(unidad)];
  }

  for (const bruto of resto.split('\\')) {
    const c = limpiarComponente(bruto);
    if (c === '' || c === '.') continue;
    if (c === '..') {
      base.pop(); // '..' en la raíz se queda en la raíz
      continue;
    }
    base.push(c);
  }
  return { ok: true, ruta: { unidad, partes: base } };
}

/** `C:\` o `C:\Users\Alumno`. */
export function formatearRuta(r: RutaAbs): string {
  return `${r.unidad}:\\${r.partes.join('\\')}`;
}

export function rutaPadre(r: RutaAbs): RutaAbs | null {
  if (r.partes.length === 0) return null;
  return { unidad: r.unidad, partes: r.partes.slice(0, -1) };
}

export function nombreFinal(r: RutaAbs): string {
  return r.partes[r.partes.length - 1] ?? '';
}

/** Analiza una ruta absoluta escrita (`C:\a\b`). Útil para escenarios y validadores. */
export function rutaAbsoluta(texto: string): RutaAbs {
  const r = resolverRuta(texto, { unidadActual: 'C', cwd: () => [] });
  if (!r.ok || !/^[A-Za-z]:\\/.test(texto)) throw new Error(`Ruta absoluta no válida: ${texto}`);
  return r.ruta;
}
