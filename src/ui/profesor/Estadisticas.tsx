// Estadísticas del panel del profesor: fallos y tiempo por misión (con desglose por paso del
// tutorial y por reto) y por persona, con el mismo desglose. Todo sale del progreso que ya se lee; no hay lecturas extra.

import { Fragment, useMemo, useState } from 'react';
import { MISIONES, NUM_MISIONES } from '../../content/missions';
import type { ConfigGlobal } from '../../firebase/modelo';
import type { Progreso } from '../../game/progreso';
import { aCsv } from '../../profesor/csv';
import { celdaAlumnoMision, desglosePersona, duracion, estadisticasMisiones } from '../../profesor/estadisticas';
import type { DatosPanel } from '../Profesor';
import { tituloPaso } from '../tecleo';
import { descargar } from './comun';

const PASOS = new Map(MISIONES.flatMap((m) => m.tutorial.map((p) => [p.id, tituloPaso(p)] as const)));
const decimal = (x: number | null) => (x === null ? '—' : x.toLocaleString('es-ES', { maximumFractionDigits: 1 }));

const estadisticasDe = (usuarios: DatosPanel['usuarios'], progresos: DatosPanel['progresos']) =>
  estadisticasMisiones(
    usuarios.map((u) => progresos[u.uid]?.progreso),
    (id) => PASOS.get(id) ?? id,
  );

/** Misiones de una persona; cada una se abre para ver sus pasos y retos, como en «Por misión». */
function DetallePersona({ progreso }: { progreso: Progreso | undefined }) {
  const [abierta, setAbierta] = useState<string | null>(null);
  const misiones = useMemo(() => desglosePersona(progreso, (id) => PASOS.get(id) ?? id), [progreso]);
  return (
    <table className="profesor__tabla profesor__tabla--detalle">
      <thead>
        <tr>
          <th>Misión</th>
          <th>Estado</th>
          <th className="num">Fallos</th>
          <th className="num">Pistas</th>
          <th className="num">Tiempo</th>
        </tr>
      </thead>
      <tbody>
        {misiones.map((e) => {
          const masFallos = Math.max(0, ...e.etapas.map((x) => x.fallos ?? 0));
          return (
            <Fragment key={e.id}>
              <tr className={e.empezada ? '' : 'inactivo'}>
                <td>
                  <button type="button" className="profesor__enlace" aria-expanded={abierta === e.id} onClick={() => setAbierta(abierta === e.id ? null : e.id)}>
                    {abierta === e.id ? '▾' : '▸'} {e.numero} · {e.titulo}
                  </button>
                </td>
                <td>{e.completada ? 'Completada' : e.empezada ? 'Sin terminar' : 'Sin empezar'}</td>
                <td className="num">{e.empezada ? e.fallos : '—'}</td>
                <td className="num">{e.empezada ? e.pistas : '—'}</td>
                <td className="num">{duracion(e.ms)}</td>
              </tr>
              {abierta === e.id && (
                <tr className="profesor__detalle">
                  <td colSpan={5}>
                    <table className="profesor__tabla profesor__tabla--detalle">
                      <thead>
                        <tr>
                          <th>Paso o reto</th>
                          <th>Estado</th>
                          <th className="num">Fallos</th>
                          <th className="num">Pistas</th>
                          <th className="num">Tiempo</th>
                        </tr>
                      </thead>
                      <tbody>
                        {e.etapas.map((x) => {
                          const peor = masFallos > 0 && x.fallos === masFallos;
                          return (
                            <tr key={x.id} className={peor ? 'estad--dificil' : x.hecho ? '' : 'inactivo'}>
                              <td>
                                {x.nombre}
                                {peor && <span className="profesor__etiqueta"> donde más falla</span>}
                              </td>
                              <td>{x.hecho ? 'Hecho' : 'Sin hacer'}</td>
                              <td className="num">{x.fallos ?? '—'}</td>
                              <td className="num">{x.tipo === 'reto' ? (x.pistas ?? '—') : ''}</td>
                              <td className="num">{duracion(x.ms)}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </td>
                </tr>
              )}
            </Fragment>
          );
        })}
      </tbody>
    </table>
  );
}

export function Estadisticas({ datos, config }: { datos: DatosPanel; config: ConfigGlobal }) {
  const [abierta, setAbierta] = useState<string | null>(null);
  const [personaAbierta, setPersonaAbierta] = useState<string | null>(null);
  const [verTesters, setVerTesters] = useState(false);
  // Alumnos activos, después los desactivados y, al final, los testers si se piden. En «Por misión»
  // cuentan los alumnos activos y, con el interruptor puesto, también los testers activos; los desactivados
  // nunca (una cuenta desactivada puede ser la vieja de un progreso migrado).
  // Los profesores no salen.
  const porApellido = (a: { apellidos: string }, b: { apellidos: string }) => a.apellidos.localeCompare(b.apellidos, 'es');
  const alumnos = useMemo(() => datos.usuarios.filter((u) => u.rol === 'alumno' && u.activo).sort(porApellido), [datos.usuarios]);
  const inactivos = useMemo(() => datos.usuarios.filter((u) => u.rol === 'alumno' && !u.activo).sort(porApellido), [datos.usuarios]);
  const testers = useMemo(() => datos.usuarios.filter((u) => u.rol === 'tester').sort(porApellido), [datos.usuarios]);
  const personas = [...alumnos, ...inactivos, ...(verTesters ? testers : [])];
  const deLaClase = useMemo(() => estadisticasDe(alumnos, datos.progresos), [alumnos, datos.progresos]);
  const porMision = useMemo(() => (verTesters ? estadisticasDe([...alumnos, ...testers.filter((u) => u.activo)], datos.progresos) : deLaClase), [verTesters, alumnos, testers, deLaClase, datos.progresos]);
  // El aviso en amarillo compara siempre con la clase, se muestren o no los testers.
  const fallosClase = new Map(deLaClase.map((e) => [e.id, e.fallosMedios]));
  // Columnas por alumno: hasta la última misión desbloqueada (o con datos).
  const ultima = Math.max(1, Math.min(NUM_MISIONES, config.desbloqueadoHasta), ...porMision.filter((e) => e.etapas.some((x) => x.hechos)).map((e) => e.numero));
  const columnas = porMision.slice(0, ultima);

  const exportar = () =>
    descargar(
      'estadisticas_cmdquest.csv',
      aCsv(
        ['usuario', 'nombre', 'apellidos', 'rol', 'activo', ...columnas.flatMap((e) => [`m${e.numero}_fallos`, `m${e.numero}_pistas`, `m${e.numero}_minutos`])],
        personas.map((u) => [
          u.usuario,
          u.nombre,
          u.apellidos,
          u.rol,
          u.activo ? 'si' : 'no',
          ...columnas.flatMap((e) => {
            const c = celdaAlumnoMision(datos.progresos[u.uid]?.progreso, e.id);
            return c.empezada ? [c.fallos, c.pistas, c.ms === null ? '' : Math.round(c.ms / 60_000)] : ['', '', ''];
          }),
        ]),
      ),
    );

  return (
    <div className="profesor__columnas estad__columnas">
      {testers.length > 0 && (
        <p>
          <label>
            <input type="checkbox" checked={verTesters} onChange={(e) => setVerTesters(e.target.checked)} /> Mostrar testers ({testers.length})
          </label>
        </p>
      )}
      <section className="profesor__seccion" aria-labelledby="t-est-misiones">
        <h2 id="t-est-misiones">Por misión</h2>
        <p className="acceso__nota">
          Medias de los alumnos activos{verTesters ? ' y los testers' : ''} que han completado cada misión ({verTesters ? 'los desactivados' : 'los desactivados y los testers'} no cuentan). El tiempo es de trabajo: las pausas de más de 3 minutos cuentan como 3. Los
          tiempos y el detalle del tutorial se guardan desde esta versión; lo anterior sale como «—». Pulsa una misión para ver cada paso y reto.
        </p>
        <div className="profesor__scroll">
          <table className="profesor__tabla">
            <thead>
              <tr>
                <th>Misión</th>
                <th className="num">Completada por</th>
                <th className="num">Fallos</th>
                <th className="num">Pistas</th>
                <th className="num">Tiempo</th>
              </tr>
            </thead>
            <tbody>
              {porMision.map((e) => {
                const masFallos = Math.max(0, ...e.etapas.map((x) => x.fallosMedios ?? 0));
                return (
                  <Fragment key={e.id}>
                    <tr>
                      <td>
                        <button type="button" className="profesor__enlace" aria-expanded={abierta === e.id} onClick={() => setAbierta(abierta === e.id ? null : e.id)}>
                          {abierta === e.id ? '▾' : '▸'} {e.numero} · {e.titulo}
                        </button>
                      </td>
                      <td className="num">
                        {e.completadas} de {e.alumnos}
                      </td>
                      <td className="num">{decimal(e.fallosMedios)}</td>
                      <td className="num">{decimal(e.pistasMedias)}</td>
                      <td className="num">{duracion(e.msMedio)}</td>
                    </tr>
                    {abierta === e.id && (
                      <tr className="profesor__detalle">
                        <td colSpan={5}>
                          <table className="profesor__tabla profesor__tabla--detalle">
                            <thead>
                              <tr>
                                <th>Paso o reto</th>
                                <th className="num">Lo han hecho</th>
                                <th className="num">Fallos</th>
                                <th className="num">Pistas</th>
                                <th className="num">Tiempo</th>
                              </tr>
                            </thead>
                            <tbody>
                              {e.etapas.map((x) => (
                                <tr key={x.id} className={masFallos > 0 && x.fallosMedios === masFallos ? 'estad--dificil' : ''}>
                                  <td>
                                    {x.nombre}
                                    {masFallos > 0 && x.fallosMedios === masFallos && <span className="profesor__etiqueta"> donde más se falla</span>}
                                  </td>
                                  <td className="num">{x.hechos}</td>
                                  <td className="num">{decimal(x.fallosMedios)}</td>
                                  <td className="num">{x.tipo === 'reto' ? decimal(x.pistasMedias) : ''}</td>
                                  <td className="num">{duracion(x.msMedio)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="profesor__seccion" aria-labelledby="t-est-alumnos">
        <div className="profesor__fila">
          <h2 id="t-est-alumnos">Por persona</h2>
          <button type="button" className="boton boton--secundario" onClick={exportar} disabled={!personas.length}>
            Exportar CSV
          </button>
        </div>
        <p className="acceso__nota">
          Fallos (tutorial y retos) y tiempo de cada alumno en cada misión. Pulsa un nombre para ver sus misiones y, dentro de cada una,
          cada paso y reto. En amarillo, los alumnos que fallan bastante más que la media de la clase. Después de los activos salen los alumnos desactivados y, si los muestras, los testers; ninguno de ellos cuenta en la media de la clase.
        </p>
        {!personas.length ? (
          <p>Todavía no hay alumnos.</p>
        ) : (
          <div className="profesor__scroll">
            <table className="profesor__tabla estad__matriz">
              <thead>
                <tr>
                  <th>Nombre</th>
                  {columnas.map((e) => (
                    <th key={e.id} className="num" title={e.titulo}>
                      M{e.numero}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {personas.map((u) => (
                  <Fragment key={u.uid}>
                    <tr className={[u.activo ? '' : 'inactivo', u.rol === 'tester' ? 'estad__aparte' : ''].join(' ').trim() || undefined}>
                      <td>
                        <button type="button" className="profesor__enlace" aria-expanded={personaAbierta === u.uid} onClick={() => setPersonaAbierta(personaAbierta === u.uid ? null : u.uid)}>
                          {personaAbierta === u.uid ? '▾' : '▸'} {u.nombre} {u.apellidos}
                        </button>
                        {u.rol === 'tester' && <span className="profesor__etiqueta"> tester</span>}
                        {!u.activo && <span className="profesor__etiqueta"> desactivada</span>}
                      </td>
                      {columnas.map((e) => {
                        const c = celdaAlumnoMision(datos.progresos[u.uid]?.progreso, e.id);
                        if (!c.empezada) return <td key={e.id} className="num estad__vacia">·</td>;
                        const mediaClase = fallosClase.get(e.id) ?? null;
                        const alto = u.rol === 'alumno' && u.activo && mediaClase !== null && c.fallos >= 3 && c.fallos > mediaClase * 1.5;
                        return (
                          <td key={e.id} className={`num${alto ? ' estad--alto' : ''}`} title={`${e.titulo}: ${c.fallos} fallos, ${c.pistas} pistas, ${duracion(c.ms)}${c.completada ? '' : ' (sin terminar)'}`}>
                            <span className="estad__fallos">{c.fallos} f</span>
                            <span className="estad__tiempo">{duracion(c.ms)}</span>
                          </td>
                        );
                      })}
                    </tr>
                    {personaAbierta === u.uid && (
                      <tr className={`profesor__detalle${u.rol === 'tester' ? ' estad__aparte' : ''}`}>
                        <td colSpan={columnas.length + 1}>
                          <DetallePersona progreso={datos.progresos[u.uid]?.progreso} />
                        </td>
                      </tr>
                    )}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
