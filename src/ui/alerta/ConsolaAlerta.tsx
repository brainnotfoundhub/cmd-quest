// La consola aparte de la Alerta roja: misma pantalla que una misión, con el reloj y cómo va la clase.

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { AlertaDef } from '../../content/alertas';
import { MISIONES } from '../../content/missions';
import { type CodigoError, type Shell, formatearRuta } from '../../engine';
import { type EstadoClase, XP_NAVE, XP_ORDEN } from '../../game/alerta';
import { crearEscenario, scriptPropio } from '../../game/escenario';
import { logrosDeOrden } from '../../game/logros';
import { type EventoOrden, type Objetivo, validar } from '../../game/validadores';
import { Chuleta } from '../Chuleta';
import { useDatos } from '../contexto';
import { ExplicacionError, Objetivos } from '../Mision';
import { Terminal } from '../terminal/Terminal';
import type { OrdenEjecutada } from '../terminal/consola';
import { Texto } from '../Texto';
import { Cuadros } from './Cuadros';

interface Props {
  def: AlertaDef;
  /** Oculta (el alumno ha vuelto a su misión) conserva lo que llevara escrito. */
  visible: boolean;
  tiempo: string;
  activa: boolean;
  hecho: boolean;
  clase: EstadoClase;
  /** XP que ya tenía de este reto antes de la alerta. */
  antes: number;
  volver: string;
  alCumplir: () => Promise<void>;
  alSalir: () => void;
}

export function ConsolaAlerta({ def, visible, tiempo, activa, hecho, clase, antes, volver, alCumplir, alSalir }: Props) {
  const { ganarLogros } = useDatos();
  const m = MISIONES.find((x) => x.id === def.mision)!;
  const [shell, setShell] = useState<Shell>(() => crearEscenario(m, def));
  const [objetivos, setObjetivos] = useState<Objetivo[]>([]);
  const [error, setError] = useState<{ codigo: CodigoError; linea: string } | null>(null);
  const [envio, setEnvio] = useState<'no' | 'enviando' | 'tarde'>('no');
  const [chuleta, setChuleta] = useState(false);
  const eventos = useRef<EventoOrden[]>([]);
  const errores = useRef(0);
  const resuelto = useRef(hecho);
  const shellRef = useRef(shell);
  const raiz = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    shellRef.current = shell;
  });
  useEffect(() => {
    if (visible) raiz.current?.querySelector<HTMLElement>('.xterm-helper-textarea')?.focus();
  }, [visible]);

  const reiniciar = () => {
    eventos.current = [];
    setObjetivos([]);
    setError(null);
    setShell(crearEscenario(m, def));
  };

  const alEjecutar = async (o: OrdenEjecutada) => {
    const s = shellRef.current;
    const lista = eventos.current;
    lista.push({
      linea: o.linea,
      salida: o.salida,
      codigos: o.resultado.codigos,
      cwd: formatearRuta(s.rutaActual()),
      prompt: s.textoPrompt(),
      formatoPrompt: s.formatoPrompt,
    });
    ganarLogros(
      logrosDeOrden(
        { linea: o.linea, codigos: o.resultado.codigos, hechos: o.resultado.hechos },
        { scriptPropio: (ruta) => scriptPropio(m, def, s, ruta) },
      ),
    );
    const codigo = o.resultado.codigos[0];
    setError(codigo ? { codigo, linea: o.linea } : null);
    if (codigo) errores.current++;
    if (resuelto.current) return;
    const r = await validar(def.validador, { eventos: lista, vfs: s.vfs });
    // Se ha reiniciado el escenario mientras se validaba.
    if (eventos.current !== lista || resuelto.current) return;
    setObjetivos(r.objetivos);
    if (!r.ok) return;
    resuelto.current = true;
    setError(null);
    setEnvio('enviando');
    const limpio = errores.current === 0;
    try {
      await alCumplir();
      if (limpio) ganarLogros(['sangre_fria']);
    } catch (e) {
      // Las reglas no la aceptan fuera de tiempo.
      console.warn('Alerta roja: orden fuera de tiempo', e);
      setEnvio('tarde');
    }
  };

  const ambiente = !activa ? (clase.salvada ? 'acierto' : 'rastreo-bajo') : hecho ? 'acierto' : 'alerta';
  return (
    <div className="mision mision--alerta" data-ambiente={ambiente} ref={raiz} role="dialog" aria-modal="true" aria-label="Alerta roja">
      <header className="mision__barra">
        <span className="mision__lugar">Dentro de la Matrix</span>
        <h1>Alerta roja</h1>
        <span className="mision__progreso">{def.titulo}</span>
        <span className="alerta__reloj alerta__reloj--barra" role="timer">
          {tiempo}
        </span>
        <div className="mision__botones">
          <button type="button" className="boton boton--secundario" onClick={reiniciar} disabled={!activa}>
            Reiniciar escenario
          </button>
          <button type="button" className="boton boton--secundario" onClick={() => setChuleta(true)}>
            Chuleta de teclado
          </button>
          <button type="button" className={activa && !hecho ? 'boton boton--secundario' : 'boton'} onClick={alSalir}>
            {volver}
          </button>
        </div>
      </header>
      <div className="mision__cuerpo">
        <section className="mision__terminal" aria-label="Terminal">
          <Terminal shell={shell} bloqueado={!activa} alEjecutar={alEjecutar} alSalir={alSalir} />
        </section>
        <aside className="tutor" aria-label="Orden para la clase" aria-live="polite">
          <div className="tutor__bloque">
            <p className="tutor__etiqueta">Orden para toda la clase</p>
            {!activa ? (
              <Final hecho={hecho} clase={clase} antes={antes} />
            ) : hecho ? (
              <Cumplida def={def} clase={clase} antes={antes} />
            ) : (
              <>
                <h2>{def.titulo}</h2>
                <Texto md={def.enunciado} />
                <Objetivos objetivos={objetivos} />
                {envio === 'enviando' && <p role="status">Orden cumplida. Avisando a la nave…</p>}
                {envio === 'tarde' && <p role="status">La orden está bien, pero no ha llegado a tiempo.</p>}
                <ExplicacionError error={error} mision={m.numero} />
                <p className="tutor__nota">Aquí no hay pistas ni rastreo: los fallos no quitan nada.</p>
              </>
            )}
            <div className="alerta__clase">
              <p className="tutor__etiqueta">La clase</p>
              <p>
                <strong>
                  {clase.superados} de {clase.conectados}
                </strong>{' '}
                lo {clase.superados === 1 ? 'ha' : 'han'} conseguido. {clase.salvada ? 'La nave está a salvo.' : `Hacen falta ${clase.objetivo}.`}
              </p>
              <Cuadros hechos={clase.superados} total={clase.conectados} />
            </div>
          </div>
        </aside>
      </div>
      {chuleta && <Chuleta alCerrar={() => setChuleta(false)} />}
    </div>
  );
}

/** Lo que gana en esta alerta: cada reto puntúa una sola vez. */
function Ganancia({ salvada, antes }: { salvada: boolean; antes: number }) {
  const orden = Math.max(0, XP_ORDEN - antes);
  const nave = Math.max(0, XP_ORDEN + XP_NAVE - Math.max(antes, XP_ORDEN));
  if (!orden && !nave) return <p>Ya tenías toda la XP de este reto, pero la clase te necesitaba.</p>;
  if (salvada) return <p>{<strong>+{orden + nave} XP de retos.</strong>} La nave se ha salvado.</p>;
  if (!orden) return <p>Ya tenías los {XP_ORDEN} XP de este reto. Si la nave se salva, otros {nave} para ti.</p>;
  return (
    <p>
      <strong>+{orden} XP de retos.</strong> Si la nave se salva, otros {nave} para ti.
    </p>
  );
}

function Cumplida({ def, clase, antes }: { def: AlertaDef; clase: EstadoClase; antes: number }) {
  return (
    <>
      <h2>Orden cumplida</h2>
      <div className="tutor__exito" role="status">
        <Ganancia salvada={clase.salvada} antes={antes} />
      </div>
      <p>
        ¿Alguien cerca se ha atascado? Ayúdale <strong>sin darle la solución</strong>: pregúntale {def.ayuda}.
      </p>
    </>
  );
}

function Final({ hecho, clase, antes }: { hecho: boolean; clase: EstadoClase; antes: number }) {
  if (clase.salvada)
    return (
      <>
        <h2>La nave se salva</h2>
        <div className="tutor__exito" role="status">
          {hecho ? <Ganancia salvada antes={antes} /> : <p>Lo habéis conseguido entre todos.</p>}
        </div>
      </>
    );
  const xp = Math.max(0, XP_ORDEN - antes);
  return (
    <>
      <h2>Se han acercado</h2>
      <p role="status">
        Esta vez los agentes han llegado antes. La nave sigue entera y se puede volver a intentar.
        {hecho && xp > 0 && ` Cumpliste la orden: te quedas tus ${xp} XP.`}
      </p>
    </>
  );
}
