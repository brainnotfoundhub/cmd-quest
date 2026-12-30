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

/** Cómo se une un tramo con el anterior: `&` siempre, `&&` si fue bien, `||` si falló. */
export type Union = '&' | '&&' | '||';

export interface Tramo {
  /** `null` en el primer tramo. */
  union: Union | null;
  /** Órdenes separadas por `|`. */
  tuberia: Orden[];
}

export interface LineaAnalizada {
  /** La línea empezaba por `@` (solo tiene efecto en .bat). */
  arroba: boolean;
  /** Órdenes del primer tramo, separadas por `|`. Una línea vacía da una lista vacía. */
  tuberia: Orden[];
  /** Tramos unidos por `&`, `&&` o `||` (el primero es `tuberia`). */
  tramos: Tramo[];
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

  const tramos: Tramo[] = [];
  let tuberia: Orden[] = [];
  let union: Union | null = null;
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
    // Tras `if` y `for`, CMD toma el resto de la línea como parte de la orden, con sus `&&`, `|` y `>`
    // (`for %i in (a b) do ping %i > nul && echo %i`): se analiza cuando se ejecuta esa orden.
    if (tuberia.length === 0 && /[&|<>^]/.test(c) && /^[ \t]*(if|for)[ \t]+(?!\/\?)/i.test(cuerpo)) {
      const n = c === '^' ? 2 : 1;
      cuerpo += linea.slice(i, i + n);
      i += n;
      continue;
    }
    if (c === '^') {
      // Carácter de escape de CMD: el siguiente se toma literal.
      if (i + 1 < linea.length) cuerpo += linea[i + 1];
      i += 2;
      continue;
    }
    const operador: Union | null =
      c === '&' ? (linea[i + 1] === '&' ? '&&' : '&') : c === '|' && linea[i + 1] === '|' ? '||' : null;
    if (operador) {
      if (!cerrarOrden()) return { ok: false, error: { tipo: 'SINTAXIS' } };
      tramos.push({ union, tuberia });
      tuberia = [];
      union = operador;
      i += operador.length;
      continue;
    }
    if (c === '|') {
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
  if (!cerrarOrden() && (tuberia.length > 0 || union !== null)) return { ok: false, error: { tipo: 'SINTAXIS' } };
  if (tuberia.length > 0 || tramos.length === 0) tramos.push({ union, tuberia });
  return { ok: true, linea: { arroba, tuberia: tramos[0].tuberia, tramos } };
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
