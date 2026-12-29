// La pantalla proyectada y el panel van a la par: son dos ventanas del mismo navegador y se avisan
// por un BroadcastChannel. No pasa por Firestore: funciona sin red y no gasta lecturas.

import { useCallback, useEffect, useRef, useState } from 'react';
import { type Posicion, ajustar } from '../../game/transparencias';

type Quien = 'pantalla' | 'panel';
type Mensaje = { t: 'hola' | 'adios'; de: Quien } | { t: 'estado'; de: Quien; pos: Posicion };

/** Cada versión publicada (main, dev, gamificación…) comparte dominio: cada una con su canal. */
const CANAL = `cmdq-transparencias:${import.meta.env.BASE_URL}`;

export function useSincronia(yo: Quien, inicial: Posicion) {
  const [pos, setPos] = useState(() => ajustar(inicial));
  const [pantallaAbierta, setPantallaAbierta] = useState(false);
  const ultima = useRef(pos);
  const canal = useRef<BroadcastChannel | null>(null);

  const guardar = useCallback((p: Posicion) => {
    ultima.current = p;
    setPos(p);
  }, []);

  useEffect(() => {
    const c = new BroadcastChannel(CANAL);
    canal.current = c;
    const decir = (m: Mensaje) => c.postMessage(m);
    c.onmessage = ({ data }: MessageEvent<Mensaje>) => {
      if (data.de === yo) return;
      if (yo === 'panel') setPantallaAbierta(data.t !== 'adios');
      if (data.t === 'estado') guardar(ajustar(data.pos));
      // Quien llega pregunta por dónde va la explicación; quien ya estaba, contesta.
      else if (data.t === 'hola') decir({ t: 'estado', de: yo, pos: ultima.current });
    };
    decir({ t: 'hola', de: yo });
    const irse = () => decir({ t: 'adios', de: yo });
    window.addEventListener('pagehide', irse);
    return () => {
      window.removeEventListener('pagehide', irse);
      irse();
      c.close();
      canal.current = null;
    };
  }, [yo, guardar]);

  const mover = useCallback(
    (cambio: (p: Posicion) => Posicion) => {
      const p = ajustar(cambio(ultima.current));
      guardar(p);
      canal.current?.postMessage({ t: 'estado', de: yo, pos: p } satisfies Mensaje);
    },
    [yo, guardar],
  );

  return { pos, mover, pantallaAbierta };
}
