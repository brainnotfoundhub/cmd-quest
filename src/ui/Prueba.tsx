// La Prueba final (GDD 12 y 12.4): introducción, tareas una a una sin ayudas, y final con el
// nivel alcanzado. La nota solo la ve el profesor.

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { TUTOR_NAME } from '../config';
import { Avatar } from './avatar/Avatar';
import { LINEA_PRUEBA, PERSONAJES } from './nave/historia';
import { MISIONES, NUM_MISIONES, NUMERO_PRUEBA } from '../content/missions';
import { NIVELES_PRUEBA, TAREAS_PRUEBA } from '../content/prueba';
import { type Shell, formatearRuta } from '../engine';
import { misionAccesible } from '../game/acceso';
import { type EntradaHistorial, type IntentoPrueba, MAX_HISTORIAL, completarTarea, escenarioTarea, nuevoIntento } from '../game/prueba';
import { rangoDe } from '../game/rangos';
import { type EventoOrden, marcaReloj, validar } from '../game/validadores';
import { Chuleta } from './Chuleta';
import { useDatos } from './contexto';
import { Insignia } from './Insignia';
import { Terminal } from './terminal/Terminal';
import type { OrdenEjecutada } from './terminal/consola';
import { Texto } from './Texto';
import './Mision.css';
import './Prueba.css';
import { ChipVigilancia, NotaVigilancia } from './Vigilancia';
import { useTitulo } from './titulo';
import { TextoDescifrado } from './TextoDescifrado';

const numeroDe = (id: string) => MISIONES.find((m) => m.id === id)?.numero ?? 0;

export function PantallaPrueba() {
  const { sesion, config, progreso } = useDatos();
  useTitulo('La Prueba');
  const profesor = sesion.t === 'dentro' && sesion.usuario.rol === 'profesor';
  const local = sesion.t === 'local';
  const todasLocal = local && localStorage.getItem('cmdq:local:todasAbiertas') === '1';
  const acceso = profesor || todasLocal ? 'ok' : misionAccesible(NUMERO_PRUEBA, config?.desbloqueadoHasta ?? NUMERO_PRUEBA, progreso);
  if (acceso !== 'ok') {
    return (
      <main className="pagina">
        <p>{acceso === 'profesor' ? 'El profesor todavía no ha abierto La Prueba.' : `Completa antes la misión ${NUM_MISIONES}.`}</p>
        <Link to="/">Volver al mapa</Link>
      </main>
    );
  }
  return <Prueba />;
}

type Fase = 'intro' | 'tarea' | 'final';

function Prueba() {
  const datos = useDatos();
  const [fase, setFase] = useState<Fase>('intro');
  const [intento, setIntento] = useState<IntentoPrueba | null>(null);
  const [shell, setShell] = useState<Shell>(() => escenarioTarea(TAREAS_PRUEBA[0]));
  const [superada, setSuperada] = useState(false);
  /** Tarea en pantalla: se queda la completada hasta pulsar "Siguiente tarea". */
  const [tareaId, setTareaId] = useState(TAREAS_PRUEBA[0].id);
  const [confirmar, setConfirmar] = useState(false);
  const [errorGuardar, setErrorGuardar] = useState(false);
  const [chuleta, setChuleta] = useState(false);
  const [salir, setSalir] = useState(false);
  const navegar = useNavigate();
  const pendientes = useRef<EntradaHistorial[]>([]);
  const guardadas = useRef(0);
  const eventos = useRef<EventoOrden[]>([]);
  const intentoRef = useRef(intento);
  const shellRef = useRef(shell);
  useLayoutEffect(() => {
    intentoRef.current = intento;
    shellRef.current = shell;
  });

  const enCurso = datos.progreso.pruebaEnCurso;
  const tarea = TAREAS_PRUEBA.find((t) => t.id === tareaId) ?? TAREAS_PRUEBA[0];

  /** Guarda el intento y lo que falta del historial, y apunta en el progreso cómo retomarlo. */
  const guardar = (i: IntentoPrueba) => {
    const nuevas = pendientes.current.splice(0);
    guardadas.current += nuevas.length;
    datos
      .guardarIntento(i, nuevas)
      .then(() => setErrorGuardar(false))
      .catch((e) => {
        console.error(e);
        setErrorGuardar(true);
      });
    const terminado = i.estado !== 'en_curso';
    datos.actualizarProgreso((p) => ({
      ...p,
      mejorNivelPrueba: Math.max(p.mejorNivelPrueba ?? 0, i.nivelAlcanzado),
      pruebaEnCurso: terminado
        ? null
        : { intento: i.id, inicio: i.inicio, tareasCompletadas: i.tareasCompletadas, reinicios: i.reinicios, historial: guardadas.current },
    }));
    if (i.nivelAlcanzado >= 5) datos.ganarLogros(['neo']);
  };

  const irATarea = (i: IntentoPrueba) => {
    eventos.current = [];
    setSuperada(false);
    const t = TAREAS_PRUEBA.find((x) => x.id === i.tareaActual) ?? TAREAS_PRUEBA[0];
    setTareaId(t.id);
    setShell(escenarioTarea(t));
    setFase('tarea');
  };

  const empezar = async () => {
    const i = nuevoIntento(`${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`, Date.now());
    pendientes.current = [];
    guardadas.current = 0;
    try {
      await datos.crearIntento(i);
    } catch (e) {
      console.error(e);
      setErrorGuardar(true);
      return;
    }
    setIntento(i);
    guardar(i);
    irATarea(i);
  };

  const continuar = () => {
    if (!enCurso) return;
    let i: IntentoPrueba = { ...nuevoIntento(enCurso.intento, enCurso.inicio), reinicios: enCurso.reinicios };
    for (const id of enCurso.tareasCompletadas) i = completarTarea(i, id);
    pendientes.current = [];
    guardadas.current = enCurso.historial;
    setIntento(i);
    irATarea(i);
  };

  const anotar = (e: EntradaHistorial) => {
    if (guardadas.current + pendientes.current.length < MAX_HISTORIAL) pendientes.current.push(e);
  };

  const alEjecutar = async (o: OrdenEjecutada) => {
    const i = intentoRef.current;
    const s = shellRef.current;
    if (!i || superada) return;
    const t = TAREAS_PRUEBA.find((x) => x.id === i.tareaActual)!;
    anotar({ t: Date.now(), tarea: t.id, cmd: o.linea.slice(0, 300), ok: o.resultado.codigos.length === 0 });
    eventos.current.push({
      linea: o.linea,
      salida: o.salida,
      codigos: o.resultado.codigos,
      cwd: formatearRuta(s.rutaActual()),
      prompt: s.textoPrompt(),
      formatoPrompt: s.formatoPrompt,
      reloj: marcaReloj(s),
    });
    const r = await validar(t.validador, { eventos: eventos.current, vfs: s.vfs });
    if (!r.ok || intentoRef.current !== i) {
      if (pendientes.current.length >= 20) guardar(i);
      return;
    }
    const nuevo = completarTarea(i, t.id);
    setIntento(nuevo);
    setSuperada(true);
    guardar(nuevo);
  };

  const siguiente = () => {
    const i = intentoRef.current;
    if (!i) return;
    if (i.estado !== 'en_curso') return setFase('final');
    irATarea(i);
  };

  const reiniciar = () => {
    const i = intentoRef.current;
    if (!i) return;
    const nuevo = { ...i, reinicios: i.reinicios + 1 };
    anotar({ t: Date.now(), tarea: i.tareaActual, cmd: '[Reiniciar tarea]', ok: true });
    setIntento(nuevo);
    guardar(nuevo);
    irATarea(nuevo);
  };

  const finalizar = () => {
    const i = intentoRef.current;
    if (!i) return;
    const nuevo: IntentoPrueba = { ...i, estado: 'finalizado', fin: Date.now() };
    setIntento(nuevo);
    guardar(nuevo);
    setConfirmar(false);
    setFase('final');
  };

  const numeroTarea = TAREAS_PRUEBA.indexOf(tarea) + 1;
  return (
    <div className="mision">
      <header className="mision__barra">
        <h1>
          <TextoDescifrado texto="La Prueba" />
        </h1>
        <span className="mision__progreso">
          {fase === 'tarea' ? `Tarea ${numeroTarea} de ${TAREAS_PRUEBA.length}` : fase === 'final' ? 'Terminada' : 'Introducción'}
        </span>
        {fase === 'tarea' && <ChipVigilancia zona="prueba" detalle="La Prueba" />}
        <div className="mision__botones">
          {fase === 'tarea' && (
            <button type="button" className="boton boton--secundario" onClick={reiniciar} disabled={superada}>
              Reiniciar tarea
            </button>
          )}
          <button type="button" className="boton boton--secundario" onClick={() => setChuleta(true)}>
            Chuleta de teclado
          </button>
          {fase === 'tarea' ? (
            <button type="button" className="boton mision__salir" onClick={() => setSalir(true)}>
              Salir
            </button>
          ) : (
            <Link to="/" className="boton mision__salir">
              Salir
            </Link>
          )}
        </div>
      </header>
      <div className="mision__cuerpo">
        <section className="mision__terminal" aria-label="Terminal">
          <Terminal
            shell={shell}
            alEjecutar={fase === 'tarea' ? alEjecutar : undefined}
            alSalir={() => {
              // Con una tarea a medias, `exit` hace lo mismo que el botón Salir: pide confirmación.
              if (fase !== 'tarea') return void navegar('/');
              setSalir(true);
              return false;
            }}
          />
        </section>
        <aside className="tutor" aria-live="polite" aria-label="Tarea de la Prueba">
          {errorGuardar && (
            <p className="acceso__error" role="alert">
              No se ha podido guardar el avance. Comprueba la conexión; se volverá a intentar en la siguiente tarea.
            </p>
          )}
          {fase === 'intro' && <Intro enCurso={!!enCurso} hechas={enCurso?.tareasCompletadas.length ?? 0} alEmpezar={() => void empezar()} alContinuar={continuar} mejorNivel={datos.progreso.mejorNivelPrueba ?? 0} />}
          {fase === 'tarea' && intento && (
            <div className="tutor__bloque">
              <p className="tutor__etiqueta">
                Nivel {tarea.nivel} · {NIVELES_PRUEBA[tarea.nivel - 1]}
              </p>
              <Niveles completadas={intento.tareasCompletadas} />
              <h2>Tarea {tarea.id}</h2>
              <Texto md={tarea.enunciado} />
              {superada ? (
                <div className="tutor__exito">
                  <p>
                    <strong>Tarea completada.</strong>
                  </p>
                  <button type="button" className="boton" onClick={siguiente} autoFocus>
                    {intento.estado === 'en_curso' ? 'Siguiente tarea' : 'Ver el resultado'}
                  </button>
                </div>
              ) : (
                <p className="tutor__nota">Sin pistas ni explicaciones: solo los mensajes de CMD. Si te atascas, puedes reiniciar la tarea o finalizar.</p>
              )}
              <div className="prueba__finalizar">
                {!confirmar ? (
                  <button type="button" className="boton boton--secundario" onClick={() => setConfirmar(true)}>
                    Finalizar prueba
                  </button>
                ) : (
                  <div role="alertdialog" aria-label="Confirmar el final de la prueba">
                    <p>¿Seguro que quieres terminar? Lo que has completado cuenta; las tareas que faltan, no.</p>
                    <div className="tutor__acciones">
                      <button type="button" className="boton" onClick={finalizar}>
                        Sí, terminar
                      </button>
                      <button type="button" className="boton boton--secundario" onClick={() => setConfirmar(false)}>
                        Seguir con la prueba
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
          {fase !== 'final' && <NotaVigilancia zona="prueba" />}
          {fase === 'final' && intento && <Final intento={intento} />}
        </aside>
      </div>
      {chuleta && <Chuleta alCerrar={() => setChuleta(false)} />}
      {salir && (
        <ConfirmarSalida
          tarea={numeroTarea}
          alCancelar={() => setSalir(false)}
          alSalir={() => {
            // Guarda lo que quede del historial; el intento sigue en curso y se retoma desde el mapa.
            if (intentoRef.current) guardar(intentoRef.current);
            navegar('/');
          }}
        />
      )}
    </div>
  );
}

function Intro({
  enCurso,
  hechas,
  mejorNivel,
  alEmpezar,
  alContinuar,
}: {
  enCurso: boolean;
  hechas: number;
  mejorNivel: number;
  alEmpezar: () => void;
  alContinuar: () => void;
}) {
  return (
    <div className="tutor__bloque">
      <p className="tutor__etiqueta">Misión {NUMERO_PRUEBA}</p>
      <h2>La Prueba</h2>
      <div className="prueba__morfeo">
        <Avatar variante={PERSONAJES[LINEA_PRUEBA.quien].avatar} hablando={false} ancho={64} />
        <p>
          <strong>{PERSONAJES[LINEA_PRUEBA.quien].nombre}:</strong> {LINEA_PRUEBA.texto}
        </p>
      </div>
      <p>Es el examen final: {TAREAS_PRUEBA.length} tareas en 5 niveles, de lo más fácil a lo más difícil.</p>
      <ul className="prueba__reglas">
        <li>
          <strong>Sin ayuda:</strong> no hay pistas ni explicaciones de {TUTOR_NAME}, solo los mensajes de CMD.
        </li>
        <li>
          <strong>En orden:</strong> cada tarea se desbloquea al completar la anterior. No hay cronómetro.
        </li>
        <li>
          <strong>Puedes terminar cuando quieras:</strong> lo que hayas completado cuenta.
        </li>
        <li>
          <strong>Se puede repetir:</strong> vale tu mejor intento.
        </li>
        <li>
          <strong>La nota la ve el profesor.</strong> Tú verás el nivel que alcanzas.
        </li>
      </ul>
      {mejorNivel > 0 && <p>Tu mejor resultado hasta ahora: nivel {mejorNivel} de 5.</p>}
      <div className="tutor__acciones">
        {enCurso ? (
          <>
            <button type="button" className="boton" onClick={alContinuar} autoFocus>
              Continuar (tarea {hechas + 1})
            </button>
            <button type="button" className="boton boton--secundario" onClick={alEmpezar}>
              Empezar un intento nuevo
            </button>
          </>
        ) : (
          <button type="button" className="boton" onClick={alEmpezar} autoFocus>
            Empezar la prueba
          </button>
        )}
      </div>
    </div>
  );
}

/** Barra de progreso por niveles: cuántas tareas de cada nivel están hechas (no se ven las futuras). */
function Niveles({ completadas }: { completadas: string[] }) {
  return (
    <ol className="prueba__niveles" aria-label="Progreso por niveles">
      {([1, 2, 3, 4, 5] as const).map((n) => {
        const total = TAREAS_PRUEBA.filter((t) => t.nivel === n).length;
        const hechas = TAREAS_PRUEBA.filter((t) => t.nivel === n && completadas.includes(t.id)).length;
        return (
          <li key={n} title={`Nivel ${n}: ${hechas} de ${total}`}>
            <span className="prueba__barra">
              <span style={{ width: `${(hechas / total) * 100}%` }} />
            </span>
            <span className="prueba__nivel">
              N{n} {hechas}/{total}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function Final({ intento }: { intento: IntentoPrueba }) {
  const { progreso } = useDatos();
  const rango = rangoDe(progreso, numeroDe);
  const n = intento.nivelAlcanzado;
  const mensaje =
    n >= 5
      ? 'Has completado los cinco niveles. Ya ves el código.'
      : n >= 3
        ? 'Buen trabajo: dominas lo esencial de la consola. Con un poco más de práctica llegarás arriba.'
        : n >= 1
          ? 'Has dado los primeros pasos. Repasa las misiones y vuelve a intentarlo cuando quieras.'
          : 'Cada intento cuenta para aprender. Repasa las primeras misiones y vuelve a probar.';
  return (
    <div className="tutor__bloque">
      <p className="tutor__etiqueta">Resultado</p>
      <h2>Prueba terminada</h2>
      <p>
        Nivel alcanzado: <strong>{n} de 5</strong>
        {n > 0 && <> ({NIVELES_PRUEBA[n - 1]})</>}.
      </p>
      <p>Tareas completadas: {intento.tareasCompletadas.length} de {TAREAS_PRUEBA.length}.</p>
      <div className="resultado__rango">
        <Insignia rango={rango} tamano={48} />
        <div>
          <p className="tutor__etiqueta">Tu rango</p>
          <p className="resultado__rango-nombre">{rango.nombre}</p>
        </div>
      </div>
      <p>{mensaje}</p>
      <p className="tutor__nota">La nota la verá tu profesor. Puedes repetir la prueba: vale tu mejor intento.</p>
      <div className="tutor__acciones">
        <Link to="/" className="boton">
          Volver al mapa
        </Link>
      </div>
    </div>
  );
}

/** Confirmación al salir con la Prueba a medias: lo hecho se guarda y se puede continuar. */
function ConfirmarSalida({ tarea, alCancelar, alSalir }: { tarea: number; alCancelar: () => void; alSalir: () => void }) {
  const boton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    boton.current?.focus();
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && alCancelar();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [alCancelar]);
  return (
    <div className="modal__fondo" onClick={alCancelar}>
      <div className="modal" role="alertdialog" aria-modal="true" aria-labelledby="titulo-salir" onClick={(e) => e.stopPropagation()}>
        <h2 id="titulo-salir">¿Salir de La Prueba?</h2>
        <p>
          Las tareas que has terminado quedan guardadas. Podrás continuar desde la tarea {tarea} con el botón <strong>Continuar</strong> del mapa.
        </p>
        <p className="modal__nota">Lo que hayas hecho en la tarea {tarea} sin terminarla se pierde. El tiempo de la Prueba sigue contando.</p>
        <div className="mision__botones">
          <button ref={boton} type="button" className="boton" onClick={alCancelar}>
            Seguir con la Prueba
          </button>
          <button type="button" className="boton boton--secundario" onClick={alSalir}>
            Salir
          </button>
        </div>
      </div>
    </div>
  );
}
