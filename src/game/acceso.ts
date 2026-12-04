// ¿Puede el alumno entrar en la misión n? (GDD 17.3)

import type { Progreso } from './progreso';

export type Acceso = 'ok' | 'profesor' | 'previa';

export function misionAccesible(n: number, desbloqueadoHasta: number, p: Progreso): Acceso {
  if (n > desbloqueadoHasta) return 'profesor';
  if (n > 1 && !p.misiones[`m${String(n - 1).padStart(2, '0')}`]?.completada) return 'previa';
  return 'ok';
}
