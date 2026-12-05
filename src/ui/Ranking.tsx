// Ranking (GDD 14): alias, insignia de rango y XP, en tiempo real. Lo activa el profesor.

import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import type { FilaRanking } from '../firebase/servicio';
import { esPermisoDenegado } from '../firebase/servicio';
import { RANGOS } from '../game/rangos';
import { ordenarRanking } from '../profesor/estadisticas';
import { useDatos } from './contexto';
import { Insignia } from './Insignia';
import './Ranking.css';
import { useTitulo } from './titulo';

export function Ranking() {
  const { sesion, config, servicio } = useDatos();
  useTitulo('Ranking');
  const profesor = sesion.t === 'dentro' && sesion.usuario.rol === 'profesor';
  const visible = !!servicio && sesion.t === 'dentro' && (profesor || config?.rankingActivo === true);
  const [filas, setFilas] = useState<FilaRanking[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!visible || !servicio) return;
    return servicio.escucharRanking(
      (f) => {
        setFilas(ordenarRanking(f));
        setError(false);
      },
      (e) => {
        if (!esPermisoDenegado(e)) console.error(e);
        setError(true);
      },
    );
  }, [visible, servicio]);

  const uid = sesion.t === 'dentro' ? sesion.uid : null;
  return (
    <main className="pagina ranking">
      <p>
        <Link to="/">← Mapa</Link>
      </p>
      <h1>Ranking</h1>
      {!servicio ? (
        <p>El ranking necesita cuentas: en esta versión de prueba no hay.</p>
      ) : !visible || error ? (
        <p>El profesor ha desactivado el ranking por ahora.</p>
      ) : !filas ? (
        <p>Cargando…</p>
      ) : !filas.length ? (
        <p>Todavía nadie ha conseguido XP. ¡Sé el primero!</p>
      ) : (
        <>
          {profesor && !config?.rankingActivo && <p className="ranking__nota">Los alumnos no lo ven: está desactivado en el panel.</p>}
          <ol className="ranking__lista">
            {filas.map((f, i) => {
              const r = RANGOS.find((x) => x.id === f.rango) ?? RANGOS[0];
              return (
                <li key={f.uid} className={f.uid === uid ? 'yo' : ''} aria-current={f.uid === uid ? 'true' : undefined}>
                  <span className="ranking__pos">{i + 1}</span>
                  <Insignia rango={r} tamano={24} />
                  <span className="ranking__alias">
                    {f.alias}
                    {f.uid === uid && <span className="ranking__tu"> (tú)</span>}
                  </span>
                  <span className="ranking__rango">{r.nombre}</span>
                  <span className="ranking__xp">{f.xp} XP</span>
                </li>
              );
            })}
          </ol>
        </>
      )}
    </main>
  );
}
