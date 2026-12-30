// Mapa de misiones (GDD 4.2), estilo «La nave»: un monitor con la red de misiones dibujada como un
// plano de metro sobre la ciudad y, debajo, el informe de la misión elegida. Con cuentas (F5), el profesor desbloquea
// las misiones y el mapa se actualiza al momento. Sin Firebase configurado, modo local.

import { type MouseEvent, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { MISIONES, NUMERO_PRUEBA } from '../content/missions';
import { EXTRAS } from '../content/missions/extras';
import { type Acceso, misionAccesible } from '../game/acceso';
import { contarExtras, extraActivo, extraHecho, extraVisible } from '../game/extras';
import { progresoDe } from '../game/progreso';
import { useDatos } from './contexto';
import { Estrellas } from './Estrellas';
import './Hub.css';
import { movimientoReducido } from './movimiento';
import { PlanoMetro } from './nave/PlanoMetro';
import { contactoDe } from './nave/tripulacion';
import { Tecleado } from './Tecleado';
import { cambiarTodasAbiertas, useTodasAbiertas } from './todasAbiertas';
import { useTitulo } from './titulo';

const TEXTO_BLOQUEO: Record<Exclude<Acceso, 'ok'>, string> = {
  profesor: 'Bloqueada por el profesor',
  previa: 'Completa la misión anterior',
};

/** Lo que tarda el plano en acercarse a la estación antes de abrir la misión. */
const MS_CONEXION = 850;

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
  const pendiente = puntos.find((p) => p.acceso === 'ok' && p.estado !== 'completada');
  const { entrando, conectar } = useConexion();

  return (
    <main className="nave">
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

      <div className="crt nave__monitor">
        <section className="nave__estado" aria-label="Estado">
          <Tecleado lineas={[objetivo]} />
          <BarraProgreso hechas={hechas} total={MISIONES.length} />
          {hayExtras && (
            <p className="nave__extras extra-color" role="img" aria-label={`Retos extra: ${extras} de ${MISIONES.length}`}>
              ★ {extras}/{MISIONES.length}
            </p>
          )}
        </section>

        <section aria-label="Mapa de misiones">
          <PlanoMetro
            paradas={puntos}
            elegida={sel.numero}
            enExtra={extraElegido !== null}
            siguiente={pendiente?.numero ?? null}
            entrando={entrando}
            alElegir={elegir}
          />
        </section>

        <section className="informe" aria-label="Informe de misión" aria-live="polite">
          {extraElegido ? (
            <InformeExtra numero={sel.numero} extra={extraElegido} alConectar={conectar} />
          ) : (
            <>
              <div>
                <p className="informe__numero">{sel.prueba ? 'Examen final' : `Misión ${String(sel.numero).padStart(2, '0')}`}</p>
                <h2 className="informe__titulo">{sel.titulo}</h2>
              </div>
              <div>
                <p className="informe__texto">{sel.texto}</p>
                <p className="informe__datos">
                  {{ completada: 'Completada', bloqueada: 'Bloqueada', 'en-curso': 'En curso', disponible: 'Disponible' }[sel.estado]}
                  {sel.estrellas > 0 && (
                    <>
                      {' '}
                      <Estrellas n={sel.estrellas} extra={sel.extraHecho ? 'conseguida' : sel.extra ? 'pendiente' : undefined} />
                    </>
                  )}
                  {!sel.prueba && <span> · Contacto: {contactoDe(sel.numero)}</span>}
                </p>
              </div>
              <div className="informe__accion">
                {sel.extra && (
                  <button type="button" className="boton boton--extra-secundario informe__boton" onClick={() => elegir(sel.numero, true)}>
                    {sel.extra.hecho ? '★ Extra conseguido' : '☆ Ver reto extra'}
                  </button>
                )}
                {sel.acceso === 'ok' ? (
                  <Link
                    to={sel.ruta}
                    onClick={(e) => conectar(e, sel.ruta)}
                    className={sel.estado === 'completada' ? 'boton boton--secundario informe__boton' : 'boton informe__boton'}
                  >
                    {sel.boton}
                  </Link>
                ) : (
                  <p className="hub__bloqueo">
                    <span aria-hidden="true">🔒 </span>
                    {TEXTO_BLOQUEO[sel.acceso]}
                  </p>
                )}
              </div>
            </>
          )}
        </section>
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

type Conectar = (e: MouseEvent<HTMLAnchorElement>, ruta: string) => void;

/** Al entrar en una misión, el plano se acerca a su estación y después se abre. */
function useConexion(): { entrando: boolean; conectar: Conectar } {
  const navegar = useNavigate();
  const [entrando, setEntrando] = useState(false);
  const espera = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(espera.current), []);
  const conectar: Conectar = (e, ruta) => {
    // Abrir en otra pestaña o ventana funciona como en cualquier enlace.
    if (movimientoReducido() || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (entrando) return;
    setEntrando(true);
    espera.current = setTimeout(() => navegar(ruta), MS_CONEXION);
  };
  return { entrando, conectar };
}

/** Informe del reto extra de una misión, al pulsar su estrella. */
function InformeExtra({ numero, extra, alConectar }: { numero: number; extra: NonNullable<Punto['extra']>; alConectar: Conectar }) {
  return (
    <>
      <div>
        <p className="informe__numero extra-color">
          {extra.hecho ? '★' : '☆'} Extra · Misión {String(numero).padStart(2, '0')}
        </p>
        <h2 className="informe__titulo">{extra.titulo}</h2>
      </div>
      <div>
        <p className="informe__texto">
          Un reto opcional y más difícil, sin guía ni pistas. Solo necesitas lo que has aprendido hasta esta misión.
        </p>
        <p className="informe__datos">
          {extra.hecho ? 'Conseguido' : 'Disponible'} · Premio: <span className="extra-color">★ 1 estrella extra</span>
        </p>
      </div>
      <div className="informe__accion">
        <Link
          to={extra.ruta}
          onClick={(e) => alConectar(e, extra.ruta)}
          className={`boton informe__boton ${extra.hecho ? 'boton--extra-secundario' : 'boton--extra'}`}
        >
          {extra.hecho ? 'Repetir' : 'Aceptar el reto extra'}
        </Link>
      </div>
    </>
  );
}

/** Barra de progreso de las misiones. */
function BarraProgreso({ hechas, total }: { hechas: number; total: number }) {
  return (
    <p className="nave__progreso" role="img" aria-label={`Progreso: ${hechas} de ${total} misiones`}>
      <span className="nave__barra">
        <span style={{ width: `${(hechas / total) * 100}%` }} />
      </span>
      {hechas}/{total}
    </p>
  );
}
