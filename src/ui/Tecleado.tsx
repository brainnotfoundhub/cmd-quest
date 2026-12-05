// Líneas de consola que se escriben solas, letra a letra, la primera vez por sesión del navegador.
// Después (o con movimiento reducido) salen enteras al instante. El cursor solo se ve mientras
// se teclea: al terminar desaparece, para no repetir el de la cabecera.

import { useEffect, useState } from 'react';
import { movimientoReducido } from './movimiento';

const CLAVE = 'cmdq:bienvenidaVista';
const MS_POR_LETRA = 22;

function yaVista(): boolean {
  try {
    return sessionStorage.getItem(CLAVE) === '1';
  } catch {
    return true;
  }
}

export function Tecleado({ lineas }: { lineas: string[] }) {
  const total = lineas.reduce((n, l) => n + l.length, 0);
  const [escritas, setEscritas] = useState(() => (movimientoReducido() || yaVista() ? Infinity : 0));
  useEffect(() => {
    if (escritas >= total) {
      try {
        sessionStorage.setItem(CLAVE, '1');
      } catch {
        // sin almacenamiento: se vuelve a teclear la próxima vez
      }
      return;
    }
    const t = setTimeout(() => setEscritas((n) => n + 1), MS_POR_LETRA);
    return () => clearTimeout(t);
  }, [escritas, total]);

  // Letras escritas antes de cada línea.
  const inicios = lineas.map((_, i) => lineas.slice(0, i).reduce((n, l) => n + l.length, 0));
  return (
    <div className="tecleado" aria-label={lineas.join(' ')}>
      {lineas.map((l, i) => {
        const quedan = escritas - inicios[i];
        const visible = l.slice(0, Math.max(0, quedan));
        const activa = quedan >= 0 && quedan < l.length;
        return (
          <p key={i} aria-hidden="true">
            <span className="tecleado__prompt">&gt; </span>
            {visible}
            {activa && <span className="cursor" />}
          </p>
        );
      })}
    </div>
  );
}
