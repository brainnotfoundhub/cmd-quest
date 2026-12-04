// Laboratorio (GDD 13): terminal libre para practicar. En la F4 su sistema de ficheros no se
// guarda; al salir se pierde (la persistencia en IndexedDB llega en la F9).

import { useState } from 'react';
import { Link } from 'react-router';
import { Shell, Vfs } from '../engine';
import { Chuleta } from './Chuleta';
import { Terminal } from './terminal/Terminal';
import './Mision.css';

function crearLaboratorio(): Shell {
  const vfs = new Vfs({
    C: {
      Users: {
        Alumno: {
          Documents: { 'notas.txt': 'Mis primeras notas.\n' },
          Pictures: {},
          Desktop: {},
        },
      },
      Scripts: {},
    },
    D: { Datos: {} },
    E: {},
  });
  return new Shell({ vfs, cwdInicial: 'C:\\Users\\Alumno' });
}

export function Laboratorio() {
  const [shell, setShell] = useState(crearLaboratorio);
  const [chuleta, setChuleta] = useState(false);
  return (
    <div className="mision">
      <header className="mision__barra">
        <Link to="/" className="mision__volver">
          ← Mapa
        </Link>
        <h1>Laboratorio</h1>
        <span className="mision__progreso">Terminal libre: aquí no hay retos ni fallos.</span>
        <div className="mision__botones">
          <button type="button" className="boton boton--secundario" onClick={() => setShell(crearLaboratorio())}>
            Empezar de cero
          </button>
          <button type="button" className="boton boton--secundario" onClick={() => setChuleta(true)}>
            Chuleta de teclado
          </button>
        </div>
      </header>
      <div className="mision__cuerpo mision__cuerpo--solo">
        <section className="mision__terminal" aria-label="Terminal">
          <Terminal shell={shell} />
        </section>
      </div>
      {chuleta && <Chuleta alCerrar={() => setChuleta(false)} />}
    </div>
  );
}
