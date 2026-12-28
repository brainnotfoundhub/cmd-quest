// Panel del profesor: lanzar la Alerta roja, seguirla y ver las anteriores.

import { useEffect, useRef, useState } from 'react';
import { ALERTAS } from '../../content/alertas';
import { MISIONES } from '../../content/missions';
import { acabadaDelTodo } from '../../firebase/alertas';
import type { ConfigGlobal } from '../../firebase/modelo';
import { type ServicioFirebase, esPermisoDenegado } from '../../firebase/servicio';
import { type Alerta, OPCIONES_MINUTOS, OPCIONES_PORCENTAJE, PORCENTAJE_INICIAL, enMarcha, estadoClase, quedan, reloj } from '../../game/alerta';
import { useAhora, useParticipantes } from '../alerta/comun';
import { useRelojProfesor } from '../alerta/relojProfesor';
import '../alerta/Alerta.css';
import { fechaHora } from './comun';

const numeroDe = (mision: string) => MISIONES.find((m) => m.id === mision)?.numero ?? 0;
const abrirProyector = () => window.open('#/proyector', 'cmdq-proyector');

export function AlertaRoja({ config, servicio }: { config: ConfigGlobal; servicio: ServicioFirebase }) {
  const [alertas, setAlertas] = useState<Alerta[] | null>(null);
  const [fallo, setFallo] = useState<string | null>(null);
  useEffect(
    () =>
      servicio.alertas.escuchar(50, setAlertas, (e) => {
        console.error(e);
        setFallo(
          esPermisoDenegado(e)
            ? 'Faltan las reglas nuevas de Firestore: pega el contenido de firebase/firestore.rules en la consola de Firebase, publícalo y recarga esta página.'
            : 'No se han podido leer las alertas. Recarga la página.',
        );
      }),
    [servicio],
  );
  const ultima = alertas?.[0] ?? null;
  const desfase = useRelojProfesor(servicio, ultima);
  const ahora = useAhora(desfase, true);
  const activa = ultima && enMarcha(ultima, ahora) ? ultima : null;

  // El resultado de cada alerta acabada se guarda una vez, para no volver a leer a toda la clase.
  const resumidas = useRef(new Set<string>());
  useEffect(() => {
    for (const a of alertas ?? []) {
      if (a.resumen || resumidas.current.has(a.id) || !acabadaDelTodo(a, ahora)) continue;
      resumidas.current.add(a.id);
      servicio.alertas.resumir(a).catch((e: unknown) => console.warn('Resumen de la alerta', e));
    }
  }, [alertas, ahora, servicio]);

  const hacer = (accion: Promise<void>) => {
    accion
      .then(() => setFallo(null))
      .catch((e: unknown) => {
        console.error(e);
        setFallo('No se ha podido guardar el cambio.');
      });
  };

  if (fallo && !alertas) {
    return (
      <p className="acceso__error" role="alert">
        {fallo}
      </p>
    );
  }
  if (!alertas) return <p>Cargando…</p>;
  return (
    <div className="profesor__columnas alerta-panel__columnas">
      {fallo && (
        <p className="acceso__error" role="alert">
          {fallo}
        </p>
      )}
      {activa ? (
        <EnMarcha alerta={activa} servicio={servicio} ahora={ahora} hacer={hacer} />
      ) : (
        <Lanzar config={config} alertas={alertas} alLanzar={(o) => hacer(servicio.alertas.lanzar(o))} />
      )}
      <Anteriores alertas={alertas.filter((a) => a !== activa).slice(0, 10)} />
    </div>
  );
}

function EnMarcha({ alerta, servicio, ahora, hacer }: { alerta: Alerta; servicio: ServicioFirebase; ahora: number; hacer: (a: Promise<void>) => void }) {
  const participantes = useParticipantes(servicio, alerta.id);
  const c = estadoClase(alerta, participantes ?? [], ahora);
  return (
    <section className="profesor__seccion alerta-panel--marcha" aria-labelledby="t-marcha">
      <h2 id="t-marcha">Alerta en marcha: {ALERTAS.find((a) => a.id === alerta.reto)?.titulo ?? alerta.reto}</h2>
      <dl className="alerta-panel__cifras">
        <div>
          <dt>Tiempo que queda</dt>
          <dd className="alerta-panel__tiempo">{reloj(quedan(alerta, ahora))}</dd>
        </div>
        <div>
          <dt>Lo han conseguido</dt>
          <dd>
            {c.superados} de {c.conectados}
          </dd>
        </div>
        <div>
          <dt>{c.salvada ? 'Nave salvada' : `Hacen falta (${alerta.porcentaje} %)`}</dt>
          <dd>{c.salvada ? '✓' : c.objetivo}</dd>
        </div>
      </dl>
      <div className="profesor__fila">
        <button type="button" className="boton" onClick={abrirProyector}>
          Abrir proyector
        </button>
        <button type="button" className="boton boton--secundario" onClick={() => hacer(servicio.alertas.darTiempo(alerta.id, 60))}>
          Dar un minuto más
        </button>
        <button type="button" className="boton boton--secundario" onClick={() => hacer(servicio.alertas.terminar(alerta.id))}>
          Terminar ahora
        </button>
      </div>
    </section>
  );
}

function Lanzar({
  config,
  alertas,
  alLanzar,
}: {
  config: ConfigGlobal;
  alertas: Alerta[];
  alLanzar: (o: { reto: string; duracion: number; porcentaje: number }) => void;
}) {
  const [elegido, setElegido] = useState<string | null>(null);
  const [minutos, setMinutos] = useState<number>(3);
  const [porcentaje, setPorcentaje] = useState<number>(PORCENTAJE_INICIAL);
  const [enviando, setEnviando] = useState(false);
  const def = ALERTAS.find((a) => a.id === elegido && numeroDe(a.mision) <= config.desbloqueadoHasta);
  return (
    <section className="profesor__seccion" aria-labelledby="t-lanzar">
      <h2 id="t-lanzar">Lanzar una alerta roja</h2>
      <p>
        Un reto corto para toda la clase a la vez. A los alumnos conectados les salta el aviso y su misión se queda como estaba. No interrumpe a
        quien esté haciendo La Prueba.
      </p>
      <div className="profesor__scroll">
        <table className="profesor__tabla alerta-panel__retos">
          <thead>
            <tr>
              <th>Reto (uno por misión)</th>
              <th>Qué se practica</th>
              <th className="num">Tiempo</th>
              <th>Última vez</th>
            </tr>
          </thead>
          <tbody>
            {ALERTAS.map((a) => {
              const n = numeroDe(a.mision);
              const cerrada = n > config.desbloqueadoHasta;
              const previa = alertas.find((x) => x.reto === a.id);
              return (
                <tr key={a.id} className={cerrada ? 'inactivo' : a.id === def?.id ? 'elegido' : ''}>
                  <td>
                    <label>
                      <input
                        type="radio"
                        name="reto-alerta"
                        checked={a.id === def?.id}
                        disabled={cerrada}
                        onChange={() => {
                          setElegido(a.id);
                          setMinutos(a.minutos);
                        }}
                      />
                      {n} · {a.titulo}
                    </label>
                  </td>
                  <td>{a.practica}</td>
                  <td className="num">{a.minutos} min</td>
                  <td>{cerrada ? 'Misión cerrada' : !previa ? 'Sin lanzar' : <Resultado alerta={previa} />}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="profesor__fila alerta-panel__pie">
        <label>
          Duración
          <select className="campo" value={minutos} onChange={(e) => setMinutos(Number(e.target.value))}>
            {OPCIONES_MINUTOS.map((n) => (
              <option key={n} value={n}>
                {n} minutos
              </option>
            ))}
          </select>
        </label>
        <label>
          La clase gana si lo supera
          <select className="campo" value={porcentaje} onChange={(e) => setPorcentaje(Number(e.target.value))}>
            {OPCIONES_PORCENTAJE.map((n) => (
              <option key={n} value={n}>
                el {n} % de los conectados
              </option>
            ))}
          </select>
        </label>
        <span className="alerta-panel__hueco" />
        <button type="button" className="boton boton--secundario" onClick={abrirProyector}>
          Abrir proyector
        </button>
        <button
          type="button"
          className="boton boton--alerta"
          disabled={!def || enviando}
          onClick={() => {
            if (!def) return;
            // Un doble clic no lanza dos alertas; se libera por si la primera falla.
            setEnviando(true);
            setTimeout(() => setEnviando(false), 3000);
            alLanzar({ reto: def.id, duracion: minutos * 60, porcentaje });
          }}
        >
          Lanzar alerta
        </button>
      </div>
    </section>
  );
}

function Resultado({ alerta }: { alerta: Alerta }) {
  if (!alerta.resumen) return <>Calculando…</>;
  return alerta.resumen.salvada ? <span className="alerta-panel__salvada">Salvada</span> : <span className="profesor__aviso">Perdida</span>;
}

function Anteriores({ alertas }: { alertas: Alerta[] }) {
  if (!alertas.length) return null;
  return (
    <section className="profesor__seccion" aria-labelledby="t-anteriores">
      <h2 id="t-anteriores">Alertas anteriores</h2>
      <table className="profesor__tabla">
        <thead>
          <tr>
            <th>Cuándo</th>
            <th>Reto</th>
            <th>Lo consiguieron</th>
            <th>La nave</th>
          </tr>
        </thead>
        <tbody>
          {alertas.map((a) => {
            const def = ALERTAS.find((x) => x.id === a.reto);
            return (
              <tr key={a.id}>
                <td>{fechaHora(a.inicio)}</td>
                <td>{def ? `${numeroDe(def.mision)} · ${def.titulo}` : a.reto}</td>
                <td>{a.resumen ? `${a.resumen.superados} de ${a.resumen.conectados}` : '—'}</td>
                <td>
                  <Resultado alerta={a} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}
