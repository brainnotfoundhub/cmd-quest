// Mapa de misiones (GDD 4.2). Con cuentas (F5), el profesor desbloquea las misiones y el mapa
// se actualiza al momento. Sin Firebase configurado, modo local: progreso en el navegador.

import { Link } from 'react-router';
import { MISIONES, NUMERO_PRUEBA } from '../content/missions';
import { type Acceso, misionAccesible } from '../game/acceso';
import { progresoDe } from '../game/progreso';
import { useDatos } from './contexto';
import { Estrellas } from './Estrellas';
import './Hub.css';
import { Tecleado } from './Tecleado';
import { cambiarTodasAbiertas, useTodasAbiertas } from './todasAbiertas';
import { useTitulo } from './titulo';

const TEXTO_BLOQUEO: Record<Exclude<Acceso, 'ok'>, string> = {
  profesor: 'Bloqueada por el profesor',
  previa: 'Completa la misión anterior',
};

export function Hub() {
  const { sesion, progreso, config, borrarProgresoLocal } = useDatos();
  useTitulo('Mapa');
  const local = sesion.t === 'local';
  const usuario = sesion.t === 'dentro' ? sesion.usuario : null;
  const profesor = usuario?.rol === 'profesor';
  const todas = useTodasAbiertas(local);
  // Modo local: sin límite del profesor. El profesor entra en todas para revisarlas.
  const limite = local || profesor ? NUMERO_PRUEBA : (config?.desbloqueadoHasta ?? 0);
  const acceso = (n: number): Acceso => (todas || profesor ? 'ok' : misionAccesible(n, limite, progreso));

  const hechas = MISIONES.filter((m) => progresoDe(progreso, m.id).completada).length;
  const siguiente = MISIONES.find((m) => acceso(m.numero) === 'ok' && !progresoDe(progreso, m.id).completada);
  const saludo = usuario ? `Conexión establecida. Hola, ${usuario.alias}.` : 'Conexión establecida. Hola, operador.';
  const objetivo = siguiente
    ? `Siguiente objetivo: misión ${String(siguiente.numero).padStart(2, '0')} · ${siguiente.titulo}.`
    : hechas === MISIONES.length
      ? 'Todas las misiones completadas. Te espera La Prueba.'
      : 'Esperando a que el profesor abra la siguiente misión.';

  return (
    <main className="hub">
      <section className="hub__consola" aria-label="Estado">
        <Tecleado lineas={[saludo, objetivo]} />
        <BarraProgreso hechas={hechas} total={MISIONES.length} />
      </section>

      {local && (
        <p className="hub__aviso" role="note">
          Versión de prueba sin cuentas: el progreso se guarda solo en este navegador.
        </p>
      )}
      {profesor && (
        <p className="hub__aviso" role="note">
          Como profesor puedes entrar en todas las misiones. Los alumnos tienen desbloqueadas hasta la {config?.desbloqueadoHasta ?? 0}.
        </p>
      )}

      <ol className="hub__lista">
        {MISIONES.map((m, i) => {
          const pm = progresoDe(progreso, m.id);
          const a = acceso(m.numero);
          const enCurso = !pm.completada && (pm.tutorialHecho || Object.keys(pm.retos).length > 0);
          const estado = pm.completada ? 'completada' : a !== 'ok' ? 'bloqueada' : enCurso ? 'en-curso' : 'disponible';
          return (
            <li
              key={m.id}
              className={`hub__mision hub__mision--${estado}${m === siguiente ? ' hub__mision--siguiente' : ''}`}
              style={{ animationDelay: `${i * 40}ms` }}
            >
              <span className="hub__numero">{String(m.numero).padStart(2, '0')}</span>
              <div className="hub__info">
                <h2>{m.titulo}</h2>
                <p>{m.introduccion}</p>
              </div>
              <div className="hub__estado">
                {(pm.completada || m === siguiente) && (
                  <span className="hub__marcas">
                    {pm.completada && <span className="hub__etiqueta">Completada</span>}
                    {m === siguiente && <span className="hub__etiqueta hub__etiqueta--siguiente">▶ Siguiente</span>}
                    {pm.completada && <Estrellas n={pm.estrellas} />}
                  </span>
                )}
                {a === 'ok' ? (
                  <Link to={`/mision/${m.id}`} className={pm.completada ? 'boton boton--secundario' : 'boton'}>
                    {pm.completada ? 'Repetir' : enCurso ? 'Continuar' : 'Empezar'}
                  </Link>
                ) : (
                  <span className="hub__bloqueo">
                    <span aria-hidden="true">🔒 </span>
                    {TEXTO_BLOQUEO[a]}
                  </span>
                )}
              </div>
            </li>
          );
        })}
        <MisionPrueba acceso={acceso(NUMERO_PRUEBA)} mejorNivel={progreso.mejorNivelPrueba ?? 0} enCurso={!!progreso.pruebaEnCurso} />
      </ol>

      {local && (
        <section className="hub__profesor" aria-label="Opciones de prueba">
          <label>
            <input
              type="checkbox"
              checked={todas}
              onChange={(e) => cambiarTodasAbiertas(e.target.checked)}
            />{' '}
            Abrir todas las misiones (para revisar el contenido)
          </label>
          <button
            type="button"
            className="boton boton--secundario"
            onClick={() => {
              if (window.confirm('¿Borrar todo el progreso guardado en este navegador?')) borrarProgresoLocal();
            }}
          >
            Borrar mi progreso
          </button>
        </section>
      )}
    </main>
  );
}

/** Barra de progreso de estilo consola: [██████░░░░░░] 5/13 */
function BarraProgreso({ hechas, total }: { hechas: number; total: number }) {
  const ancho = 24;
  const llenos = Math.round((hechas / total) * ancho);
  return (
    <p className="hub__barra" role="img" aria-label={`Progreso: ${hechas} de ${total} misiones`}>
      <span aria-hidden="true">
        PROGRESO [<span className="hub__barra-llena">{'█'.repeat(llenos)}</span>
        <span className="hub__barra-vacia">{'░'.repeat(ancho - llenos)}</span>] {hechas}/{total}
      </span>
    </p>
  );
}

/** La Prueba en el mapa (detrás de la última misión): solo el nivel alcanzado, nunca la nota. */
function MisionPrueba({ acceso, mejorNivel, enCurso }: { acceso: Acceso; mejorNivel: number; enCurso: boolean }) {
  const estado = mejorNivel >= 5 ? 'completada' : acceso !== 'ok' ? 'bloqueada' : enCurso || mejorNivel > 0 ? 'en-curso' : 'disponible';
  return (
    <li className={`hub__mision hub__mision--${estado}`}>
      <span className="hub__numero">{NUMERO_PRUEBA}</span>
      <div className="hub__info">
        <h2>La Prueba</h2>
        <p>El examen final: 22 tareas en 5 niveles, sin ayuda. {mejorNivel > 0 && `Tu mejor nivel: ${mejorNivel} de 5.`}</p>
      </div>
      <div className="hub__estado">
        {acceso === 'ok' ? (
          <Link to="/prueba" className="boton">
            {enCurso ? 'Continuar' : mejorNivel > 0 ? 'Repetir' : 'Empezar'}
          </Link>
        ) : (
          <span className="hub__bloqueo">
            <span aria-hidden="true">🔒 </span>
            {TEXTO_BLOQUEO[acceso]}
          </span>
        )}
      </div>
    </li>
  );
}
