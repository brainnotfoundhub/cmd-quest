// Mapa de misiones (GDD 4.2). En la F4 no hay cuentas: el progreso se guarda en este navegador
// y el profesor aún no desbloquea misiones (llega con Firebase en la F5).

import { useState } from 'react';
import { Link } from 'react-router';
import { APP_NAME } from '../config';
import { MISIONES } from '../content/missions';
import { cargarProgreso, guardarProgreso, progresoDe, progresoVacio, rango, xpTotal } from '../game/progreso';
import { Estrellas } from './Estrellas';
import './Hub.css';

const CLAVE_TODAS = 'cmdq:local:todasAbiertas';

export function Hub() {
  const [progreso, setProgreso] = useState(cargarProgreso);
  const [todas, setTodas] = useState(() => localStorage.getItem(CLAVE_TODAS) === '1');
  const numeroDe = (id: string) => MISIONES.find((m) => m.id === id)?.numero ?? 0;

  return (
    <main className="hub">
      <header className="hub__cabecera">
        <h1>{APP_NAME}</h1>
        <dl className="hub__datos">
          <div>
            <dt>Rango</dt>
            <dd>{rango(progreso, numeroDe)}</dd>
          </div>
          <div>
            <dt>XP</dt>
            <dd>{xpTotal(progreso)}</dd>
          </div>
        </dl>
        <Link to="/laboratorio" className="boton boton--secundario">
          Laboratorio
        </Link>
      </header>

      <p className="hub__aviso" role="note">
        Versión de prueba sin cuentas: el progreso se guarda solo en este navegador. Las cuentas, el desbloqueo por el
        profesor y la Prueba final llegan en las siguientes fases.
      </p>

      <ol className="hub__lista">
        {MISIONES.map((m, i) => {
          const pm = progresoDe(progreso, m.id);
          const anterior = i === 0 || progresoDe(progreso, MISIONES[i - 1].id).completada;
          const abierta = anterior || todas;
          const enCurso = !pm.completada && (pm.tutorialHecho || Object.keys(pm.retos).length > 0);
          const estado = pm.completada ? 'completada' : !abierta ? 'bloqueada' : enCurso ? 'en-curso' : 'disponible';
          return (
            <li key={m.id} className={`hub__mision hub__mision--${estado}`}>
              <span className="hub__numero">{String(m.numero).padStart(2, '0')}</span>
              <div className="hub__info">
                <h2>{m.titulo}</h2>
                <p>{m.introduccion}</p>
              </div>
              <div className="hub__estado">
                {pm.completada && <Estrellas n={pm.estrellas} />}
                {abierta ? (
                  <Link to={`/mision/${m.id}`} className="boton">
                    {pm.completada ? 'Repetir' : enCurso ? 'Continuar' : 'Empezar'}
                  </Link>
                ) : (
                  <span className="hub__bloqueo">
                    <span aria-hidden="true">🔒 </span>Completa la misión anterior
                  </span>
                )}
              </div>
            </li>
          );
        })}
        <li className="hub__mision hub__mision--bloqueada">
          <span className="hub__numero">13</span>
          <div className="hub__info">
            <h2>La Prueba</h2>
            <p>El examen final. Llegará en la fase F8.</p>
          </div>
          <div className="hub__estado">
            <span className="hub__bloqueo">
              <span aria-hidden="true">🔒 </span>Bloqueada por el profesor
            </span>
          </div>
        </li>
      </ol>

      <section className="hub__profesor" aria-label="Opciones de prueba">
        <label>
          <input
            type="checkbox"
            checked={todas}
            onChange={(e) => {
              setTodas(e.target.checked);
              localStorage.setItem(CLAVE_TODAS, e.target.checked ? '1' : '0');
            }}
          />{' '}
          Abrir todas las misiones (para revisar el contenido)
        </label>
        <button
          type="button"
          className="boton boton--secundario"
          onClick={() => {
            if (!window.confirm('¿Borrar todo el progreso guardado en este navegador?')) return;
            const vacio = progresoVacio();
            guardarProgreso(vacio);
            setProgreso(vacio);
          }}
        >
          Borrar mi progreso
        </button>
      </section>
    </main>
  );
}
