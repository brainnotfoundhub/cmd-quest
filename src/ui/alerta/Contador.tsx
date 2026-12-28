// Contador digital del proyector: siete segmentos, con los apagados a la vista, y milisegundos.

import { useEffect, useRef } from 'react';
import { reloj } from '../../game/alerta';
import { ULTIMOS_MS } from './musica';

const SEGMENTOS = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abcdfg'];
const ANCHO = 452;
const ALTO = 140;
type Punto = [number, number];

function cifra(c: CanvasRenderingContext2D, n: number, x: number, y: number, w: number, h: number, g: number, color: string) {
  const e = g * 0.62;
  const vertical = (x0: number, y0: number): Punto[] => {
    const l = h / 2;
    return [[x0, y0 + e * 0.25], [x0 + g / 2, y0 + e], [x0 + g / 2, y0 + l - e], [x0, y0 + l - e * 0.25], [x0 - g / 2, y0 + l - e], [x0 - g / 2, y0 + e]];
  };
  const horizontal = (y0: number): Punto[] => [[x + e * 0.25, y0], [x + e, y0 - g / 2], [x + w - e, y0 - g / 2], [x + w - e * 0.25, y0], [x + w - e, y0 + g / 2], [x + e, y0 + g / 2]];
  const formas = { a: horizontal(y), g: horizontal(y + h / 2), d: horizontal(y + h), f: vertical(x, y), e: vertical(x, y + h / 2), b: vertical(x + w, y), c: vertical(x + w, y + h / 2) };
  for (const [nombre, puntos] of Object.entries(formas)) {
    const encendido = SEGMENTOS[n].includes(nombre);
    c.fillStyle = encendido ? color : 'rgba(255,120,100,.09)';
    c.shadowBlur = encendido ? 16 : 0;
    c.beginPath();
    for (const [px, py] of puntos) c.lineTo(px, py);
    c.fill();
  }
}

function dibuja(lienzo: HTMLCanvasElement, ms: number, color: string) {
  const c = lienzo.getContext('2d');
  if (!c) return;
  const z = lienzo.width / ANCHO;
  c.setTransform(z, 0, 0, z, 0, 0);
  c.clearRect(0, 0, ANCHO, ALTO);
  // Un solo dígito de minutos: la alerta más larga es de diez.
  const t = Math.min(599_999, Math.max(0, Math.floor(ms)));
  const segundos = String(Math.floor(t / 1000) % 60).padStart(2, '0');
  const milis = String(t % 1000).padStart(3, '0');
  c.transform(1, 0, -0.09, 1, ALTO * 0.09, 0);
  c.shadowColor = color;
  const y = 24, h = ALTO - 48, w = h * 0.52, g = h * 0.135;
  const punto = (px: number, py: number) => {
    c.fillStyle = color;
    c.shadowBlur = 14;
    c.fillRect(px, py - g / 2, g, g);
  };
  let x = 26;
  cifra(c, Math.floor(t / 60_000), x, y, w, h, g, color);
  x += w + g * 1.5;
  punto(x, y + h * 0.3);
  punto(x, y + h * 0.7);
  x += g * 2.5;
  for (const d of segundos) {
    cifra(c, Number(d), x, y, w, h, g, color);
    x += w + g * 2;
  }
  x -= g * 0.75;
  punto(x, y + h);
  x += g * 2.1;
  const h2 = h * 0.62, w2 = h2 * 0.52, g2 = h2 * 0.135;
  for (const d of milis) {
    cifra(c, Number(d), x, y + h - h2, w2, h2, g2, color);
    x += w2 + g2 * 2.1;
  }
}

/** `leer` da los milisegundos en cada fotograma; `ms` son los del último repintado de la página. */
export function Contador({ ms, leer, fin }: { ms: number; leer: () => number; fin: 'gana' | 'pierde' | null }) {
  const lienzo = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = lienzo.current;
    if (!el) return;
    const mide = new ResizeObserver(() => {
      el.width = Math.max(1, Math.round(el.clientWidth * devicePixelRatio));
      el.height = Math.round((el.width * ALTO) / ANCHO);
    });
    mide.observe(el);
    const quieto = matchMedia('(prefers-reduced-motion: reduce)');
    let cuadro = 0;
    const pinta = () => {
      cuadro = requestAnimationFrame(pinta);
      const queda = leer();
      const ultimos = queda <= ULTIMOS_MS;
      dibuja(el, queda, fin === 'gana' ? '#7dffa0' : ultimos ? '#ff5a4d' : '#ffb45c');
      // Late al empezar cada segundo de los últimos diez.
      el.style.transform = !fin && ultimos && !quieto.matches && queda % 1000 > 820 ? 'scale(1.04)' : '';
    };
    pinta();
    return () => {
      cancelAnimationFrame(cuadro);
      mide.disconnect();
    };
  }, [leer, fin]);
  const texto = reloj(Math.ceil(ms / 1000));
  return (
    <div className={!fin && ms > ULTIMOS_MS ? 'proyector__reloj' : 'proyector__reloj proyector__reloj--final'} role="timer" aria-label={`Quedan ${texto}`}>
      <canvas ref={lienzo} aria-hidden="true" />
    </div>
  );
}
