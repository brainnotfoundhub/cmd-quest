// Pestaña «Progreso» del panel del profesor: lo que ha conseguido cada alumno.

import { Fragment, useState } from 'react';
import { aCsv } from '../../profesor/csv';
import { cifrasAlumno, detalleAlumno } from '../../profesor/estadisticas';
import type { DatosPanel } from '../Profesor';
import { descargar, fechaHora } from './comun';

export function Alumnos({ datos }: { datos: DatosPanel }) {
  const [abierto, setAbierto] = useState<string | null>(null);
  const [verInactivos, setVerInactivos] = useState(false);
  const alumnos = datos.usuarios.filter((u) => u.rol === 'alumno' && (verInactivos || u.activo));
  const filas = alumnos.map((u) => ({
    u,
    c: cifrasAlumno(datos.progresos[u.uid]?.progreso),
    ultima: datos.progresos[u.uid]?.ultimaActividad ?? null,
    nota: datos.examenes[u.uid]?.intentos ? datos.examenes[u.uid].notaOficial : null,
  }));

  const exportar = () =>
    descargar(
      'alumnos_cmdquest.csv',
      aCsv(
        ['usuario', 'nombre', 'apellidos', 'alias', 'rango', 'xp', 'misiones', 'estrellas', 'errores', 'pistas', 'ultima_actividad', 'nota_prueba', 'estrellas_extra'],
        filas.map(({ u, c, ultima, nota }) => [u.usuario, u.nombre, u.apellidos, u.alias, c.rango, c.xp, c.completadas, c.estrellas, c.errores, c.pistas, ultima ? new Date(ultima).toISOString() : '', nota ?? '', c.extras]),
      ),
    );

  return (
    <section className="profesor__seccion" aria-labelledby="t-alumnos">
      <div className="profesor__fila">
        <h2 id="t-alumnos">Progreso de los alumnos ({alumnos.length})</h2>
        <label>
          <input type="checkbox" checked={verInactivos} onChange={(e) => setVerInactivos(e.target.checked)} /> Ver también las cuentas desactivadas
        </label>
        <button type="button" className="boton boton--secundario" onClick={exportar} disabled={!filas.length}>
          Exportar CSV
        </button>
      </div>
      {!filas.length ? (
        <p>Todavía no hay alumnos. Dalos de alta en la pestaña Usuarios.</p>
      ) : (
        <div className="profesor__scroll">
          <table className="profesor__tabla">
            <thead>
              <tr>
                <th>Usuario</th>
                <th>Nombre</th>
                <th>Alias</th>
                <th>Rango</th>
                <th className="num">XP</th>
                <th className="num">Misiones</th>
                <th className="num">Estrellas</th>
                <th className="num">Extra</th>
                <th className="num">Errores</th>
                <th className="num">Pistas</th>
                <th>Última actividad</th>
                <th className="num">Prueba</th>
              </tr>
            </thead>
            <tbody>
              {filas.map(({ u, c, ultima, nota }) => (
                <Fragment key={u.uid}>
                  <tr className={u.activo ? '' : 'inactivo'}>
                    <td>
                      <button
                        type="button"
                        className="profesor__enlace"
                        aria-expanded={abierto === u.uid}
                        onClick={() => setAbierto(abierto === u.uid ? null : u.uid)}
                      >
                        {abierto === u.uid ? '▾' : '▸'} <code>{u.usuario}</code>
                      </button>
                    </td>
                    <td>
                      {u.nombre} {u.apellidos}
                      {!u.activo && <span className="profesor__etiqueta"> desactivada</span>}
                    </td>
                    <td>{u.alias}</td>
                    <td>{c.rango}</td>
                    <td className="num">{c.xp}</td>
                    <td className="num">{c.completadas}</td>
                    <td className="num">{c.estrellas}</td>
                    <td className="num">{c.extras}</td>
                    <td className="num">{c.errores}</td>
                    <td className="num">{c.pistas}</td>
                    <td>{fechaHora(ultima)}</td>
                    <td className="num">{nota === null ? '—' : nota.toFixed(1)}</td>
                  </tr>
                  {abierto === u.uid && (
                    <tr className="profesor__detalle">
                      <td colSpan={12}>
                        <Detalle progreso={datos.progresos[u.uid]?.progreso} />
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
  );
}

function Detalle({ progreso }: { progreso: Parameters<typeof detalleAlumno>[0] }) {
  return (
    <table className="profesor__tabla profesor__tabla--detalle">
      <thead>
        <tr>
          <th>Misión</th>
          <th>Estado</th>
          <th className="num">Retos</th>
          <th className="num">XP</th>
          <th className="num">Estrellas</th>
          <th className="num">Errores</th>
          <th className="num">Pistas</th>
        </tr>
      </thead>
      <tbody>
        {detalleAlumno(progreso).map((d) => (
          <tr key={d.numero}>
            <td>
              {d.numero} · {d.titulo}
            </td>
            <td>{d.completada ? 'Completada' : d.retosHechos || d.tutorialHecho ? 'En curso' : '—'}</td>
            <td className="num">
              {d.retosHechos}/{d.retos}
            </td>
            <td className="num">{d.xp}</td>
            <td className="num">
              {d.completada ? '★'.repeat(d.estrellas) : '—'}
              {d.extra && (
                <span className="extra-color" title="Reto extra superado">
                  {' '}
                  ★<span className="visualmente-oculto"> y la extra</span>
                </span>
              )}
            </td>
            <td className="num">{d.errores}</td>
            <td className="num">{d.pistas}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
