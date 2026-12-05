// Preferencias del alumno en este navegador (GDD 18): `cmdq:{clave}:prefs`.

export interface Preferencias {
  /** Animación de subida de rango (GDD 19.3). */
  efectos: boolean;
}

const POR_DEFECTO: Preferencias = { efectos: true };

export function leerPreferencias(clave: string): Preferencias {
  try {
    return { ...POR_DEFECTO, ...(JSON.parse(localStorage.getItem(`cmdq:${clave}:prefs`) ?? '{}') as Partial<Preferencias>) };
  } catch {
    return POR_DEFECTO;
  }
}

export function guardarPreferencias(clave: string, p: Preferencias): void {
  try {
    localStorage.setItem(`cmdq:${clave}:prefs`, JSON.stringify(p));
  } catch {
    // Sin almacenamiento: se usan las de por defecto.
  }
}
