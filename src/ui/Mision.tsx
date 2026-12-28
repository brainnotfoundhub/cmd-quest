// Pantalla de misión (GDD 4.3 y 4.4): terminal en el centro y panel del Tutor a la derecha.
// Introducción → tutorial guiado → retos (el último es el jefe) → resultado.
// En el tutorial, cada paso lo cuenta primero el Tutor en un bocadillo encima de la consola (bloqueada
// mientras habla); los pasos de práctica pasan después al panel derecho como texto fijo.

import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { AVATAR_TUTOR, TUTOR_NAME } from '../config';
import { MISIONES } from '../content/missions';
import type { MissionDef } from '../content/missions/types';
import { type CodigoError, type Shell, formatearRuta } from '../engine';
import { crearEscenario, instantanea, pasoAnterior, scriptPropio } from '../game/escenario';
import { misionAccesible } from '../game/acceso';
import { extraActivo, extraHecho } from '../game/extras';
import { guardarContadores, leerContadores, logro, logrosDeMision, logrosDeOrden, rachaTrasReto } from '../game/logros';
import { type Ambiente, ambienteDeReto } from '../game/ambiente';
import { type PasoTutorialHecho, type Progreso, type ProgresoMision, progresoDe, xpMision } from '../game/progreso';
import { RASTREO_MAX, rastreoTrasOrden } from '../game/rastreo';
import { type Rango, rangoDe } from '../game/rangos';
import { Cronometro } from '../game/cronometro';
import { SeguimientoReto, estrellas, xpReto } from '../game/reglas';
import { explicarError } from '../game/explicacion';
import { type EventoOrden, type Objetivo, avance, validar } from '../game/validadores';
import { Avatar } from './avatar/Avatar';
import { Bocadillo } from './Bocadillo';
import { HISTORIA, LINEAS_RASTREO, LINEA_LOCALIZADO, type Linea, PERSONAJES } from './nave/historia';
import { Chuleta } from './Chuleta';
import { useDatos } from './contexto';
import { Estrellas } from './Estrellas';
import { Insignia } from './Insignia';
import { Terminal } from './terminal/Terminal';
import type { OrdenEjecutada } from './terminal/consola';
import { Texto } from './Texto';
import './Mision.css';
import { useTitulo } from './titulo';
import { TextoDescifrado } from './TextoDescifrado';
import { tituloPaso } from './tecleo';

type Fase =
  | { t: 'intro' }
  | { t: 'tutorial'; paso: number } // paso === tutorial.length: tutorial terminado
  | { t: 'reto'; i: number }
  | { t: 'resultado'; subida: Rango | null };

interface Vista {
  objetivos: Objetivo[];
  error: { codigo: CodigoError; linea: string } | null;
  superado: boolean;
  xpGanada: number;
  fallos: number;
  pistasAbiertas: number;
  pista1: boolean;
  pista2: boolean;
  profesor: boolean;
  /** Retos seguidos a la primera al superar este. */
  racha: number;
}

const VISTA_INICIAL: Vista = {
  objetivos: [],
  error: null,
  superado: false,
  xpGanada: 0,
  fallos: 0,
  pistasAbiertas: 0,
  pista1: false,
  pista2: false,
  profesor: false,
  racha: 0,
};

export function PantallaMision() {
  const { id } = useParams();
  const { sesion, config, progreso } = useDatos();
  const mision = MISIONES.find((m) => m.id === id);
  const profesor = sesion.t === 'dentro' && sesion.usuario.rol === 'profesor';
  const acceso = mision && config && !profesor ? misionAccesible(mision.numero, config.desbloqueadoHasta, progreso) : 'ok';
  if (mision && acceso !== 'ok') {
    return (
      <main className="pagina">
        <p>{acceso === 'profesor' ? 'Esta misión está bloqueada por el profesor.' : 'Completa antes la misión anterior.'}</p>
        <Link to="/">Volver al mapa</Link>
      </main>
    );
  }
  if (!mision) {
    return (
      <main className="pagina">
        <p>No existe esa misión.</p>
        <Link to="/">Volver al mapa</Link>
      </main>
    );
  }
  return <Mision key={mision.id} m={mision} />;
}

/** Primer reto sin superar, o null si están todos. */
function primerPendiente(m: MissionDef, pm: ProgresoMision): number | null {
  const i = m.retos.findIndex((r) => !pm.retos[r.id]);
  return i < 0 ? null : i;
}

function Mision({ m }: { m: MissionDef }) {
  const datos = useDatos();
  const pm = progresoDe(datos.progreso, m.id);
  useTitulo(`Misión ${m.numero} · ${m.titulo}`);
  const [fase, setFase] = useState<Fase>({ t: 'intro' });
  const [shell, setShell] = useState<Shell>(() => crearEscenario(m, null));
  const [vista, setVista] = useState<Vista>(VISTA_INICIAL);
  const [chuleta, setChuleta] = useState(false);
  /** El paso del tutorial se está contando en el bocadillo (si es false, ya está en el panel). */
  const [escuchando, setEscuchando] = useState(true);
  /** Paso del tutorial recién hecho cuya explicación se está leyendo (en el panel, con la salida a la vista). */
  const [explicando, setExplicando] = useState<number | null>(null);
  /** El Tutor ha terminado de escribir el texto del bocadillo. */
  const [dicho, setDicho] = useState(false);
  /** Escena de la tripulación (al empezar y al terminar la misión): líneas y la que se dice. */
  const [escena, setEscena] = useState<{ lineas: Linea[]; i: number } | null>(() =>
    HISTORIA[m.numero]?.inicio.length ? { lineas: HISTORIA[m.numero].inicio, i: 0 } : null,
  );
  const navegar = useNavigate();
  /** `exit` acaba de completar un paso del tutorial: no se sale (se está aprendiendo). */
  const exitEnsenado = useRef(false);
  /** Logros conseguidos desde que se abrió la misión (para el resultado). */
  const [logrosMision, setLogrosMision] = useState<string[]>([]);
  const eventos = useRef<EventoOrden[]>([]);
  const seguimiento = useRef(new SeguimientoReto());
  /** Nivel de rastreo (misiones con `rastreo`): se arrastra de un reto al siguiente. */
  const [rastreo, setRastreo] = useState(0);
  const rastreoRef = useRef(rastreo);
  // Estadísticas para el profesor: tiempo de trabajo y fallos del paso o reto actual.
  const crono = useRef(new Cronometro());
  const fallosPaso = useRef(0);
  /** Pasos del tutorial hechos en esta pasada (se guardan juntos al terminar el tutorial). */
  const pasosHechos = useRef<Record<string, PasoTutorialHecho>>({});
  /** Escenario al empezar cada paso del tutorial (para volver a un paso anterior o reiniciar el actual). */
  const inicioPasos = useRef<(() => Shell)[]>([]);
  const faseRef = useRef(fase);
  const explicandoRef = useRef(explicando);
  const shellRef = useRef(shell);
  const vistaRef = useRef(vista);
  useLayoutEffect(() => {
    faseRef.current = fase;
    explicandoRef.current = explicando;
    shellRef.current = shell;
    vistaRef.current = vista;
    rastreoRef.current = rastreo;
  });

  const ganar = (ids: readonly string[]) => {
    const nuevos = datos.ganarLogros(ids);
    if (nuevos.length) setLogrosMision((l) => [...l, ...nuevos]);
  };
  const guardar = datos.actualizarMision;
  const actualizarMision = useCallback((cambio: (p: ProgresoMision) => ProgresoMision) => guardar(m.id, cambio), [guardar, m.id]);

  /** `escenario`: `true` crea uno nuevo, `false` sigue con el de ahora, o el shell con el que seguir. */
  const irA = (f: Fase, escenario: boolean | Shell) => {
    crono.current = new Cronometro(Date.now());
    fallosPaso.current = 0;
    if (f.t === 'tutorial' && f.paso === 0 && escenario === true) {
      pasosHechos.current = {};
      inicioPasos.current = [];
    }
    eventos.current = [];
    setVista(VISTA_INICIAL);
    if (f.t === 'reto') seguimiento.current = new SeguimientoReto();
    if (f.t === 'tutorial') setEscuchando(true);
    setExplicando(null);
    const nuevo = escenario === true ? crearEscenario(m, f.t === 'reto' ? m.retos[f.i] : null) : escenario === false ? null : escenario;
    if (nuevo) setShell(nuevo);
    if (f.t === 'tutorial' && f.paso < m.tutorial.length) {
      inicioPasos.current[f.paso] = instantanea(nuevo ?? shellRef.current);
    }
    setFase(f);
  };

  /** Entrar en los retos desde la introducción o el tutorial (no al pasar de un reto al siguiente). */
  const entrarEnRetos = (i: number) => {
    irA({ t: 'reto', i }, true);
    if (!m.rastreo) return;
    setRastreo(0);
    setEscena({ lineas: LINEAS_RASTREO, i: 0 });
  };

  /**
   * Volver al paso anterior del tutorial (los retos no tienen vuelta atrás): el escenario vuelve a como
   * estaba al empezar ese paso y hay que hacerlo otra vez. Ver `pasoAnterior`.
   */
  const volverAtras = () => {
    const f = faseRef.current;
    if (f.t !== 'tutorial') return;
    const destino = pasoAnterior(f.paso, explicandoRef.current);
    const restaurar = destino === null ? undefined : inicioPasos.current[destino];
    if (destino === null || !restaurar) return;
    irA({ t: 'tutorial', paso: destino }, restaurar());
  };

  /** Paso del tutorial terminado: se anota y, si era el último, se guarda todo de una vez. */
  const completarPaso = (paso: number) => {
    const id = m.tutorial[paso]?.id;
    crono.current.marcar(Date.now());
    // Cuenta la primera vez que se hace el paso (rehacerlo tras volver atrás no cambia las estadísticas).
    if (id && !pasosHechos.current[id]) pasosHechos.current[id] = { fallos: fallosPaso.current, ms: crono.current.ms };
    const siguiente = paso + 1;
    if (siguiente >= m.tutorial.length) {
      const nuevos = pasosHechos.current;
      // Cuenta la primera vez que se hace el tutorial (repetirlo no cambia las estadísticas).
      actualizarMision((p) => ({ ...p, tutorialHecho: true, pasos: { ...nuevos, ...p.pasos } }));
    }
    if (m.tutorial[paso]?.explicacion) {
      // Primero, qué ha pasado (la salida sigue a la vista en la consola); luego, el paso siguiente.
      setExplicando(paso);
      return;
    }
    irA({ t: 'tutorial', paso: siguiente }, false);
  };

  const reiniciarEscenario = () => {
    const f = faseRef.current;
    eventos.current = [];
    setVista((v) => ({ ...VISTA_INICIAL, fallos: v.fallos, pistasAbiertas: v.pistasAbiertas, pista1: v.pista1, pista2: v.pista2, profesor: v.profesor }));
    // En el tutorial, el escenario vuelve a como estaba al empezar el paso (los anteriores siguen hechos).
    const inicio = f.t === 'tutorial' ? inicioPasos.current[f.paso] : undefined;
    setShell(inicio ? inicio() : crearEscenario(m, f.t === 'reto' ? m.retos[f.i] : null));
  };

  // Tras cada orden: anotar, validar y contar fallos (GDD 6.3 y 10.2).
  const alEjecutar = async (o: OrdenEjecutada) => {
    crono.current.marcar(Date.now());
    const s = shellRef.current;
    const f = faseRef.current;
    eventos.current.push({
      linea: o.linea,
      salida: o.salida,
      codigos: o.resultado.codigos,
      cwd: formatearRuta(s.rutaActual()),
      prompt: s.textoPrompt(),
      formatoPrompt: s.formatoPrompt,
    });
    const codigo = o.resultado.codigos[0];
    const error = codigo ? { codigo, linea: o.linea } : null;
    ganar(
      logrosDeOrden(
        { linea: o.linea, codigos: o.resultado.codigos, hechos: o.resultado.hechos },
        { scriptPropio: (ruta) => scriptPropio(m, f.t === 'reto' ? m.retos[f.i] : null, s, ruta) },
      ),
    );

    if (f.t === 'tutorial') {
      if (explicandoRef.current !== null) return;
      const paso = m.tutorial[f.paso];
      if (!paso?.validador) return setVista((v) => ({ ...v, error }));
      const r = await validar(paso.validador, { eventos: eventos.current, vfs: s.vfs });
      if (faseRef.current !== f) return;
      if (r.ok) {
        // El paso que enseña `exit` (misión 1): esta vez no se sale de la misión.
        if (o.resultado.salir) exitEnsenado.current = true;
        completarPaso(f.paso);
      } else {
        if (error !== null) fallosPaso.current++;
        setVista((v) => ({ ...v, error, objetivos: r.objetivos }));
      }
      return;
    }

    if (f.t !== 'reto') return setVista((v) => ({ ...v, error }));
    const reto = m.retos[f.i];
    const seg = seguimiento.current;
    if (vistaRef.current.superado) return setVista((v) => ({ ...v, error }));
    const r = await validar(reto.validador, { eventos: eventos.current, vfs: s.vfs });
    if (faseRef.current !== f) return;
    const fallosAntes = seg.fallos;
    seg.registrar(error !== null && !r.ok, avance(r));
    let localizado = false;
    if (m.rastreo) {
      const cambio = rastreoTrasOrden(rastreoRef.current, seg.fallos - fallosAntes, r.ok);
      localizado = cambio.localizado;
      setRastreo(cambio.nivel);
    }
    let rachaActual = 0;
    let xpGanada = 0;
    if (r.ok) {
      xpGanada = xpReto(!!reto.jefe, seg.fallos, seg.pistasAbiertas);
      const c = leerContadores(datos.claveLocal);
      const racha = rachaTrasReto(c.racha, seg.fallos === 0 && seg.pistasAbiertas === 0);
      rachaActual = racha.racha;
      guardarContadores(datos.claveLocal, { ...c, racha: racha.racha });
      ganar(racha.logros);
      actualizarMision((p) => {
        const previo = p.retos[reto.id];
        // Se guarda el mejor intento.
        const ms = crono.current.ms;
        if (previo && previo.xp >= xpGanada) return previo.ms === undefined ? { ...p, retos: { ...p.retos, [reto.id]: { ...previo, ms } } } : p;
        return { ...p, retos: { ...p.retos, [reto.id]: { xp: xpGanada, fallos: seg.fallos, pistas: seg.pistasAbiertas, ms } } };
      });
    }
    if (localizado) {
      // El escenario vuelve al principio del reto; los fallos y las pistas se mantienen.
      seg.empezarDeNuevo();
      eventos.current = [];
      setShell(crearEscenario(m, reto));
      setEscena({ lineas: [LINEA_LOCALIZADO], i: 0 });
    }
    setVista({
      objetivos: localizado ? [] : r.objetivos,
      error: r.ok ? null : error,
      superado: r.ok,
      xpGanada,
      fallos: seg.fallos,
      pistasAbiertas: seg.pistasAbiertas,
      pista1: seg.pista1Desbloqueada,
      pista2: seg.pista2Desbloqueada,
      profesor: seg.avisoProfesor,
      racha: rachaActual,
    });
  };
  const abrirPista = (n: 1 | 2) => {
    const seg = seguimiento.current;
    if (!seg.abrirPista(n)) return;
    setVista((v) => ({ ...v, pistasAbiertas: seg.pistasAbiertas, pista2: seg.pista2Desbloqueada }));
  };

  const terminarMision = () => {
    const cambio = (p: ProgresoMision): ProgresoMision => {
      const rs = m.retos.map((r) => p.retos[r.id]).filter((x) => x !== undefined);
      const fallos = rs.reduce((s, r) => s + r.fallos, 0);
      const pistas = rs.reduce((s, r) => s + r.pistas, 0);
      const e = estrellas(pistas, fallos);
      return { ...p, completada: true, estrellas: Math.max(p.estrellas, e) };
    };
    const antes = datos.progreso;
    const nueva = cambio(progresoDe(antes, m.id));
    const despues: Progreso = { ...antes, misiones: { ...antes.misiones, [m.id]: nueva } };
    actualizarMision(cambio);
    const pistas = m.retos.reduce((s, r) => s + (nueva.retos[r.id]?.pistas ?? 0), 0);
    ganar(logrosDeMision(m.numero, pistas, nueva.estrellas));
    const rangoAntes = rangoDe(antes, numeroDe);
    const rangoDespues = rangoDe(despues, numeroDe);
    setFase({ t: 'resultado', subida: rangoDespues !== rangoAntes ? rangoDespues : null });
    if (HISTORIA[m.numero]?.fin.length) setEscena({ lineas: HISTORIA[m.numero].fin, i: 0 });
  };

  const progresoTexto =
    fase.t === 'tutorial'
      ? `Tutorial · paso ${Math.min(fase.paso + 1, m.tutorial.length)} de ${m.tutorial.length}`
      : fase.t === 'reto'
        ? `Reto ${fase.i + 1} de ${m.retos.length}`
        : fase.t === 'resultado'
          ? 'Misión completada'
          : 'Introducción';

  // Paso del tutorial que cuenta ahora el Tutor en el bocadillo.
  const pasoActual = fase.t === 'tutorial' ? m.tutorial[fase.paso] : undefined;
  const linea = escena ? escena.lineas[escena.i] : null;
  const bocadillo = linea ? null : pasoActual && escuchando ? pasoActual : null;
  const botonBocadillo = bocadillo?.informativo ? 'Continuar' : '¡A practicar!';
  const seguirEscena = () => setEscena((e) => (e && e.i + 1 < e.lineas.length ? { ...e, i: e.i + 1 } : null));
  const seguirBocadillo = () => {
    if (fase.t !== 'tutorial') return;
    if (!m.tutorial[fase.paso]?.informativo) {
      crono.current.marcar(Date.now());
      return setEscuchando(false);
    }
    completarPaso(fase.paso);
  };

  const retoActual = fase.t === 'reto' ? m.retos[fase.i] : undefined;
  let ambiente: Ambiente = vista.error !== null ? 'error' : 'calma';
  if (linea === LINEA_LOCALIZADO) ambiente = 'rastreo-alto';
  else if (retoActual) {
    ambiente = ambienteDeReto({
      superado: vista.superado,
      error: vista.error !== null,
      jefe: !!retoActual.jefe,
      racha: vista.racha,
      rastreo: m.rastreo ? rastreo : null,
    });
  } else if (fase.t === 'resultado' || explicando !== null) ambiente = 'acierto';

  return (
    <div className="mision" data-ambiente={ambiente}>
      <header className="mision__barra">
        <span className="mision__lugar">Dentro de la Matrix</span>
        <h1>
          <TextoDescifrado key={m.id} texto={`Misión ${m.numero} · ${m.titulo}`} />
        </h1>
        <span className="mision__progreso">{progresoTexto}</span>
        {m.rastreo && fase.t === 'reto' && <IndicadorRastreo nivel={linea === LINEA_LOCALIZADO ? RASTREO_MAX : rastreo} />}
        <div className="mision__botones">
          <button type="button" className="boton boton--secundario" onClick={reiniciarEscenario} disabled={fase.t === 'resultado'}>
            Reiniciar escenario
          </button>
          <button type="button" className="boton boton--secundario" onClick={() => setChuleta(true)}>
            Chuleta de teclado
          </button>
          <Link to="/" className="boton mision__salir">
            Salir
          </Link>
        </div>
      </header>
      <div className="mision__cuerpo">
        <section className="mision__terminal" aria-label="Terminal">
          <Terminal
            shell={shell}
            bloqueado={bocadillo !== null || linea !== null || explicando !== null}
            alEjecutar={alEjecutar}
            alSalir={() => {
              if (exitEnsenado.current) {
                exitEnsenado.current = false;
                return '[Aula] ¡Bien! Esta vez sigues aquí para hacer los retos. A partir de ahora, exit cerrará la misión y te devolverá al mapa (tu avance queda guardado).';
              }
              void navegar('/');
            }}
          />
          {linea && escena && (
            <>
              <div className="bloqueo" aria-hidden="true">
                {dicho ? '🔒 Pulsa «Continuar ▸» para seguir' : `🔒 Escucha a ${PERSONAJES[linea.quien].nombre}…`}
              </div>
              <Bocadillo
                key={`escena-${fase.t}-${escena.i}`}
                id={`escena-${fase.t}-${escena.i}`}
                etiqueta={fase.t === 'resultado' ? 'Misión completada' : `Misión ${m.numero}`}
                texto={linea.texto}
                quien={PERSONAJES[linea.quien]}
                boton={escena.i + 1 < escena.lineas.length ? 'Continuar' : fase.t === 'resultado' ? 'Cerrar' : '¡Vamos!'}
                alSeguir={seguirEscena}
                alTerminarDeHablar={setDicho}
              />
            </>
          )}
          {bocadillo && (
            <>
              <div className="bloqueo" aria-hidden="true">
                {dicho ? `🔒 Pulsa «${botonBocadillo} ▸» para seguir` : `🔒 Escucha a ${TUTOR_NAME}…`}
              </div>
              <Bocadillo
                key={bocadillo.id}
                id={bocadillo.id}
                etiqueta={progresoTexto}
                texto={bocadillo.texto}
                boton={botonBocadillo}
                alSeguir={seguirBocadillo}
                alTerminarDeHablar={setDicho}
              />
            </>
          )}
        </section>
        <aside
          key={fase.t === 'tutorial' && explicando !== null ? `explica-${fase.paso}` : fase.t === 'tutorial' && !escuchando ? `practica-${fase.paso}` : 'panel'}
          className={`tutor${fase.t === 'tutorial' && !escuchando ? ' tutor--llega' : ''}`}
          aria-label={`Panel de ${TUTOR_NAME}`}
          aria-live="polite"
        >
          {fase.t === 'intro' && (
            <Intro
              m={m}
              pm={pm}
              alTutorial={() => irA({ t: 'tutorial', paso: 0 }, true)}
              alRetos={entrarEnRetos}
            />
          )}
          {fase.t === 'tutorial' && (
            <PanelTutorial
              m={m}
              paso={fase.paso}
              vista={vista}
              escuchando={escuchando}
              explicando={explicando}
              alEscuchar={() => setEscuchando(true)}
              alVolver={pasoAnterior(fase.paso, explicando) !== null ? volverAtras : undefined}
              alContinuar={() => irA({ t: 'tutorial', paso: fase.paso + 1 }, false)}
              alRetos={() => entrarEnRetos(primerPendiente(m, pm) ?? 0)}
            />
          )}
          {fase.t === 'reto' && (
            <PanelReto
              m={m}
              i={fase.i}
              vista={vista}
              alPista={abrirPista}
              alSiguiente={() => {
                const siguiente = fase.i + 1 < m.retos.length ? fase.i + 1 : null;
                const pendiente = primerPendiente(m, pm);
                if (siguiente !== null) irA({ t: 'reto', i: siguiente }, true);
                else if (pendiente !== null) irA({ t: 'reto', i: pendiente }, true);
                else terminarMision();
              }}
              hayPendientes={primerPendiente(m, pm) !== null}
            />
          )}
          {fase.t === 'resultado' && (
            <Resultado
              m={m}
              pm={pm}
              subida={fase.subida}
              logros={logrosMision}
              extraNuevo={extraActivo(datos.config, m.numero) && !extraHecho(datos.progreso, m.id)}
              alRepetir={() => irA({ t: 'intro' }, true)}
            />
          )}
        </aside>
      </div>
      {chuleta && <Chuleta alCerrar={() => setChuleta(false)} />}
    </div>
  );
}

/** Rastreo en la barra de la misión: una casilla llena por punto. */
function IndicadorRastreo({ nivel }: { nivel: number }) {
  return (
    <span className="rastreo" role="img" aria-label={`Rastreo: ${nivel} de ${RASTREO_MAX}`}>
      Rastreo
      <span className="rastreo__casillas">
        {Array.from({ length: RASTREO_MAX }, (_, i) => (
          <span key={i} className={i < nivel ? 'rastreo__casilla rastreo__casilla--llena' : 'rastreo__casilla'} />
        ))}
      </span>
    </span>
  );
}

function Intro({ m, pm, alTutorial, alRetos }: { m: MissionDef; pm: ProgresoMision; alTutorial: () => void; alRetos: (i: number) => void }) {
  const pendiente = primerPendiente(m, pm);
  return (
    <div className="tutor__bloque">
      <p className="tutor__etiqueta">Misión {m.numero}</p>
      <h2>{m.titulo}</h2>
      <p className="tutor__ambientacion">{m.introduccion}</p>
      <p>
        <strong>Órdenes nuevas:</strong>{' '}
        {m.comandosNuevos.map((c, i) => (
          <span key={c}>
            {i > 0 && ', '}
            <code>{c}</code>
          </span>
        ))}
      </p>
      <p>
        Primero un tutorial corto de {m.tutorial.length} pasos y después {m.retos.length} retos. El último es el <strong>jefe</strong>.
      </p>
      <div className="tutor__acciones">
        <button type="button" className="boton" onClick={alTutorial} autoFocus>
          {pm.tutorialHecho ? 'Repetir el tutorial' : 'Empezar el tutorial'}
        </button>
        {pm.tutorialHecho && (
          <button type="button" className="boton" onClick={() => alRetos(pendiente ?? 0)}>
            {pendiente === null ? 'Repetir los retos' : Object.keys(pm.retos).length ? `Continuar en el reto ${pendiente + 1}` : 'Ir a los retos'}
          </button>
        )}
      </div>
    </div>
  );
}

export function Objetivos({ objetivos }: { objetivos: Objetivo[] }) {
  if (objetivos.length === 0) return null;
  return (
    <ul className="tutor__objetivos" aria-label="Objetivos">
      {objetivos.map((o, i) => (
        <li key={i} className={o.ok ? 'hecho' : ''}>
          <span aria-hidden="true">{o.ok ? '✓' : '○'}</span> Objetivo {i + 1}
          <span className="visualmente-oculto">{o.ok ? ': cumplido' : ': pendiente'}</span>
        </li>
      ))}
    </ul>
  );
}

export function ExplicacionError({ error, mision }: { error: { codigo: CodigoError; linea: string } | null; mision: number }) {
  if (!error) return null;
  const e = explicarError(error.codigo, { linea: error.linea, mision });
  return (
    <div className="tutor__error">
      <p className="tutor__error-titulo">{e.titulo}</p>
      <Texto md={e.explicacion} />
    </div>
  );
}

function PanelTutorial({
  m,
  paso,
  vista,
  escuchando,
  explicando,
  alEscuchar,
  alVolver,
  alContinuar,
  alRetos,
}: {
  m: MissionDef;
  paso: number;
  vista: Vista;
  escuchando: boolean;
  explicando: number | null;
  alEscuchar: () => void;
  /** Volver al paso anterior (no está en el primer paso). */
  alVolver?: () => void;
  alContinuar: () => void;
  alRetos: () => void;
}) {
  const hecho = explicando !== null ? m.tutorial[explicando] : undefined;
  if (hecho?.explicacion) {
    return (
      <div className="tutor__bloque">
        <p className="tutor__etiqueta">
          Tutorial · paso {paso + 1} de {m.tutorial.length} · ✓ hecho
        </p>
        <div className="tutor__quien">
          <Avatar variante={AVATAR_TUTOR} hablando={false} ancho={48} />
          <strong>{TUTOR_NAME}</strong>
        </div>
        <h2>Qué has visto</h2>
        <Texto md={hecho.explicacion} />
        <p className="tutor__acciones">
          <button type="button" className="boton" onClick={alContinuar} autoFocus>
            {paso + 1 < m.tutorial.length ? 'Siguiente paso ▸' : 'Terminar el tutorial ▸'}
          </button>
          {alVolver && (
            <button type="button" className="boton boton--secundario" onClick={alVolver}>
              ◂ Repetir este paso
            </button>
          )}
        </p>
      </div>
    );
  }
  if (paso >= m.tutorial.length) {
    return (
      <div className="tutor__bloque">
        <p className="tutor__etiqueta">Tutorial</p>
        <h2>¡Tutorial completado!</h2>
        <p>Ahora te toca a ti. En los retos no te digo la orden exacta; si te atascas, aparecerán pistas.</p>
        <p className="tutor__acciones">
          <button type="button" className="boton" onClick={alRetos} autoFocus>
            Empezar los retos
          </button>
          {alVolver && (
            <button type="button" className="boton boton--secundario" onClick={alVolver}>
              ◂ Paso anterior
            </button>
          )}
        </p>
      </div>
    );
  }
  const p = m.tutorial[paso];
  // Mientras habla el Tutor, el panel enseña en qué paso del tutorial vas.
  if (escuchando) {
    return (
      <div className="tutor__bloque">
        <p className="tutor__etiqueta">Tutorial · misión {m.numero}</p>
        <h2>{tituloPaso(p)}</h2>
        <ol className="pasos">
          {m.tutorial.map((q, k) => (
            <li key={q.id} className={k < paso ? 'pasos--hecho' : k === paso ? 'pasos--actual' : ''}>
              <span className="pasos__marca" aria-hidden="true">
                {k < paso ? '✓' : k === paso ? '▸' : '·'}
              </span>
              {k + 1}. {tituloPaso(q)}
            </li>
          ))}
        </ol>
        {alVolver && (
          <p>
            <button type="button" className="boton boton--secundario" onClick={alVolver}>
              ◂ Paso anterior
            </button>
          </p>
        )}
      </div>
    );
  }
  return (
    <div className="tutor__bloque">
      <p className="tutor__etiqueta">
        Tutorial · paso {paso + 1} de {m.tutorial.length}
      </p>
      <div className="tutor__quien">
        <Avatar variante={AVATAR_TUTOR} hablando={false} ancho={48} />
        <strong>{TUTOR_NAME}</strong>
      </div>
      <Texto md={p.texto} />
      {p.comandoSugerido && (
        <p className="tutor__sugerido">
          Prueba: <code>{p.comandoSugerido}</code>
        </p>
      )}
      <Objetivos objetivos={vista.objetivos} />
      <ExplicacionError error={vista.error} mision={m.numero} />
      <p className="tutor__acciones">
        <button type="button" className="boton boton--secundario" onClick={alEscuchar}>
          Volver a escuchar
        </button>
        {alVolver && (
          <button type="button" className="boton boton--secundario" onClick={alVolver}>
            ◂ Paso anterior
          </button>
        )}
      </p>
    </div>
  );
}

function PanelReto({
  m,
  i,
  vista,
  alPista,
  alSiguiente,
  hayPendientes,
}: {
  m: MissionDef;
  i: number;
  vista: Vista;
  alPista: (n: 1 | 2) => void;
  alSiguiente: () => void;
  hayPendientes: boolean;
}) {
  const reto = m.retos[i];
  const ultimo = i + 1 >= m.retos.length;
  return (
    <div className="tutor__bloque">
      <p className="tutor__etiqueta">
        Reto {i + 1} de {m.retos.length}
        {reto.jefe && <span className="tutor__jefe">Jefe</span>}
      </p>
      <h2>{reto.titulo}</h2>
      <Texto md={reto.enunciado} />
      <Objetivos objetivos={vista.objetivos} />

      {vista.superado ? (
        <div className="tutor__exito" role="status">
          <p>
            <strong>¡Reto superado!</strong> +{vista.xpGanada} XP
            {vista.fallos === 0 && vista.pistasAbiertas === 0 && ' (incluye el bonus "a la primera")'}
          </p>
          <button type="button" className="boton" onClick={alSiguiente} autoFocus>
            {ultimo && !hayPendientes ? 'Ver el resultado' : 'Siguiente reto'}
          </button>
        </div>
      ) : (
        <>
          <ExplicacionError error={vista.error} mision={m.numero} />
          <div className="tutor__pistas">
            <p className="tutor__fallos">Fallos en este reto: {vista.fallos}</p>
            <Pista n={1} texto={reto.pista1} abierta={vista.pistasAbiertas >= 1} desbloqueada={vista.pista1} alAbrir={alPista} />
            <Pista n={2} texto={reto.pista2} abierta={vista.pistasAbiertas >= 2} desbloqueada={vista.pista2} alAbrir={alPista} />
            {vista.profesor && <p className="tutor__profesor">Si sigues atascado, pregunta al profesor.</p>}
          </div>
        </>
      )}
    </div>
  );
}

function Pista({
  n,
  texto,
  abierta,
  desbloqueada,
  alAbrir,
}: {
  n: 1 | 2;
  texto: string;
  abierta: boolean;
  desbloqueada: boolean;
  alAbrir: (n: 1 | 2) => void;
}) {
  if (abierta) {
    return (
      <div className="tutor__pista">
        <p className="tutor__pista-titulo">Pista {n}</p>
        <Texto md={texto} />
      </div>
    );
  }
  if (!desbloqueada) {
    return <p className="tutor__pista-bloqueada">Pista {n}: se desbloquea con {n === 1 ? 3 : 6} fallos{n === 2 ? ' y tras abrir la pista 1' : ''}.</p>;
  }
  return (
    <div className="tutor__pista tutor__pista--nueva">
      <button type="button" className="boton boton--secundario" onClick={() => alAbrir(n)}>
        Ver pista {n}
      </button>
      <p className="tutor__coste">Ver la pista quita el bonus de este reto.</p>
    </div>
  );
}

function Resultado({
  m,
  pm,
  subida,
  logros,
  extraNuevo,
  alRepetir,
}: {
  m: MissionDef;
  pm: ProgresoMision;
  subida: Rango | null;
  logros: string[];
  /** El reto extra acaba de abrirse (o sigue pendiente). */
  extraNuevo: boolean;
  alRepetir: () => void;
}) {
  return (
    <div className="tutor__bloque">
      <p className="tutor__etiqueta">Resultado</p>
      <h2>¡Misión {m.numero} completada!</h2>
      <p className="tutor__estrellas">
        <Estrellas n={pm.estrellas} />
      </p>
      <p>
        <strong>{xpMision(pm)} XP</strong> en esta misión.
      </p>
      {subida && (
        <div className="resultado__rango resultado__rango--animado">
          <Insignia rango={subida} tamano={56} />
          <div>
            <p className="tutor__etiqueta">Nuevo rango</p>
            <p className="resultado__rango-nombre">{subida.nombre}</p>
          </div>
        </div>
      )}
      {logros.length > 0 && (
        <div className="resultado__logros">
          <p className="tutor__etiqueta">Logros nuevos</p>
          <ul>
            {logros.map((id) => (
              <li key={id}>
                <strong>{logro(id)?.nombre}</strong>: {logro(id)?.descripcion}
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="tutor__nota">
        3 estrellas: sin abrir pistas y con 3 fallos o menos. 2 estrellas: 2 pistas o menos, u 8 fallos o menos.
      </p>
      {extraNuevo && (
        <div className="extra__aviso">
          <p>
            <span className="extra-color">★</span> <strong>Reto extra desbloqueado.</strong> Es opcional y más difícil. Si lo superas, ganas una
            estrella extra. También lo tienes en el mapa, al lado de la misión.
          </p>
          <Link to={`/extra/${m.id}`} className="boton boton--extra">
            Ir al reto extra
          </Link>
        </div>
      )}
      <div className="tutor__acciones">
        <Link to="/" className="boton">
          Volver al mapa
        </Link>
        <button type="button" className="boton boton--secundario" onClick={alRepetir}>
          Repetir la misión
        </button>
      </div>
    </div>
  );
}

const numeroDe = (id: string) => MISIONES.find((x) => x.id === id)?.numero ?? 0;
