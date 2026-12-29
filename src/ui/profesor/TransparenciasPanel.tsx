// Panel del profesor: elegir la presentación de una misión, proyectarla en otra ventana y manejarla
// desde aquí, con las notas y lo que viene después. Las notas nunca salen en la pantalla proyectada.

import { useEffect } from 'react';
import { MISIONES } from '../../content/missions';
import type { ConfigGlobal } from '../../firebase/modelo';
import { anterior, clicsVista, presentacionDe, siguiente, tituloDe } from '../../game/transparencias';
import { Texto } from '../Texto';
import { Diapositiva } from '../transparencias/Diapositiva';
import { useSincronia } from '../transparencias/useSincronia';

export function TransparenciasPanel({ config }: { config: ConfigGlobal }) {
  // Se abre por la misión que está dando la clase.
  const { pos, mover, pantallaAbierta } = useSincronia('panel', { mision: Math.min(Math.max(1, config.desbloqueadoHasta), MISIONES.length), diapo: 0, paso: 0 });
  const p = presentacionDe(pos.mision)!;
  const vista = p.vistas[pos.diapo];
  const clics = clicsVista(vista, p.datos);
  const proxima = p.vistas[pos.diapo + 1];

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.altKey || e.metaKey || (e.target instanceof HTMLElement && e.target.closest('input, select, textarea'))) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') mover(siguiente);
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') mover(anterior);
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, [mover]);

  return (
    <div className="transparencias-panel">
      <ol className="transparencias-panel__misiones" aria-label="Presentaciones">
        {MISIONES.map((m) => (
          <li key={m.id}>
            <button type="button" aria-current={m.numero === pos.mision} onClick={() => mover(() => ({ mision: m.numero, diapo: 0, paso: 0 }))}>
              <span>{String(m.numero).padStart(2, '0')}</span>
              {m.titulo}
            </button>
          </li>
        ))}
      </ol>
      <div className="transparencias-panel__escena">
        <div className="transparencias-panel__mandos">
          <button type="button" className="boton boton--secundario" onClick={() => mover(anterior)} disabled={pos.diapo === 0 && pos.paso === 0}>
            ◂ Atrás
          </button>
          <button type="button" className="boton" onClick={() => mover(siguiente)} disabled={!proxima && pos.paso === clics}>
            Siguiente ▸
          </button>
          <p aria-live="polite">
            Transparencia {pos.diapo + 1} de {p.vistas.length}
            {clics > 0 && ` · clic ${pos.paso} de ${clics}`}
          </p>
          <button type="button" className="boton boton--secundario" onClick={() => window.open(`#/transparencias/${pos.mision}`, 'cmdq-transparencias')}>
            {pantallaAbierta ? 'Ir a la pantalla proyectada' : 'Proyectar en otra ventana'}
          </button>
        </div>
        <Diapositiva key={`${pos.mision}-${pos.diapo}`} p={p} diapo={pos.diapo} paso={pos.paso} fantasma retrato={420} />
        <select
          className="campo transparencias-panel__indice"
          aria-label="Ir a una transparencia"
          value={pos.diapo}
          onChange={(e) => {
            const diapo = Number(e.target.value);
            mover((x) => ({ ...x, diapo, paso: 0 }));
          }}
        >
          {p.vistas.map((v, i) => (
            <option key={i} value={i}>
              {i + 1}. {tituloDe(v, p)}
            </option>
          ))}
        </select>
      </div>
      <aside className="transparencias-panel__notas">
        <section>
          <h3>Tus notas</h3>
          <Texto md={vista.notas} />
        </section>
        <section>
          <h3>Después</h3>
          <p>{proxima ? tituloDe(proxima, p) : 'Es la última transparencia.'}</p>
        </section>
        <section>
          <h3>Cómo se usa</h3>
          <p>
            Pulsa «Proyectar en otra ventana» y lleva esa ventana al proyector, con la pantalla <strong>extendida</strong>, no duplicada. Los alumnos solo ven la
            transparencia. Avanza desde aquí, con las flechas o con un mando.
          </p>
          <p>Lo que se ve atenuado aún no ha salido en el proyector.</p>
        </section>
      </aside>
    </div>
  );
}
