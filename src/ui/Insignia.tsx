// Insignias de rango (GDD 5.3): iconos de línea simples, en verde apagado.

import type { Rango } from '../game/rangos';

const TRAZOS: Record<Rango['id'], string[]> = {
  novato: ['M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16z', 'M12 9v6'],
  despierto: ['M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z', 'M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6z'],
  aprendiz: ['M3 5h18v14H3z', 'M7 10l3 2-3 2', 'M12 15h5'],
  operador: ['M12 2l9 5v10l-9 5-9-5V7z', 'M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6z'],
  hacker: ['M8 6l-6 6 6 6', 'M16 6l6 6-6 6', 'M14 4l-4 16'],
  oraculo: ['M12 3a7 7 0 1 0 0 14a7 7 0 1 0 0-14z', 'M7 21h10', 'M9 17l-1 4', 'M15 17l1 4', 'M9.5 8.5a3 3 0 0 1 3-2'],
  neo: ['M2 9h20', 'M3 9c0 4 1.5 6 4.5 6S12 13 12 10', 'M12 10c0 3 1.5 5 4.5 5S21 13 21 9'],
};

export function Insignia({ rango, tamano = 28, apagada = false }: { rango: Rango; tamano?: number; apagada?: boolean }) {
  return (
    <svg
      className={`insignia${apagada ? ' insignia--apagada' : ''}`}
      width={tamano}
      height={tamano}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      role="img"
      aria-label={`Insignia de ${rango.nombre}${apagada ? ' (sin conseguir)' : ''}`}
    >
      {TRAZOS[rango.id].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
