// La sala de Zion detrás de los textos del proyector. El 3D se descarga solo aquí.

import { useEffect, useRef } from 'react';
import type { Guion } from '../../game/alerta';
import { cargaSala } from './sala/carga';

/** De más a menos exigente: nitidez y parte del enjambre. Se baja si el equipo no llega. */
const NIVELES = [[1.5, 1], [1, 1], [0.75, 1], [0.6, 0.7], [0.45, 0.45]] as const;
/** Media por fotograma a partir de la cual se nota a tirones, y cuántos se miden. */
const LENTO_MS = 30;
const MUESTRA = 45;

export function FondoSala({ leer, inicio, duracion }: { leer: () => Guion & { ahora: number }; inicio: number; duracion: number }) {
  const caja = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = caja.current;
    if (!el) return;
    let vivo = true;
    let quita = () => {};
    cargaSala()
      .then(({ creaSala }) => {
        if (!vivo) return;
        const lienzo = document.createElement('canvas');
        const sala = creaSala(lienzo);
        // Sin 3D queda el fondo oscuro de la hoja de estilos: el reto funciona igual.
        if (!sala) return;
        el.append(lienzo);
        const quieto = matchMedia('(prefers-reduced-motion: reduce)');
        let nivel = devicePixelRatio > 1 ? 0 : 1;
        const mide = () => {
          const [nitidez, parte] = NIVELES[nivel];
          sala.mide(Math.max(1, el.clientWidth), Math.max(1, el.clientHeight), Math.min(nitidez, devicePixelRatio), parte);
        };
        const tam = new ResizeObserver(mide);
        tam.observe(el);
        mide();
        let cuadro = 0, antes = 0, suma = 0, n = 0, parado = '';
        const pinta = (ms: number) => {
          cuadro = requestAnimationFrame(pinta);
          const g = leer();
          if (quieto.matches) {
            // Sin animación: una imagen nueva cada diez segundos y la del final.
            const clave = `${g.fin}${Math.floor(g.quedaMs / 10_000)}${el.clientWidth}x${el.clientHeight}`;
            if (clave === parado) return;
            parado = clave;
            sala.pinta({ t: 60, p: g.fin === 'pierde' ? 1 : g.p, seg: duracion, fin: g.fin, f: g.fin ? 9 : 0 });
            return;
          }
          const dt = ms - antes;
          // Con todo ya decidido basta con la mitad de fotogramas.
          if (g.fin && g.f > 20 && dt < 30) return;
          antes = ms;
          sala.pinta({ t: 40 + Math.max(0, (g.ahora - inicio) / 1000), p: g.p, seg: duracion, fin: g.fin, f: g.f });
          // Un salto largo es una pestaña que estaba oculta, no un equipo lento.
          if (dt > 500 || (g.fin && g.f > 20)) return;
          suma += dt;
          if (++n < MUESTRA) return;
          if (suma / n > LENTO_MS && nivel < NIVELES.length - 1) {
            nivel++;
            mide();
          }
          suma = n = 0;
        };
        cuadro = requestAnimationFrame(pinta);
        quita = () => {
          cancelAnimationFrame(cuadro);
          tam.disconnect();
          sala.tira();
          lienzo.remove();
        };
      })
      .catch((e: unknown) => console.warn('Sala del proyector', e));
    return () => {
      vivo = false;
      quita();
    };
  }, [leer, inicio, duracion]);
  return <div className="proyector__sala" ref={caja} aria-hidden="true" />;
}
