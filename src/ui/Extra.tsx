// Reto extra de una misión: opcional, sin tutorial, pistas ni explicación de los errores, con acceso propio desde el mapa.
// Da una estrella extra; al tener las de todas las misiones, el logro «El Elegido».

import { useLayoutEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { MISIONES, NUMERO_PRUEBA } from '../content/missions';
import { EXTRAS } from '../content/missions/extras';
import type { MissionDef } from '../content/missions/types';
import { type Shell, formatearRuta } from '../engine';
import { misionAccesible } from '../game/acceso';
import { Cronometro } from '../game/cronometro';
import { crearEscenario, escenarioTrasLocalizar, scriptPropio } from '../game/escenario';
import { conExtraHecho, extraActivo, extraHecho, extraVisible, logrosDeExtras } from '../game/extras';
import { ambienteDeReto } from '../game/ambiente';
import { guardarContadores, leerContadores, logro, logrosDeOrden } from '../game/logros';
import { progresoDe } from '../game/progreso';
import { RASTREO_MAX, rastreoTrasOrden } from '../game/rastreo';
import { type EventoOrden, type Objetivo, avance, marcaReloj, validar } from '../game/validadores';
import { Chuleta } from './Chuleta';
import { useDatos } from './contexto';
import { Objetivos } from './Mision';
import { LINEAS_RASTREO, LINEA_LOCALIZADO, type Linea } from './nave/historia';
import { FraseTripulacion, IndicadorRastreo } from './Rastreo';
import { ChipVigilancia, NotaVigilancia } from './Vigilancia';
import { Terminal } from './terminal/Terminal';
import type { OrdenEjecutada } from './terminal/consola';
import { Texto } from './Texto';
import { TextoDescifrado } from './TextoDescifrado';
import { useTitulo } from './titulo';
import { useTodasAbiertas } from './todasAbiertas';

export function PantallaExtra() {
  const { id } = useParams();
  const { sesion, config, progreso } = useDatos();
  const revisar = useTodasAbiertas(sesion.t === 'local') || (sesion.t === 'dentro' && sesion.usuario.rol === 'profesor');
  const m = MISIONES.find((x) => x.id === id);
  const activo = m !== undefined && extraActivo(config, m.numero);
  const visible =
    m !== undefined &&
    (revisar ||
      extraVisible({
        acceso: misionAccesible(m.numero, config?.desbloqueadoHasta ?? NUMERO_PRUEBA, progreso),
        activo,
        mision: progresoDe(progreso, m.id),
      }));
  if (!m || !visible) {
    return (
      <main className="pagina">
        <p>{!m ? 'No existe ese reto extra.' : activo ? 'Completa antes la misión para abrir su reto extra.' : 'El profesor ha desactivado este reto extra.'}</p>
        <Link to="/">Volver al mapa</Link>
      </main>
    );
  }
  return <Extra key={m.id} m={m} />;
}

interface Vista {
  objetivos: Objetivo[];
  superado: boolean;
  fallos: number;
}

const VISTA_INICIAL: Vista = { objetivos: [], superado: false, fallos: 0 };

function Extra({ m }: { m: MissionDef }) {
  const reto = EXTRAS[m.id];
  const datos = useDatos();
  const navegar = useNavigate();
  useTitulo(`Extra ${m.numero} · ${reto.titulo}`);
  const [shell, setShell] = useState<Shell>(() => crearEscenario(m, reto));
  const [vista, setVista] = useState<Vista>(VISTA_INICIAL);
  const [chuleta, setChuleta] = useState(false);
  const [logros, setLogros] = useState<string[]>([]);
  /** ¿Lo tenía ya al entrar? (para no anunciar otra vez la estrella). */
  const [repetido] = useState(() => extraHecho(datos.progreso, m.id));
  const [rastreo, setRastreo] = useState(0);
  /** Frases de Tanque pendientes: explicar el rastreo (una sola vez) o avisar de que te han localizado. */
  const [frases, setFrases] = useState<Linea[]>(() => (leerContadores(datos.claveLocal).rastreoExplicado ? [] : LINEAS_RASTREO));
  const frase = frases[0] as Linea | undefined;
  const seguirFrase = () => {
    if (frase !== LINEA_LOCALIZADO) guardarContadores(datos.claveLocal, { ...leerContadores(datos.claveLocal), rastreoExplicado: true });
    setFrases((f) => f.slice(1));
  };
  const eventos = useRef<EventoOrden[]>([]);
  /** Solo cuentan las órdenes con error: estos retos piden muchas órdenes seguidas sin cerrar un objetivo. */
  const fallos = useRef(0);
  /** Objetivos cumplidos a la vez, como mucho: cumplir uno nuevo baja el rastreo, porque son retos largos. */
  const cumplidos = useRef(0);
  const crono = useRef<Cronometro | null>(null);
  const shellRef = useRef(shell);
  const superadoRef = useRef(false);
  const rastreoRef = useRef(rastreo);
  useLayoutEffect(() => {
    shellRef.current = shell;
    rastreoRef.current = rastreo;
    crono.current ??= new Cronometro(Date.now());
  });

  const ganar = (ids: readonly string[]) => {
    const nuevos = datos.ganarLogros(ids);
    if (nuevos.length) setLogros((l) => [...l, ...nuevos]);
  };

  const reiniciar = () => {
    eventos.current = [];
    superadoRef.current = false;
    setVista((v) => ({ ...VISTA_INICIAL, fallos: v.fallos }));
    setShell(crearEscenario(m, reto));
  };

  const alEjecutar = async (o: OrdenEjecutada) => {
    crono.current?.marcar(Date.now());
    const s = shellRef.current;
    const lista = eventos.current;
    lista.push({
      linea: o.linea,
      salida: o.salida,
      codigos: o.resultado.codigos,
      cwd: formatearRuta(s.rutaActual()),
      prompt: s.textoPrompt(),
      formatoPrompt: s.formatoPrompt,
      reloj: marcaReloj(s),
    });
    ganar(
      logrosDeOrden(
        { linea: o.linea, codigos: o.resultado.codigos, hechos: o.resultado.hechos },
        { scriptPropio: (ruta) => scriptPropio(m, reto, s, ruta) },
      ),
    );
    if (superadoRef.current) return;
    const r = await validar(reto.validador, { eventos: lista, vfs: s.vfs });
    // Se ha reiniciado el escenario mientras se validaba.
    if (eventos.current !== lista) return;
    const fallo = o.resultado.codigos.length > 0 && !r.ok;
    if (fallo) fallos.current++;
    const ahora = avance(r);
    const avanza = ahora > cumplidos.current;
    if (avanza) cumplidos.current = ahora;
    const { nivel, localizado } = rastreoTrasOrden(rastreoRef.current, fallo ? 1 : 0, avanza);
    setRastreo(nivel);
    if (localizado) {
      cumplidos.current = 0;
      eventos.current = [];
      setShell(escenarioTrasLocalizar(m, reto, s));
      setFrases([LINEA_LOCALIZADO]);
    }
    if (r.ok) {
      superadoRef.current = true;
      const dato = { fallos: fallos.current, ms: crono.current?.ms ?? 0 };
      ganar(
        logrosDeExtras(
          datos.progreso,
          MISIONES.map((x) => x.id),
          m.id,
        ),
      );
      datos.actualizarMision(m.id, (p) => conExtraHecho(p, m.id, dato));
    }
    setVista({ objetivos: localizado ? [] : r.objetivos, superado: r.ok, fallos: fallos.current });
  };

  const localizada = frase === LINEA_LOCALIZADO;
  const nivelVisto = localizada ? RASTREO_MAX : rastreo;
  const ambiente = vista.superado ? 'extra' : ambienteDeReto({ superado: false, jefe: false, racha: 0, rastreo: nivelVisto });

  return (
    <div className="mision mision--extra" data-ambiente={ambiente}>
      <header className="mision__barra">
        <span className="mision__lugar">Dentro de la Matrix</span>
        <h1>
          <TextoDescifrado texto={`Misión ${m.numero} · Reto extra`} />
        </h1>
        <span className="mision__progreso">{reto.titulo}</span>
        <IndicadorRastreo nivel={nivelVisto} />
        <ChipVigilancia zona="extra" detalle={`Reto extra ${m.numero}`} />
        <div className="mision__botones">
          <button type="button" className="boton boton--secundario" onClick={reiniciar}>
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
          <Terminal shell={shell} bloqueado={frase !== undefined} alEjecutar={alEjecutar} alSalir={() => void navegar('/')} />
          {frase && (
            <FraseTripulacion
              key={frase.texto}
              id={frase.texto}
              linea={frase}
              etiqueta={`Reto extra · misión ${m.numero}`}
              boton={frases.length > 1 ? 'Continuar' : '¡Vamos!'}
              alSeguir={seguirFrase}
            />
          )}
        </section>
        <aside className="tutor" aria-label="Panel del reto extra" aria-live="polite">
          <div className="tutor__bloque">
            <p className="tutor__etiqueta extra-color">★ Reto extra · misión {m.numero}</p>
            <h2>{reto.titulo}</h2>
            <Texto md={reto.enunciado} />
            <Objetivos objetivos={vista.objetivos} />
            {vista.superado ? (
              <div className="tutor__exito" role="status">
                <p>
                  <strong>¡Reto extra superado!</strong>{' '}
                  {repetido ? (
                    'Ya tenías su estrella.'
                  ) : (
                    <>
                      Has ganado una estrella extra <span className="extra-color">★</span>
                    </>
                  )}
                </p>
                {logros.length > 0 && (
                  <ul>
                    {logros.map((id) => (
                      <li key={id}>
                        Logro nuevo: <strong>{logro(id)?.nombre}</strong>
                      </li>
                    ))}
                  </ul>
                )}
                <Link to="/" className="boton">
                  Volver al mapa
                </Link>
              </div>
            ) : (
              <p className="tutor__nota">
                Aquí no hay ayudas: solo los mensajes de CMD. Todo lo que necesitas lo has aprendido ya. Cada objetivo
                cumplido baja el rastreo. Fallos: {vista.fallos} (no te quitan la estrella).
              </p>
            )}
          </div>
          {!vista.superado && <NotaVigilancia zona="extra" />}
        </aside>
      </div>
      {chuleta && <Chuleta alCerrar={() => setChuleta(false)} />}
    </div>
  );
}
