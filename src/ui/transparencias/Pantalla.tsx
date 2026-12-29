// Pantalla para el proyector: solo la transparencia, sin notas. Se maneja con el teclado, con un mando
// de presentaciones, con clics o desde el panel del profesor en la otra ventana.

import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { anterior, presentacionDe, siguiente } from '../../game/transparencias';
import { useDatos } from '../contexto';
import { useTitulo } from '../titulo';
import { Diapositiva } from './Diapositiva';
import { useSincronia } from './useSincronia';

const ADELANTE = new Set(['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter']);
const ATRAS = new Set(['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace']);

export function Pantalla() {
  const { sesion } = useDatos();
  const { mision } = useParams();
  if (sesion.t !== 'dentro' || sesion.usuario.rol !== 'profesor') {
    return (
      <main className="pagina">
        <p>Esta página es solo para el profesor.</p>
        <Link to="/">Volver al mapa</Link>
      </main>
    );
  }
  return <Proyeccion key={mision} mision={Number(mision)} />;
}

const pantallaCompleta = () => {
  if (document.fullscreenElement) void document.exitFullscreen();
  else void document.documentElement.requestFullscreen?.().catch(() => {});
};

function Proyeccion({ mision }: { mision: number }) {
  const { pos, mover } = useSincronia('pantalla', { mision, diapo: 0, paso: 0 });
  const p = presentacionDe(pos.mision)!;
  useTitulo(`Misión ${pos.mision} · Transparencias`);

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      if (ADELANTE.has(e.key)) mover(siguiente);
      else if (ATRAS.has(e.key)) mover(anterior);
      else if (e.key.toLowerCase() === 'f') pantallaCompleta();
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, [mover]);

  const [completa, setCompleta] = useState(false);
  useEffect(() => {
    const mirar = () => setCompleta(document.fullscreenElement !== null);
    document.addEventListener('fullscreenchange', mirar);
    return () => document.removeEventListener('fullscreenchange', mirar);
  }, []);

  // «Ahora tú» se queda puesta mientras juegan: que no se apague la pantalla.
  useEffect(() => {
    let vivo = true;
    let cierre: { release(): Promise<void> } | null = null;
    navigator.wakeLock
      ?.request('screen')
      .then((b) => {
        if (vivo) cierre = b;
        else void b.release();
      })
      .catch(() => {});
    return () => {
      vivo = false;
      void cierre?.release().catch(() => {});
    };
  }, []);

  return (
    <main className="transparencias" onClick={() => mover(siguiente)}>
      <Diapositiva key={`${pos.mision}-${pos.diapo}`} p={p} diapo={pos.diapo} paso={pos.paso} />
      {!completa && (
        <button
          type="button"
          className="boton boton--secundario transparencias__completa"
          onClick={(e) => {
            e.stopPropagation();
            e.currentTarget.blur();
            pantallaCompleta();
          }}
        >
          Pantalla completa (F)
        </button>
      )}
    </main>
  );
}
