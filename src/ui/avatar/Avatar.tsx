// Retrato de un personaje de la tripulación: capas en 2D con profundidad y letras que caen.
// Habla (mueve la boca) mientras `hablando` es true y parpadea.
// Con `prefers-reduced-motion` se dibuja quieto.

import { useEffect, useRef } from 'react';
import { movimientoReducido } from '../movimiento';
import { AVATARES, type IdAvatar } from './personajes';
import { crearRetrato } from './retrato';

const ANCHO_AVATAR = 132;
const ALTO_AVATAR = 140;
/** Instante que se dibuja cuando no hay animación. */
const QUIETO = 1.2;

export function Avatar({ variante, hablando, ancho = ANCHO_AVATAR }: { variante: IdAvatar; hablando: boolean; ancho?: number }) {
  const lienzo = useRef<HTMLCanvasElement>(null);
  const hablandoRef = useRef(hablando);
  useEffect(() => {
    hablandoRef.current = hablando;
  }, [hablando]);
  const alto = Math.round((ancho * ALTO_AVATAR) / ANCHO_AVATAR);

  useEffect(() => {
    const cv = lienzo.current;
    if (!cv) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(ancho * dpr);
    cv.height = Math.round(alto * dpr);
    const pintar = crearRetrato(cv, variante, ancho);
    if (!pintar) return;
    pintar(QUIETO, false);
    if (movimientoReducido()) return;
    const intervalo = 1000 / (ancho <= 64 ? 12 : 20);
    let inicio = 0;
    let ultimo = 0;
    let id = 0;
    const paso = (t: number) => {
      id = requestAnimationFrame(paso);
      if (!inicio) inicio = t;
      if (t - ultimo < intervalo) return;
      ultimo = t;
      pintar(QUIETO + (t - inicio) / 1000, hablandoRef.current);
    };
    id = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(id);
  }, [variante, ancho, alto]);

  return <canvas ref={lienzo} className="avatar" style={{ width: ancho, height: alto }} role="img" aria-label={`Retrato de ${AVATARES[variante].nombre}`} />;
}
