// Avisos de logro conseguido (GDD 4.1): abajo a la derecha, se van solos a los 5 s.

import { useEffect, useLayoutEffect, useRef } from 'react';
import { type AvisoLogro, useDatos } from './contexto';
import './Avisos.css';

const DURACION = 5000;

export function Avisos() {
  const { avisos, quitarAviso } = useDatos();
  return (
    <div className="avisos" role="status" aria-live="polite">
      {avisos.map((a) => (
        <Aviso key={a.clave} aviso={a} alCerrar={() => quitarAviso(a.clave)} />
      ))}
    </div>
  );
}

function Aviso({ aviso, alCerrar }: { aviso: AvisoLogro; alCerrar: () => void }) {
  const cerrar = useRef(alCerrar);
  useLayoutEffect(() => {
    cerrar.current = alCerrar;
  });
  // El temporizador empieza una sola vez, aunque el aviso se vuelva a pintar.
  useEffect(() => {
    const t = setTimeout(() => cerrar.current(), DURACION);
    return () => clearTimeout(t);
  }, []);
  return (
    <div className="aviso">
      <p className="aviso__titulo">Logro conseguido</p>
      <p className="aviso__nombre">{aviso.logro.nombre}</p>
      <p className="aviso__texto">{aviso.logro.descripcion}</p>
      <button type="button" className="aviso__cerrar" onClick={alCerrar} aria-label="Cerrar aviso">
        ×
      </button>
    </div>
  );
}
