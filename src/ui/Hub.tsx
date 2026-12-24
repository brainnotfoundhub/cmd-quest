// Mapa de misiones (GDD 4.2), estilo «La nave»: puente de mando con la tripulación, el mapa de la
// Matrix en un monitor y el informe de la misión elegida. Con cuentas (F5), el profesor desbloquea
// las misiones y el mapa se actualiza al momento. Sin Firebase configurado, modo local.

import { useState } from 'react';
import { Link } from 'react-router';
import { MISIONES, NUMERO_PRUEBA } from '../content/missions';
import { EXTRAS } from '../content/missions/extras';
import { type Acceso, misionAccesible } from '../game/acceso';
import { contarExtras, extraActivo, extraHecho, extraVisible } from '../game/extras';
import { progresoDe } from '../game/progreso';
import { Avatar } from './avatar/Avatar';
import { useDatos } from './contexto';
import { Estrellas } from './Estrellas';
import './Hub.css';
import { TRIPULACION, contactoDe, puntoMapa } from './nave/tripulacion';
import { Tecleado } from './Tecleado';
import { cambiarTodasAbiertas, useTodasAbiertas } from './todasAbiertas';
import { useTitulo } from './titulo';

const TEXTO_BLOQUEO: Record<Exclude<Acceso, 'ok'>, string> = {
  profesor: 'Bloqueada por el profesor',
  previa: 'Completa la misión anterior',
};

type Estado = 'completada' | 'bloqueada' | 'en-curso' | 'disponible';

interface Punto {
  numero: number;
  titulo: string;
  texto: string;
  estado: Estado;
  acceso: Acceso;
  ruta: string;
  boton: string;
  estrellas: number;
  prueba: boolean;
  /** Reto extra: `null` si no se enseña (misión sin completar o desactivado por el profesor). */
  extra: { titulo: string; ruta: string; hecho: boolean } | null;
  extraHecho: boolean;
}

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

  const puntos: Punto[] = MISIONES.map((m) => {
    const pm = progresoDe(progreso, m.id);
    const a = acceso(m.numero);
    const hecho = extraHecho(progreso, m.id);
    const verExtra = todas || profesor || extraVisible({ acceso: a, activo: extraActivo(config, m.numero), mision: pm });
    const enCurso = !pm.completada && (pm.tutorialHecho || Object.keys(pm.retos).length > 0);
    return {
      numero: m.numero,
      titulo: m.titulo,
      texto: m.introduccion,
      estado: pm.completada ? 'completada' : a !== 'ok' ? 'bloqueada' : enCurso ? 'en-curso' : 'disponible',
      acceso: a,
      ruta: `/mision/${m.id}`,
      boton: pm.completada ? 'Repetir' : enCurso ? 'Continuar' : 'Conectar a la Matrix',
      estrellas: pm.completada ? pm.estrellas : 0,
      prueba: false,
      extra: verExtra ? { titulo: EXTRAS[m.id].titulo, ruta: `/extra/${m.id}`, hecho } : null,
      extraHecho: hecho,
    };
  });
  const mejorNivel = progreso.mejorNivelPrueba ?? 0;
  const accesoPrueba = acceso(NUMERO_PRUEBA);
  const pruebaEnCurso = !!progreso.pruebaEnCurso;
  puntos.push({
    numero: NUMERO_PRUEBA,
    titulo: 'La Prueba',
    texto: `El examen final: 22 tareas en 5 niveles, sin ayuda.${mejorNivel > 0 ? ` Tu mejor nivel: ${mejorNivel} de 5.` : ''}`,
    estado: mejorNivel >= 5 ? 'completada' : accesoPrueba !== 'ok' ? 'bloqueada' : pruebaEnCurso || mejorNivel > 0 ? 'en-curso' : 'disponible',
    acceso: accesoPrueba,
    ruta: '/prueba',
    boton: pruebaEnCurso ? 'Continuar' : mejorNivel > 0 ? 'Repetir' : 'Empezar La Prueba',
    estrellas: 0,
    prueba: true,
    extra: null,
    extraHecho: false,
  });

  const porDefecto = siguiente?.numero ?? (hechas === MISIONES.length ? NUMERO_PRUEBA : 1);
  const [elegida, setElegida] = useState<number | null>(null);
  /** Se ha elegido la estrella (el reto extra) y no la misión. */
  const [enExtra, setEnExtra] = useState(false);
  const elegir = (numero: number, extra: boolean) => {
    setElegida(numero);
    setEnExtra(extra);
  };
  const extras = contarExtras(progreso);
  const hayExtras = extras > 0 || puntos.some((p) => p.extra);
  const sel = puntos.find((p) => p.numero === (elegida ?? porDefecto)) ?? puntos[0];
  const extraElegido = enExtra ? sel.extra : null;
  const alcanzada = Math.max(1, ...puntos.filter((p) => p.acceso === 'ok').map((p) => p.numero));

  return (
    <main className="nave">
      <section className="nave__estado" aria-label="Estado">
        <Tecleado lineas={[saludo, objetivo]} />
        <BarraProgreso hechas={hechas} total={MISIONES.length} />
        {hayExtras && (
          <p className="hub__barra">
            EXTRAS {extras > 0 && <span className="extra-color" aria-hidden="true">{'★'.repeat(extras)} </span>}
            {extras}/{MISIONES.length}
          </p>
        )}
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

      <div className="nave__puente">
        <aside className="nave__tripulacion" aria-label="Tripulación">
          <h2 className="nave__rotulo">Tripulación</h2>
          <ul>
            {TRIPULACION.map((t) => {
              const activo = t.desde <= alcanzada;
              return (
                <li key={t.nombre} className={activo ? 'tripulante' : 'tripulante tripulante--ausente'}>
                  <span className="tripulante__retrato">
                    {activo ? <Avatar variante={t.avatar} hablando={false} ancho={44} /> : <span aria-hidden="true">?</span>}
                  </span>
                  <span>
                    <span className="tripulante__nombre">{activo ? t.nombre : '???'}</span>
                    <span className="tripulante__papel">{activo ? t.papel : `Aparece en la misión ${String(t.desde).padStart(2, '0')}`}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        </aside>

        <section className="nave__monitor" aria-label="Mapa de la Matrix">
          <div className="crt">
            <p className="crt__rotulo">Mapa de la Matrix · elige punto de entrada</p>
            <svg className="crt__ruta" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              <polyline points={puntos.map((_, i) => puntoMapa(i).join(',')).join(' ')} vectorEffect="non-scaling-stroke" />
            </svg>
            <ol className="crt__puntos">
              {puntos.map((p, i) => {
                const [x, y] = puntoMapa(i);
                const clases = [
                  'punto',
                  `punto--${p.estado}`,
                  p.numero === sel.numero && !extraElegido ? 'punto--elegido' : '',
                  p.prueba ? 'punto--prueba' : '',
                  x > 70 ? 'punto--izquierda' : '',
                ].join(' ');
                return (
                  <li key={p.numero} className={clases} style={{ left: `${x}%`, top: `${y}%` }}>
                    <button
                      type="button"
                      onClick={() => elegir(p.numero, false)}
                      aria-pressed={p.numero === sel.numero && !extraElegido}
                      aria-label={`${p.prueba ? 'La Prueba' : `Misión ${p.numero}: ${p.titulo}`} (${p.estado.replace('-', ' ')})`}
                    >
                      <span className="punto__marca" aria-hidden="true" />
                      <span className="punto__texto" aria-hidden="true">
                        {String(p.numero).padStart(2, '0')}
                        <span className="punto__nombre"> {p.titulo}</span>
                      </span>
                    </button>
                    {p.extra && (
                      <button
                        type="button"
                        className={`punto__extra${p.extra.hecho ? ' punto__extra--hecho' : ''}${extraElegido && p.numero === sel.numero ? ' punto__extra--elegido' : ''}`}
                        onClick={() => elegir(p.numero, true)}
                        aria-pressed={extraElegido !== null && p.numero === sel.numero}
                        aria-label={`Reto extra de la misión ${p.numero}: ${p.extra.titulo} (${p.extra.hecho ? 'conseguido' : 'disponible'})`}
                        title="Reto extra"
                      >
                        {p.extra.hecho ? '★' : '☆'}
                      </button>
                    )}
                  </li>
                );
              })}
            </ol>
          </div>
          <p className="nave__leyenda" aria-hidden="true">
            <span className="punto--completada">◆</span> completada <span className="punto--disponible">◆</span> disponible{' '}
            <span className="punto--bloqueada">◆</span> bloqueada <span className="punto--prueba">◆</span> La Prueba
            {puntos.some((p) => p.extra) && (
              <>
                {' '}
                <span className="extra-color">☆</span> reto extra <span className="extra-color">★</span> extra conseguido
              </>
            )}
          </p>
        </section>

        <aside className="nave__informe" aria-label="Informe de misión" aria-live="polite">
          <h2 className="nave__rotulo">Informe de misión</h2>
          {extraElegido ? (
            <InformeExtra numero={sel.numero} extra={extraElegido} />
          ) : (
            <>
              <p className="informe__numero">{sel.prueba ? 'Examen final' : `Misión ${String(sel.numero).padStart(2, '0')}`}</p>
              <h3 className="informe__titulo">{sel.titulo}</h3>
              <p className="informe__texto">{sel.texto}</p>
              <dl className="informe__datos">
                <dt>Estado</dt>
                <dd>
                  {
                    { completada: 'Completada', bloqueada: 'Bloqueada', 'en-curso': 'En curso', disponible: 'Disponible' }[sel.estado]
                  }
                  {sel.estrellas > 0 && (
                    <>
                      {' '}
                      <Estrellas n={sel.estrellas} extra={sel.extraHecho ? 'conseguida' : sel.extra ? 'pendiente' : undefined} />
                    </>
                  )}
                </dd>
                {!sel.prueba && (
                  <>
                    <dt>Contacto</dt>
                    <dd>{contactoDe(sel.numero)}</dd>
                  </>
                )}
              </dl>
              <div className="informe__accion">
                {sel.acceso === 'ok' ? (
                  <Link to={sel.ruta} className={sel.estado === 'completada' ? 'boton boton--secundario informe__boton' : 'boton informe__boton'}>
                    {sel.boton}
                  </Link>
                ) : (
                  <p className="hub__bloqueo">
                    <span aria-hidden="true">🔒 </span>
                    {TEXTO_BLOQUEO[sel.acceso]}
                  </p>
                )}
                {sel.extra && (
                  <button type="button" className="boton boton--extra-secundario informe__boton" onClick={() => elegir(sel.numero, true)}>
                    {sel.extra.hecho ? '★ Extra conseguido' : '☆ Ver reto extra'}
                  </button>
                )}
              </div>
            </>
          )}
        </aside>
      </div>

      {local && (
        <section className="hub__profesor" aria-label="Opciones de prueba">
          <label>
            <input type="checkbox" checked={todas} onChange={(e) => cambiarTodasAbiertas(e.target.checked)} /> Abrir todas las misiones (para
            revisar el contenido)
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

/** Informe del reto extra de una misión, al pulsar su estrella. */
function InformeExtra({ numero, extra }: { numero: number; extra: NonNullable<Punto['extra']> }) {
  return (
    <>
      <p className="informe__numero extra-color">
        {extra.hecho ? '★' : '☆'} Extra · Misión {String(numero).padStart(2, '0')}
      </p>
      <h3 className="informe__titulo">{extra.titulo}</h3>
      <p className="informe__texto">
        Un reto opcional y más difícil, sin guía ni pistas. Solo necesitas lo que has aprendido hasta esta misión.
      </p>
      <dl className="informe__datos">
        <dt>Estado</dt>
        <dd>{extra.hecho ? 'Conseguido' : 'Disponible'}</dd>
        <dt>Premio</dt>
        <dd className="extra-color">★ 1 estrella extra</dd>
      </dl>
      <div className="informe__accion">
        <Link to={extra.ruta} className={`boton informe__boton ${extra.hecho ? 'boton--extra-secundario' : 'boton--extra'}`}>
          {extra.hecho ? 'Repetir' : 'Aceptar el reto extra'}
        </Link>
      </div>
    </>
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
