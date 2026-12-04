// Chuleta de teclado español (GDD 4.6, verificada por el profesor).

import { useEffect, useRef } from 'react';

const FILAS: [string, string][] = [
  ['\\', 'AltGr + º'],
  ['%', 'Mayús + 5'],
  ['<', 'Tecla < (a la izquierda de la Z)'],
  ['>', 'Mayús + <'],
  ['|', 'AltGr + 1'],
  ['"', 'Mayús + 2'],
  [':', 'Mayús + .'],
  ['/', 'Mayús + 7'],
  ['^Z, ^C', 'Ctrl + Z, Ctrl + C'],
];

export function Chuleta({ alCerrar }: { alCerrar: () => void }) {
  const boton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    boton.current?.focus();
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && alCerrar();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [alCerrar]);
  return (
    <div className="modal__fondo" onClick={alCerrar}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="titulo-chuleta" onClick={(e) => e.stopPropagation()}>
        <h2 id="titulo-chuleta">Chuleta de teclado</h2>
        <table className="chuleta">
          <thead>
            <tr>
              <th>Carácter</th>
              <th>Teclado español</th>
            </tr>
          </thead>
          <tbody>
            {FILAS.map(([c, t]) => (
              <tr key={c}>
                <td>
                  <code>{c}</code>
                </td>
                <td>{t}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="modal__nota">
          En el terminal: ↑ y ↓ repiten órdenes anteriores, Tab completa nombres, Esc borra la línea y Ctrl+C interrumpe.
        </p>
        <button ref={boton} type="button" className="boton" onClick={alCerrar}>
          Cerrar
        </button>
      </div>
    </div>
  );
}
