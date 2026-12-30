// Estilo «La nave»: quién de la tripulación acompaña cada misión. Solo ambientación: no cambia
// reglas ni contenido de las misiones.

import { HISTORIA, PERSONAJES } from './historia';

/** Contacto de cada misión: quien la presenta en su escena (si no hay escena, Tanque). */
export const contactoDe = (numero: number) => {
  const l = HISTORIA[numero]?.inicio;
  return PERSONAJES[l?.[l.length - 1]?.quien ?? 'tanque'].nombre;
};
