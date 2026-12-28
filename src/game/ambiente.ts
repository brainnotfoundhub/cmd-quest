// Ambiente de la pantalla de misión: el color del marco dice cómo va el alumno. Solo cambia el color
// (ver `[data-ambiente]` en Mision.css); el texto del terminal y los botones siguen verdes.

import { RACHA_LOGRO } from './logros';

export type Ambiente = 'calma' | 'acierto' | 'racha' | 'error' | 'jefe' | 'rastreo-bajo' | 'rastreo-medio' | 'rastreo-alto';

export interface SituacionReto {
  superado: boolean;
  /** La última orden dio un error. */
  error: boolean;
  jefe: boolean;
  /** Retos seguidos a la primera, contando este si está superado. */
  racha: number;
  /** Nivel de rastreo, o `null` si la misión no lo tiene. */
  rastreo: number | null;
}

export function ambienteDeReto(s: SituacionReto): Ambiente {
  if (s.superado) return s.racha >= RACHA_LOGRO ? 'racha' : 'acierto';
  // Con rastreo, el color solo cuenta el rastreo: si no, un error y un jefe se confundirían con él.
  if (s.rastreo !== null) return s.rastreo === 0 ? 'calma' : s.rastreo <= 2 ? 'rastreo-bajo' : s.rastreo <= 4 ? 'rastreo-medio' : 'rastreo-alto';
  if (s.error) return 'error';
  return s.jefe ? 'jefe' : 'calma';
}
