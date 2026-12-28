// Ranking (GDD 14): alias, insignia de rango y XP, en tiempo real. Lo activa el profesor.
// Hay tres: XP de las misiones, XP de los retos de clase (Alerta roja) y el total.

import { useEffect, useState } from 'react';
import type { FilaRetos } from '../firebase/alertas';
import type { FilaRanking } from '../firebase/servicio';
import { esPermisoDenegado } from '../firebase/servicio';
import { RANGOS } from '../game/rangos';
import { type FilaTresRankings, type TipoRanking, rankingDe, recortarRanking } from '../profesor/estadisticas';
import { useDatos } from './contexto';
import { Insignia } from './Insignia';
import './Ranking.css';
import { useTitulo } from './titulo';

const PESTANAS: readonly [TipoRanking, string, string][] = [
  ['misiones', 'Misiones', 'Experiencia ganada en las misiones.'],
  ['retos', 'Retos', 'Experiencia ganada en las alertas rojas.'],
  ['total', 'Total', 'Misiones y retos sumados.'],
];

export function Ranking() {
  const { sesion, config, servicio } = useDatos();
  useTitulo('Ranking');
  const profesor = sesion.t === 'dentro' && sesion.usuario.rol === 'profesor';
  const visible = !!servicio && sesion.t === 'dentro' && (profesor || config?.rankingActivo === true);
  const [tipo, setTipo] = useState<TipoRanking>('total');
  const [misiones, setMisiones] = useState<FilaRanking[] | null>(null);
  const [retos, setRetos] = useState<FilaRetos[]>([]);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!visible || !servicio) return;
    const quitar = servicio.escucharRanking(
      (f) => {
        setMisiones(f);
        setError(false);
      },
      (e) => {
        if (!esPermisoDenegado(e)) console.error(e);
        setError(true);
      },
    );
    // Sin las reglas nuevas no hay ranking de retos, pero el de misiones sigue funcionando.
    const quitarRetos = servicio.alertas.escucharRanking(setRetos, (e) => console.warn('Ranking de retos no disponible', e));
    return () => {
      quitar();
      quitarRetos();
    };
  }, [visible, servicio]);

  const filas = misiones && rankingDe(tipo, misiones, retos);
  const uid = sesion.t === 'dentro' ? sesion.uid : null;
  const top = config?.rankingTop ?? 0;
  // El profesor lo ve entero; los alumnos, solo los `top` primeros más su propia fila.
  const { visibles, propia } = filas && !profesor ? recortarRanking(filas, top, uid) : { visibles: filas ?? [], propia: null };
  const fila = (f: FilaTresRankings, puesto: number) => {
    const r = RANGOS.find((x) => x.id === f.rango) ?? RANGOS[0];
    return (
      <li key={f.uid} className={f.uid === uid ? 'yo' : ''} aria-current={f.uid === uid ? 'true' : undefined}>
        <span className="ranking__pos">{puesto}</span>
        <Insignia rango={r} tamano={24} />
        <span className="ranking__alias">
          {f.alias}
          {f.uid === uid && <span className="ranking__tu"> (tú)</span>}
        </span>
        <span className="ranking__rango">
          {tipo === 'misiones'
            ? r.nombre
            : tipo === 'total'
              ? `${f.xpMisiones} + ${f.xpRetos}`
              : `${f.superadas} ${f.superadas === 1 ? 'alerta superada' : 'alertas superadas'}`}
        </span>
        <span className="ranking__xp">{f.xp} XP</span>
      </li>
    );
  };
  return (
    <main className="pagina ranking">
      <h1>Ranking</h1>
      {!servicio ? (
        <p>El ranking necesita cuentas: en esta versión de prueba no hay.</p>
      ) : !visible || error ? (
        <p>El profesor ha desactivado el ranking por ahora.</p>
      ) : !filas ? (
        <p>Cargando…</p>
      ) : (
        <>
          <div className="ranking__pestanas" role="group" aria-label="Qué ranking ver">
            {PESTANAS.map(([id, texto]) => (
              <button key={id} type="button" className={tipo === id ? 'boton' : 'boton boton--secundario'} aria-pressed={tipo === id} onClick={() => setTipo(id)}>
                {texto}
              </button>
            ))}
          </div>
          <p className="ranking__sub">{PESTANAS.find(([id]) => id === tipo)![2]}</p>
          {!filas.length && <p>{tipo === 'retos' ? 'Todavía nadie ha superado una alerta roja.' : 'Todavía nadie ha conseguido XP. ¡Sé el primero!'}</p>}
          {profesor && !config?.rankingActivo && <p className="ranking__nota">Los alumnos no lo ven: está desactivado en el panel.</p>}
          {profesor && config?.rankingActivo && top > 0 && filas.length > top && (
            <p className="ranking__nota">Los alumnos solo ven los {top} primeros (y su propia fila).</p>
          )}
          {!profesor && top > 0 && filas.length > top && <p className="ranking__sub">Los {top} primeros.</p>}
          <ol className="ranking__lista">{visibles.map((f, i) => fila(f, i + 1))}</ol>
          {propia && (
            <>
              <p className="ranking__hueco" aria-hidden="true">
                ⋮
              </p>
              <ol className="ranking__lista" start={propia.puesto}>
                {fila(propia.fila, propia.puesto)}
              </ol>
            </>
          )}
        </>
      )}
    </main>
  );
}
