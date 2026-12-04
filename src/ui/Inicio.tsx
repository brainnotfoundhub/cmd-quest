import { APP_NAME } from '../config';
import { MISIONES_2_12 } from '../content/missions';
import './Inicio.css';

/** Pantalla provisional de la F0: comprueba que el despliegue y el contenido cargan. */
export function Inicio() {
  return (
    <main className="inicio">
      <h1>{APP_NAME}</h1>
      <p className="inicio__aviso">En construcción. Esta es la versión esqueleto (fase F0).</p>
      <section className="inicio__panel" aria-labelledby="titulo-misiones">
        <h2 id="titulo-misiones">Misiones cargadas</h2>
        <ol start={2}>
          {MISIONES_2_12.map((m) => (
            <li key={m.id}>
              <strong>{m.titulo}</strong>: {m.retos.length} retos
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}
