// Parser de líneas de comando (GDD 7.4).
//
// Entrada: una línea ya expandida (%var%). Salida: una tubería de órdenes, cada una con su
// texto (sin las redirecciones, conservando los espacios, porque `echo hola > f` guarda
// "hola " con espacio final) y sus redirecciones.

export type TipoRedireccion = '>' | '>>' | '<';

export interface Redireccion {
  tipo: TipoRedireccion;
  /** Destino sin comillas. */
  destino: string;
}

export interface Orden {
  /** Texto de la orden sin redirecciones, tal como se escribió (comillas y `^` incluidos ya resueltos). */
  cuerpo: string;
  redirecciones: Redireccion[];
}

export interface LineaAnalizada {
  /** La línea empezaba por `@` (solo tiene efecto en .bat). */
  arroba: boolean;
  /** Órdenes separadas por `|`. Una línea vacía da una lista vacía. */
  tuberia: Orden[];
}

export type ErrorParser =
  | { tipo: 'SINTAXIS' }
  /** Algo que CMD admite pero el simulador no (aviso [Aula]). `que` describe el elemento. */
  | { tipo: 'NO_SOPORTADO'; que: string };

export type ResultadoParser = { ok: true; linea: LineaAnalizada } | { ok: false; error: ErrorParser };

const ESPACIO = /[ \t]/;

export function analizarLinea(linea: string): ResultadoParser {
  let i = 0;
  // Espacios y @ iniciales
  while (i < linea.length && ESPACIO.test(linea[i])) i++;
  let arroba = false;
  if (linea[i] === '@') {
    arroba = true;
    i++;
    while (i < linea.length && ESPACIO.test(linea[i])) i++;
  }
  if (linea[i] === '(') return { ok: false, error: { tipo: 'NO_SOPORTADO', que: 'Los bloques entre paréntesis' } };

  const tuberia: Orden[] = [];
  let cuerpo = '';
  let redirecciones: Redireccion[] = [];
  let comillas = false;

  const cerrarOrden = (): boolean => {
    if (cuerpo.trim() === '' && redirecciones.length === 0) return false;
    tuberia.push({ cuerpo, redirecciones });
    cuerpo = '';
    redirecciones = [];
    return true;
  };

  while (i < linea.length) {
    const c = linea[i];
    if (c === '"') {
      comillas = !comillas;
      cuerpo += c;
      i++;
      continue;
    }
    if (comillas) {
      cuerpo += c;
      i++;
      continue;
    }
    if (c === '^') {
      // Carácter de escape de CMD: el siguiente se toma literal.
      if (i + 1 < linea.length) cuerpo += linea[i + 1];
      i += 2;
      continue;
    }
    if (c === '&') {
      const que = linea[i + 1] === '&' ? "El operador '&&'" : "El operador '&'";
      return { ok: false, error: { tipo: 'NO_SOPORTADO', que } };
    }
    if (c === '|') {
      if (linea[i + 1] === '|') return { ok: false, error: { tipo: 'NO_SOPORTADO', que: "El operador '||'" } };
      if (!cerrarOrden()) return { ok: false, error: { tipo: 'SINTAXIS' } };
      i++;
      continue;
    }
    if (c === '>' || c === '<') {
      // `2>` (o `1>`) pegado a un separador: redirección de un flujo concreto.
      const prev = cuerpo[cuerpo.length - 1];
      const antes = cuerpo[cuerpo.length - 2];
      if ((prev === '2' || prev === '1') && (antes === undefined || ESPACIO.test(antes))) {
        if (prev === '2') return { ok: false, error: { tipo: 'NO_SOPORTADO', que: "La redirección '2>'" } };
        cuerpo = cuerpo.slice(0, -1); // '1>' = '>'
      }
      let tipo: TipoRedireccion = c;
      i++;
      if (c === '>' && linea[i] === '>') {
        tipo = '>>';
        i++;
      }
      if (linea[i] === '&') return { ok: false, error: { tipo: 'NO_SOPORTADO', que: "La redirección '>&'" } };
      while (i < linea.length && ESPACIO.test(linea[i])) i++;
      let destino = '';
      let enComillas = false;
      while (i < linea.length) {
        const d = linea[i];
        if (d === '"') {
          enComillas = !enComillas;
          i++;
          continue;
        }
        if (!enComillas && (ESPACIO.test(d) || d === '|' || d === '&' || d === '>' || d === '<')) break;
        destino += d;
        i++;
      }
      if (destino === '') return { ok: false, error: { tipo: 'SINTAXIS' } };
      redirecciones.push({ tipo, destino });
      continue;
    }
    cuerpo += c;
    i++;
  }
  if (!cerrarOrden() && tuberia.length > 0) return { ok: false, error: { tipo: 'SINTAXIS' } };
  return { ok: true, linea: { arroba, tuberia } };
}

/** Separa en argumentos por espacios respetando comillas. Quita las comillas. */
export function separarArgumentos(texto: string): string[] {
  const args: string[] = [];
  let actual = '';
  let hay = false;
  let comillas = false;
  for (const c of texto) {
    if (c === '"') {
      comillas = !comillas;
      hay = true;
      continue;
    }
    if (!comillas && /[ \t]/.test(c)) {
      if (hay) args.push(actual);
      actual = '';
      hay = false;
      continue;
    }
    actual += c;
    hay = true;
  }
  if (hay) args.push(actual);
  return args;
}

/**
 * Caracteres que terminan el nombre de una orden interna aunque no haya espacio:
 * `cd..`, `cd\`, `echo.`, `dir/b`.
 */
export const DELIMITADORES_NOMBRE = /[ \t.\\/:,;=+([\]]/;

/** Divide el cuerpo en el nombre de la orden (primer token) y el resto, sin tocar el resto. */
export function dividirNombre(cuerpo: string): { nombre: string; resto: string } {
  const sinEspacios = cuerpo.replace(/^[ \t]+/, '');
  let i = 0;
  let comillas = false;
  while (i < sinEspacios.length) {
    const c = sinEspacios[i];
    if (c === '"') comillas = !comillas;
    else if (!comillas && /[ \t]/.test(c)) break;
    i++;
  }
  return { nombre: sinEspacios.slice(0, i), resto: sinEspacios.slice(i) };
}
