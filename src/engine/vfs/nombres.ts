// Reglas de nombres de Windows (GDD 7.3).

const CARACTERES_PROHIBIDOS = /[\\/:*?"<>|]/;
const RESERVADOS = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\..*)?$/i;

export function nombreValido(nombre: string): boolean {
  if (nombre === '' || nombre === '.' || nombre === '..') return false;
  if (CARACTERES_PROHIBIDOS.test(nombre)) return false;
  // eslint-disable-next-line no-control-regex
  if (/[\x00-\x1f]/.test(nombre)) return false;
  if (RESERVADOS.test(nombre)) return false;
  return true;
}

/** Clave interna de un nombre: sin distinguir mayúsculas. */
export function clave(nombre: string): string {
  return nombre.toLowerCase();
}

/**
 * Orden de NTFS: compara los nombres en mayúsculas por código de carácter.
 * Así `CAPTURAS_X` va antes que `CAPTURA_X.BAT` porque 'S' < '_' (capturas reales).
 */
export function compararNtfs(a: string, b: string): number {
  const x = a.toUpperCase();
  const y = b.toUpperCase();
  return x < y ? -1 : x > y ? 1 : 0;
}

/**
 * Comodines `*` y `?` sin distinguir mayúsculas. Simplificación [Decisión] (GDD 7.3):
 * `?` es exactamente un carácter y `*.*` coincide con todo, también sin extensión.
 */
export function crearComodin(patron: string): (nombre: string) => boolean {
  if (patron === '*.*' || patron === '*') return () => true;
  const re = new RegExp(
    '^' +
      patron
        .split('')
        .map((c) => (c === '*' ? '.*' : c === '?' ? '.' : c.replace(/[.+^${}()|[\]\\]/g, '\\$&')))
        .join('') +
      '$',
    'is',
  );
  return (nombre) => re.test(nombre);
}

export function tieneComodin(texto: string): boolean {
  return /[*?]/.test(texto);
}
