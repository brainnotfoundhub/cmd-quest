// Ambiente de la pantalla de misión: el color del marco dice cómo va el alumno. Solo cambia el color
// (ver `[data-ambiente]` en Mision.css); el texto del terminal y los botones siguen verdes.

import { RACHA_LOGRO } from './logros';
import { RASTREO_MAX } from './rastreo';

export type Ambiente = 'calma' | 'acierto' | 'racha' | 'error' | 'jefe' | 'rastreo-bajo' | 'rastreo-medio' | 'rastreo-alto';

export interface SituacionReto {
  superado: boolean;
  jefe: boolean;
  /** Retos seguidos a la primera, contando este si está superado. */
  racha: number;
  /** Nivel de rastreo. */
  rastreo: number;
}

export function ambienteDeReto(s: SituacionReto): Ambiente {
  if (s.superado) return s.racha >= RACHA_LOGRO ? 'racha' : 'acierto';
  if (s.rastreo >= RASTREO_MAX - 1) return 'rastreo-alto';
  if (s.rastreo >= 3) return 'rastreo-medio';
  // El jefe empieza ya en naranja: con poco rastreo no baja a ámbar.
  if (s.jefe) return 'jefe';
  return s.rastreo > 0 ? 'rastreo-bajo' : 'calma';
}
