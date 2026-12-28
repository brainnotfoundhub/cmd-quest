// Estadísticas del panel del profesor: fallos y tiempo por misión (con desglose por paso del
// tutorial y por reto) y por alumno. Todo sale del progreso que ya se lee; no hay lecturas extra.

import { Fragment, useMemo, useState } from 'react';
import { MISIONES, NUM_MISIONES } from '../../content/missions';
import type { ConfigGlobal } from '../../firebase/modelo';
import { aCsv } from '../../profesor/csv';
import { celdaAlumnoMision, duracion, estadisticasMisiones } from '../../profesor/estadisticas';
import type { DatosPanel } from '../Profesor';
import { tituloPaso } from '../tecleo';
import { descargar } from './comun';

const PASOS = new Map(MISIONES.flatMap((m) => m.tutorial.map((p) => [p.id, tituloPaso(p)] as const)));
const decimal = (x: number | null) => (x === null ? '—' : x.toLocaleString('es-ES', { maximumFractionDigits: 1 }));

export function Estadisticas({ datos, config }: { datos: DatosPanel; config: ConfigGlobal }) {
  const [abierta, setAbierta] = useState<string | null>(null);
  const [verTesters, setVerTesters] = useState(false);
  // Alumnos activos, después los desactivados y, al final, los testers si se piden. Solo los alumnos
  // activos cuentan en las medias (una cuenta desactivada puede ser la vieja de un progreso migrado).
  // Los profesores no salen.
  const porApellido = (a: { apellidos: string }, b: { apellidos: string }) => a.apellidos.localeCompare(b.apellidos, 'es');
  const alumnos = useMemo(() => datos.usuarios.filter((u) => u.rol === 'alumno' && u.activo).sort(porApellido), [datos.usuarios]);
  const inactivos = useMemo(() => datos.usuarios.filter((u) => u.rol === 'alumno' && !u.activo).sort(porApellido), [datos.usuarios]);
  const testers = useMemo(() => datos.usuarios.filter((u) => u.rol === 'tester').sort(porApellido), [datos.usuarios]);
  const personas = [...alumnos, ...inactivos, ...(verTesters ? testers : [])];
  const progresos = useMemo(() => alumnos.map((u) => datos.progresos[u.uid]?.progreso), [alumnos, datos.progresos]);
  const porMision = useMemo(() => estadisticasMisiones(progresos, (id) => PASOS.get(id) ?? id), [progresos]);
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
      <section className="profesor__seccion" aria-labelledby="t-est-misiones">
        <h2 id="t-est-misiones">Por misión</h2>
        <p className="acceso__nota">
          Medias de los alumnos activos que han completado cada misión (los desactivados y los testers no cuentan). El tiempo es de trabajo: las pausas de más de 3 minutos cuentan como 3. Los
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
          {testers.length > 0 && (
            <label>
              <input type="checkbox" checked={verTesters} onChange={(e) => setVerTesters(e.target.checked)} /> Mostrar testers ({testers.length})
            </label>
          )}
          <button type="button" className="boton boton--secundario" onClick={exportar} disabled={!personas.length}>
            Exportar CSV
          </button>
        </div>
        <p className="acceso__nota">
          Fallos (tutorial y retos) y tiempo de cada alumno en cada misión. En amarillo, los alumnos que fallan bastante más que la media de la clase. Después
          de los activos salen los alumnos desactivados y, si los muestras, los testers; ninguno de ellos cuenta en las medias.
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
                  <tr key={u.uid} className={[u.activo ? '' : 'inactivo', u.rol === 'tester' ? 'estad__aparte' : ''].join(' ').trim() || undefined}>
                    <td>
                      {u.nombre} {u.apellidos}
                      {u.rol === 'tester' && <span className="profesor__etiqueta"> tester</span>}
                      {!u.activo && <span className="profesor__etiqueta"> desactivada</span>}
                    </td>
                    {columnas.map((e) => {
                      const c = celdaAlumnoMision(datos.progresos[u.uid]?.progreso, e.id);
                      if (!c.empezada) return <td key={e.id} className="num estad__vacia">·</td>;
                      const alto = u.rol === 'alumno' && u.activo && e.fallosMedios !== null && c.fallos >= 3 && c.fallos > e.fallosMedios * 1.5;
                      return (
                        <td key={e.id} className={`num${alto ? ' estad--alto' : ''}`} title={`${e.titulo}: ${c.fallos} fallos, ${c.pistas} pistas, ${duracion(c.ms)}${c.completada ? '' : ' (sin terminar)'}`}>
                          <span className="estad__fallos">{c.fallos} f</span>
                          <span className="estad__tiempo">{duracion(c.ms)}</span>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
