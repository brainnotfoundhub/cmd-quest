// Texto que se "descifra": empieza con caracteres al azar y cada letra se fija de izquierda a
// derecha. Dura menos de un segundo y solo al montarse. Con movimiento reducido sale directo.

import { useEffect, useState } from 'react';
import { movimientoReducido } from './movimiento';

const RUIDO = 'アカサタナ0123456789#$%&*<>/\\';

export function TextoDescifrado({ texto, duracion = 700 }: { texto: string; duracion?: number }) {
  const [visible, setVisible] = useState(() => (movimientoReducido() ? texto : mezclar(texto, 0)));
  useEffect(() => {
    if (movimientoReducido()) return;
    const inicio = performance.now();
    let marco = 0;
    const paso = (t: number) => {
      const fijas = Math.floor(((t - inicio) / duracion) * texto.length);
      setVisible(mezclar(texto, fijas));
      if (fijas < texto.length) marco = requestAnimationFrame(paso);
    };
    marco = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(marco);
  }, [texto, duracion]);
  return (
    <span aria-label={texto}>
      <span aria-hidden="true">{visible}</span>
    </span>
  );
}

function mezclar(texto: string, fijas: number): string {
  return [...texto].map((ch, i) => (i < fijas || ch === ' ' ? ch : RUIDO[Math.floor(Math.random() * RUIDO.length)])).join('');
}
