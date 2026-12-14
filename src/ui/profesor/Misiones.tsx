import { useState } from 'react';
import { MISIONES, NUM_MISIONES, NUMERO_PRUEBA } from '../../content/missions';
import { OPCIONES_RANKING_TOP, type ConfigGlobal } from '../../firebase/modelo';
import type { ServicioFirebase } from '../../firebase/servicio';
import { completadasPorMision } from '../../profesor/estadisticas';
import type { DatosPanel } from '../Profesor';

export function Misiones({ datos, config, servicio }: { datos: DatosPanel; config: ConfigGlobal; servicio: ServicioFirebase }) {
  const [error, setError] = useState<string | null>(null);
  const activos = datos.usuarios.filter((u) => u.rol === 'alumno' && u.activo);
  const completadas = completadasPorMision(activos.map((u) => datos.progresos[u.uid]?.progreso));

  const cambiar = (cambio: Partial<ConfigGlobal>) => {
    servicio
      .cambiarConfig(cambio)
      .then(() => setError(null))
      .catch((e) => {
        console.error(e);
        setError('No se ha podido guardar el cambio.');
      });
  };
  const desbloquear = (n: number) => cambiar({ desbloqueadoHasta: Math.max(0, Math.min(NUMERO_PRUEBA, n)) });

  return (
    <>
      {error && (
        <p className="acceso__error" role="alert">
          {error}
        </p>
      )}
      <section className="profesor__seccion" aria-labelledby="t-misiones">
        <h2 id="t-misiones">Misiones</h2>
        <p>
          Desbloqueadas hasta la <strong>misión {config.desbloqueadoHasta}</strong>
          {config.desbloqueadoHasta > 0 && config.desbloqueadoHasta <= NUM_MISIONES && <> ({MISIONES[config.desbloqueadoHasta - 1].titulo})</>}
          {config.desbloqueadoHasta === NUMERO_PRUEBA && <> (incluida la Prueba)</>}. Los alumnos lo ven al momento.
        </p>
        <div className="profesor__fila">
          <button type="button" className="boton" onClick={() => desbloquear(config.desbloqueadoHasta + 1)} disabled={config.desbloqueadoHasta >= NUMERO_PRUEBA}>
            Desbloquear la siguiente
          </button>
          <label>
            Elegir:{' '}
            <select className="campo" value={config.desbloqueadoHasta} onChange={(e) => desbloquear(Number(e.target.value))}>
              {Array.from({ length: NUMERO_PRUEBA + 1 }, (_, n) => (
                <option key={n} value={n}>
                  {n === 0 ? '0 · ninguna' : n === NUMERO_PRUEBA ? `${NUMERO_PRUEBA} · La Prueba` : `${n} · ${MISIONES[n - 1].titulo}`}
                </option>
              ))}
            </select>
          </label>
        </div>
        <table className="profesor__tabla profesor__tabla--estrecha">
          <thead>
            <tr>
              <th>Misión</th>
              <th>Estado</th>
              <th className="num">Completada por</th>
            </tr>
          </thead>
          <tbody>
            {MISIONES.map((m) => (
              <tr key={m.id}>
                <td>
                  {m.numero} · {m.titulo}
                </td>
                <td>{m.numero <= config.desbloqueadoHasta ? 'Desbloqueada' : 'Bloqueada'}</td>
                <td className="num">
                  {completadas[m.numero]} de {activos.length}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="profesor__seccion" aria-labelledby="t-ranking">
        <h2 id="t-ranking">Ranking</h2>
        <label className="profesor__interruptor">
          <input type="checkbox" checked={config.rankingActivo} onChange={(e) => cambiar({ rankingActivo: e.target.checked })} /> Mostrar el
          ranking a los alumnos
        </label>
        <div className="profesor__fila">
          <label>
            Los alumnos ven:{' '}
            <select className="campo" value={config.rankingTop} onChange={(e) => cambiar({ rankingTop: Number(e.target.value) })}>
              {(OPCIONES_RANKING_TOP.includes(config.rankingTop as (typeof OPCIONES_RANKING_TOP)[number])
                ? OPCIONES_RANKING_TOP
                : [...OPCIONES_RANKING_TOP, config.rankingTop]
              ).map((n) => (
                <option key={n} value={n}>
                  {n === 0 ? 'todo el ranking' : `los ${n} primeros`}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p className="acceso__nota">
          El ranking solo muestra el alias, el rango y la XP. Si un alumno queda fuera de los primeros, ve también su propia fila con su
          puesto. Tú lo ves siempre entero desde el mapa, aunque esté desactivado para los alumnos.
        </p>
      </section>
    </>
  );
}
