// Fondo de código cayendo (GDD 19.3), inspirado en las pantallas de consola de ciencia ficción.
// Lento (pocos fps) y tenue para que no canse: el primer carácter de cada columna va más claro
// y deja una estela que se apaga. Se pausa con la pestaña oculta y no se dibuja con
// `prefers-reduced-motion`.

import { useEffect, useRef } from 'react';
import { movimientoReducido } from './movimiento';

const CARACTERES = 'アイウエオカキクケコサシスセソタチツテトナニヌネノ0123456789ABCDEF:\\>%|';
const TAM = 16;

const azar = () => CARACTERES[Math.floor(Math.random() * CARACTERES.length)];

export function CodigoCayendo({ fps = 15, opacidad = 0.15 }: { fps?: number; opacidad?: number }) {
  const lienzo = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = lienzo.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx || movimientoReducido()) return;
    let gotas: number[] = [];
    let lentas: boolean[] = [];
    const ajustar = () => {
      c.width = window.innerWidth;
      c.height = window.innerHeight;
      const columnas = Math.ceil(c.width / TAM);
      gotas = Array.from({ length: columnas }, () => Math.floor(Math.random() * (c.height / TAM)));
      // Algunas columnas caen a la mitad de velocidad: da profundidad sin más brillo.
      lentas = Array.from({ length: columnas }, () => Math.random() < 0.3);
    };
    ajustar();
    window.addEventListener('resize', ajustar);
    let ultimo = 0;
    let marco = 0;
    let n = 0;
    const dibujar = (t: number) => {
      marco = requestAnimationFrame(dibujar);
      if (document.hidden || t - ultimo < 1000 / fps) return;
      ultimo = t;
      n++;
      ctx.fillStyle = 'rgba(11, 15, 12, 0.1)';
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.font = `${TAM}px monospace`;
      gotas.forEach((y, i) => {
        if (lentas[i] && n % 2) return;
        // El carácter anterior pasa a verde; el nuevo (la "cabeza") va casi blanco.
        ctx.fillStyle = '#0b0f0c';
        ctx.fillRect(i * TAM, (y - 2) * TAM + 4, TAM, TAM);
        ctx.fillStyle = '#3f9a5f';
        ctx.fillText(azar(), i * TAM, (y - 1) * TAM);
        ctx.fillStyle = '#c8ffd8';
        ctx.fillText(azar(), i * TAM, y * TAM);
        gotas[i] = y * TAM > c.height && Math.random() > 0.975 ? 0 : y + 1;
      });
    };
    marco = requestAnimationFrame(dibujar);
    return () => {
      cancelAnimationFrame(marco);
      window.removeEventListener('resize', ajustar);
    };
  }, [fps]);
  return <canvas ref={lienzo} className="codigo-cayendo" style={{ opacity: opacidad }} aria-hidden="true" />;
}
