// Efecto de fondo del login (GDD 19.3): código cayendo, lento (~15 fps) y muy tenue (0,15).
// Se pausa con la pestaña oculta, no se dibuja con `prefers-reduced-motion` y se puede apagar.

import { useEffect, useRef } from 'react';

const FPS = 15;
const CARACTERES = 'アイウエオカキクケコサシスセソ0123456789ABCDEF:\\>%|';

export function CodigoCayendo() {
  const lienzo = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = lienzo.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const tam = 16;
    let gotas: number[] = [];
    const ajustar = () => {
      c.width = window.innerWidth;
      c.height = window.innerHeight;
      gotas = Array.from({ length: Math.ceil(c.width / tam) }, () => Math.floor(Math.random() * (c.height / tam)));
    };
    ajustar();
    window.addEventListener('resize', ajustar);
    let ultimo = 0;
    let marco = 0;
    const dibujar = (t: number) => {
      marco = requestAnimationFrame(dibujar);
      if (document.hidden || t - ultimo < 1000 / FPS) return;
      ultimo = t;
      ctx.fillStyle = 'rgba(11, 15, 12, 0.12)';
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = '#5fbf7f';
      ctx.font = `${tam}px monospace`;
      gotas.forEach((y, i) => {
        ctx.fillText(CARACTERES[Math.floor(Math.random() * CARACTERES.length)], i * tam, y * tam);
        gotas[i] = y * tam > c.height && Math.random() > 0.975 ? 0 : y + 1;
      });
    };
    marco = requestAnimationFrame(dibujar);
    return () => {
      cancelAnimationFrame(marco);
      window.removeEventListener('resize', ajustar);
    };
  }, []);
  return <canvas ref={lienzo} className="codigo-cayendo" aria-hidden="true" />;
}
