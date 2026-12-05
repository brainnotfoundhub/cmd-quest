// Sección Prueba del panel (GDD 15): intentos, nota oficial (la mejor), nivel, tareas,
// duración e historial de comandos de cada intento.

import { Fragment, useState } from 'react';
import { TAREAS_PRUEBA } from '../../content/prueba';
import { type IntentoPrueba, duracion } from '../../game/prueba';
import { aCsv } from '../../profesor/csv';
import type { DatosPanel } from '../Profesor';
import { descargar, fechaHora } from './comun';

const ESTADO: Record<IntentoPrueba['estado'], string> = { en_curso: 'En curso', finalizado: 'Finalizado', abandonado: 'Abandonado' };

export function PruebaPanel({ datos }: { datos: DatosPanel }) {
  const [abierto, setAbierto] = useState<string | null>(null);
  const [historial, setHistorial] = useState<{ usuario: string; intento: IntentoPrueba } | null>(null);
  const alumnos = datos.usuarios.filter((u) => u.rol === 'alumno');
  const filas = alumnos.map((u) => ({ u, e: datos.examenes[u.uid] }));
  const conIntentos = filas.filter((f) => f.e?.intentos);

  const exportar = () =>
    descargar(
      'notas_prueba.csv',
      aCsv(
        ['usuario', 'nombre', 'apellidos', 'nota', 'intentos', 'mejor_nivel'],
        filas.map(({ u, e }) => [u.usuario, u.nombre, u.apellidos, e?.intentos ? e.notaOficial.toFixed(1).replace('.', ',') : '', e?.intentos ?? 0, e?.mejorNivel ?? 0]),
      ),
    );

  if (historial) {
    return (
      <section className="profesor__seccion" aria-labelledby="t-historial">
        <button type="button" className="profesor__enlace" onClick={() => setHistorial(null)}>
          ← Volver a la Prueba
        </button>
        <h2 id="t-historial">
          Historial de <code>{historial.usuario}</code> · intento del {fechaHora(historial.intento.inicio)}
        </h2>
        <p>
          {historial.intento.historial.length} órdenes · {historial.intento.reinicios} reinicios de tarea · nota {historial.intento.nota.toFixed(1)}
        </p>
        <div className="profesor__scroll">
          <table className="profesor__tabla profesor__tabla--historial">
            <thead>
              <tr>
                <th>Hora</th>
                <th>Tarea</th>
                <th>Orden</th>
                <th>Resultado</th>
              </tr>
            </thead>
            <tbody>
              {historial.intento.historial.map((h, i) => (
                <tr key={i}>
                  <td>{new Date(h.t).toLocaleTimeString('es-ES')}</td>
                  <td>{h.tarea}</td>
                  <td>
                    <code>{h.cmd}</code>
                  </td>
                  <td className={h.ok ? '' : 'profesor__mal'}>{h.ok ? 'bien' : 'error'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    );
  }

  return (
    <section className="profesor__seccion" aria-labelledby="t-prueba">
      <div className="profesor__fila">
        <h2 id="t-prueba">La Prueba</h2>
        <span>
          {conIntentos.length} de {alumnos.length} alumnos la han intentado
        </span>
        <button type="button" className="boton boton--secundario" onClick={exportar} disabled={!alumnos.length}>
          Exportar notas (CSV)
        </button>
      </div>
      <p className="acceso__nota">
        Nota = puntos de las tareas completadas / {TAREAS_PRUEBA.length === 22 ? 67 : '…'} × 10. La nota oficial es la mejor de todos los intentos. El alumno solo ve el nivel alcanzado.
      </p>
      <div className="profesor__scroll">
        <table className="profesor__tabla">
          <thead>
            <tr>
              <th>Usuario</th>
              <th>Nombre</th>
              <th className="num">Nota oficial</th>
              <th className="num">Intentos</th>
              <th className="num">Mejor nivel</th>
              <th>Último intento</th>
            </tr>
          </thead>
          <tbody>
            {filas.map(({ u, e }) => (
              <Fragment key={u.uid}>
                <tr className={u.activo ? '' : 'inactivo'}>
                  <td>
                    {e?.intentos ? (
                      <button type="button" className="profesor__enlace" aria-expanded={abierto === u.uid} onClick={() => setAbierto(abierto === u.uid ? null : u.uid)}>
                        {abierto === u.uid ? '▾' : '▸'} <code>{u.usuario}</code>
                      </button>
                    ) : (
                      <code>{u.usuario}</code>
                    )}
                  </td>
                  <td>
                    {u.nombre} {u.apellidos}
                  </td>
                  <td className="num">{e?.intentos ? <strong>{e.notaOficial.toFixed(1)}</strong> : '—'}</td>
                  <td className="num">{e?.intentos ?? 0}</td>
                  <td className="num">{e?.intentos ? e.mejorNivel : '—'}</td>
                  <td>{e?.lista[0] ? `${fechaHora(e.lista[0].inicio)} · ${ESTADO[e.lista[0].estado]}` : '—'}</td>
                </tr>
                {abierto === u.uid && e && (
                  <tr className="profesor__detalle">
                    <td colSpan={6}>
                      <table className="profesor__tabla profesor__tabla--detalle">
                        <thead>
                          <tr>
                            <th>Inicio</th>
                            <th>Estado</th>
                            <th className="num">Nota</th>
                            <th className="num">Nivel</th>
                            <th className="num">Tareas</th>
                            <th>Duración</th>
                            <th className="num">Reinicios</th>
                            <th>Historial</th>
                          </tr>
                        </thead>
                        <tbody>
                          {e.lista.map((i) => (
                            <tr key={i.id}>
                              <td>{fechaHora(i.inicio)}</td>
                              <td>{ESTADO[i.estado]}</td>
                              <td className="num">{i.nota.toFixed(1)}</td>
                              <td className="num">{i.nivelAlcanzado}</td>
                              <td className="num">
                                {i.tareasCompletadas.length}/{TAREAS_PRUEBA.length}
                              </td>
                              <td>{i.estado === 'en_curso' ? 'en curso' : duracion(i)}</td>
                              <td className="num">{i.reinicios}</td>
                              <td>
                                <button type="button" className="profesor__enlace" onClick={() => setHistorial({ usuario: u.usuario, intento: i })}>
                                  Ver ({i.historial.length})
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
