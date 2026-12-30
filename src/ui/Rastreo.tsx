// Rastreo de los agentes en pantalla: el indicador de la barra y las frases de Tanque.
// Lo comparten la pantalla de misión y la de los retos extra. Reglas en `src/game/rastreo.ts`.

import { useState } from 'react';
import { RASTREO_MAX } from '../game/rastreo';
import { Bocadillo } from './Bocadillo';
import { type Linea, PERSONAJES } from './nave/historia';

/** Una casilla llena por punto de rastreo. */
export function IndicadorRastreo({ nivel }: { nivel: number }) {
  return (
    <span className="rastreo" role="img" aria-label={`Rastreo: ${nivel} de ${RASTREO_MAX}`}>
      Rastreo
      <span className="rastreo__casillas">
        {Array.from({ length: RASTREO_MAX }, (_, i) => (
          <span key={i} className={i < nivel ? 'rastreo__casilla rastreo__casilla--llena' : 'rastreo__casilla'} />
        ))}
      </span>
    </span>
  );
}

/** Una frase de la tripulación encima de la consola, que queda bloqueada mientras habla. */
export function FraseTripulacion({
  id,
  linea,
  etiqueta,
  boton,
  alSeguir,
}: {
  /** Cambia en cada frase (vuelve a empezar el tecleo). */
  id: string;
  linea: Linea;
  etiqueta: string;
  boton: string;
  alSeguir: () => void;
}) {
  const [dicho, setDicho] = useState(false);
  const quien = PERSONAJES[linea.quien];
  return (
    <>
      <div className="bloqueo" aria-hidden="true">
        {dicho ? `🔒 Pulsa «${boton} ▸» para seguir` : `🔒 Escucha a ${quien.nombre}…`}
      </div>
      <Bocadillo key={id} id={id} etiqueta={etiqueta} texto={linea.texto} quien={quien} boton={boton} alSeguir={alSeguir} alTerminarDeHablar={setDicho} />
    </>
  );
}
