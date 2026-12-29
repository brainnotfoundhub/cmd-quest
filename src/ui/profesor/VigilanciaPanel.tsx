// Panel del profesor: encender la vigilancia, ver quién está fuera del juego y el historial de salidas.

import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import type { ConfigGlobal } from '../../firebase/modelo';
import { type ServicioFirebase, esPermisoDenegado } from '../../firebase/servicio';
import {
  type ConfigVigilancia,
  DIAS_GUARDADAS,
  NOMBRE_ZONA,
  OPCIONES_SEGUNDOS,
  type Salida,
  TOPE_SALIDAS,
  ZONAS,
  type Zona,
  duracionDe,
  resumirSalidas,
  tiempoFuera,
} from '../../game/vigilancia';
import { useAhora } from '../alerta/comun';
import type { DatosPanel, Fila } from '../Profesor';
import '../Vigilancia.css';
import { fechaHora } from './comun';
import type { EstadoSalidas } from './useSalidas';

const HORA = new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit' });
const nombreDe = (u: Fila) => `${u.nombre} ${u.apellidos}`.trim();

/** Salidas de cuentas que existen; las de testers, solo si se piden. */
function usePersonas(datos: DatosPanel, { salidas, verTesters }: EstadoSalidas): { personas: Map<string, Fila>; visibles: Salida[] } {
  return useMemo(() => {
    const personas = new Map(datos.usuarios.filter((u) => u.rol === 'alumno' || (verTesters && u.rol === 'tester')).map((u) => [u.uid, u]));
    return { personas, visibles: (salidas ?? []).filter((s) => personas.has(s.uid)) };
  }, [datos.usuarios, salidas, verTesters]);
}

export function VigilanciaPanel({
  datos,
  config,
  servicio,
  vigilancia,
}: {
  datos: DatosPanel;
  config: ConfigGlobal;
  servicio: ServicioFirebase;
  vigilancia: EstadoSalidas;
}) {
  const [fallo, setFallo] = useState<string | null>(null);
  const [zona, setZona] = useState<Zona | ''>('');
  const [abierta, setAbierta] = useState<string | null>(null);
  const ahora = useAhora(vigilancia.desfase, true);
  const { personas, visibles } = usePersonas(datos, vigilancia);
  const v = config.vigilancia;

  const cambiar = (cambio: Partial<ConfigVigilancia>) => {
    servicio
      .cambiarConfig({ vigilancia: { ...v, ...cambio } })
      .then(() => setFallo(null))
      .catch((e: unknown) => {
        console.error(e);
        setFallo(
          esPermisoDenegado(e)
            ? 'No se ha podido guardar: faltan las reglas nuevas de Firestore. Pega el contenido de firebase/firestore.rules en la consola de Firebase y publícalo.'
            : 'No se ha podido guardar el cambio.',
        );
      });
  };

  const fuera = resumirSalidas(visibles, ahora).flatMap((p) => (p.salidas[0].fuera ? [p.salidas[0]] : []));
  const resumen = resumirSalidas(zona ? visibles.filter((s) => s.zona === zona) : visibles, ahora);
  const hora = (ms: number) => (vigilancia.dias === 1 ? HORA.format(ms) : fechaHora(ms));
  const error = fallo ?? vigilancia.error;

  return (
    <div className="profesor__columnas vigilancia__columnas">
      {error && (
        <p className="acceso__error" role="alert">
          {error}
        </p>
      )}
      <section className="profesor__seccion vigilancia__ajustes" aria-labelledby="t-vigilar">
        <h2 id="t-vigilar">Ajustes</h2>
        <label className="profesor__interruptor vigilancia__maestro">
          <input type="checkbox" checked={v.activa} onChange={(e) => cambiar({ activa: e.target.checked })} /> Vigilar las salidas del juego
        </label>
        <div className="profesor__fila" role="group" aria-label="Dónde se vigila">
          {ZONAS.map((z) => (
            <label key={z}>
              <input
                type="checkbox"
                checked={v.zonas.includes(z)}
                disabled={!v.activa}
                onChange={(e) => cambiar({ zonas: ZONAS.filter((x) => (x === z ? e.target.checked : v.zonas.includes(x))) })}
              />{' '}
              {NOMBRE_ZONA[z]}
            </label>
          ))}
        </div>
        <div className="profesor__fila">
          <label>
            Contar a partir de{' '}
            <select className="campo" value={v.segundos} disabled={!v.activa} onChange={(e) => cambiar({ segundos: Number(e.target.value) })}>
              {OPCIONES_SEGUNDOS.map((n) => (
                <option key={n} value={n}>
                  {n} segundos
                </option>
              ))}
            </select>
          </label>
          <label>
            <input type="checkbox" checked={v.avisar} disabled={!v.activa} onChange={(e) => cambiar({ avisar: e.target.checked })} /> Avisarme al momento
          </label>
        </div>
        <p className="acceso__nota">
          Es una pista, no una prueba: se sabe que ha dejado la ventana, pero no qué ha abierto, y una notificación de Windows también cuenta. El
          alumno ve que la vigilancia está activa. Se guardan hasta {TOPE_SALIDAS} salidas por alumno y día, durante {DIAS_GUARDADAS} días.
        </p>
      </section>

      <section className="profesor__seccion" aria-labelledby="t-fuera">
        <h2 id="t-fuera">Fuera ahora</h2>
        {fuera.length === 0 ? (
          <p>Nadie.</p>
        ) : (
          <ul className="vigilancia__fuera">
            {fuera.map((s) => (
              <li key={s.uid}>
                {nombreDe(personas.get(s.uid)!)}
                <strong>{tiempoFuera(duracionDe(s, ahora) ?? 0)}</strong>
                <small>
                  {s.detalle}, desde las {HORA.format(s.ini)}
                </small>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="profesor__seccion vigilancia__lista" aria-labelledby="t-salidas">
        <div className="profesor__fila vigilancia__filtros">
          <h2 id="t-salidas">Salidas</h2>
          <select className="campo" aria-label="Periodo" value={vigilancia.dias} onChange={(e) => vigilancia.verDias(Number(e.target.value))}>
            <option value={1}>Hoy</option>
            <option value={7}>Últimos 7 días</option>
          </select>
          <select className="campo" aria-label="Dónde" value={zona} onChange={(e) => setZona(e.target.value as Zona | '')}>
            <option value="">Todo el juego</option>
            {ZONAS.map((z) => (
              <option key={z} value={z}>
                {NOMBRE_ZONA[z]}
              </option>
            ))}
          </select>
          <label>
            <input type="checkbox" checked={vigilancia.verTesters} onChange={(e) => vigilancia.setVerTesters(e.target.checked)} /> Mostrar testers
          </label>
        </div>
        {resumen.length === 0 ? (
          <p>{vigilancia.salidas || vigilancia.error ? 'Sin salidas.' : 'Cargando…'}</p>
        ) : (
          <div className="profesor__scroll">
            <table className="profesor__tabla">
              <thead>
                <tr>
                  <th>Nombre</th>
                  <th className="num">Veces</th>
                  <th className="num">Tiempo fuera</th>
                  <th className="num">La más larga</th>
                  <th className="num">Última</th>
                </tr>
              </thead>
              <tbody>
                {resumen.map((p) => {
                  const u = personas.get(p.uid)!;
                  const ver = abierta === p.uid;
                  return (
                    <Fragment key={p.uid}>
                      <tr>
                        <td>
                          <button type="button" className="profesor__enlace" aria-expanded={ver} onClick={() => setAbierta(ver ? null : p.uid)}>
                            {ver ? '▾' : '▸'} {nombreDe(u)}
                          </button>
                          {u.rol === 'tester' && <span className="profesor__etiqueta"> tester</span>}
                        </td>
                        <td className="num">{p.veces}</td>
                        <td className="num">{tiempoFuera(p.total)}</td>
                        <td className="num">{tiempoFuera(p.larga)}</td>
                        <td className="num">{hora(p.salidas[0].ini)}</td>
                      </tr>
                      {ver && (
                        <tr className="profesor__detalle">
                          <td colSpan={5}>
                            <table className="profesor__tabla profesor__tabla--detalle">
                              <thead>
                                <tr>
                                  <th>Hora</th>
                                  <th>Dónde</th>
                                  <th className="num">Tiempo</th>
                                  <th>Qué pasó</th>
                                </tr>
                              </thead>
                              <tbody>
                                {p.salidas.map((s) => {
                                  const ms = duracionDe(s, ahora);
                                  return (
                                    <tr key={s.id}>
                                      <td>{hora(s.ini)}</td>
                                      <td>{s.detalle}</td>
                                      <td className="num">{ms === null ? 'No consta la vuelta' : tiempoFuera(ms)}</td>
                                      <td>
                                        {s.tipo === 'oculta' ? 'Dejó de ver el juego' : 'Usó otra ventana'}
                                        {s.fuera && <span className="profesor__etiqueta"> fuera ahora</span>}
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

const DURACION_AVISO = 6000;
/** Lo que llega con más retraso (sin red, o al cambiar de periodo) ya no es noticia. */
const RECIENTE_MS = 60_000;

/** Avisos emergentes, en cualquier pestaña del panel. */
export function AvisosSalida({ datos, vigilancia }: { datos: DatosPanel; vigilancia: EstadoSalidas }) {
  const { personas, visibles } = usePersonas(datos, vigilancia);
  const [avisos, setAvisos] = useState<Salida[]>([]);
  const conocidas = useRef<Set<string> | null>(null);
  const cargadas = vigilancia.salidas !== null;
  const { desfase } = vigilancia;

  useEffect(() => {
    if (!cargadas) return;
    const antes = conocidas.current;
    conocidas.current = new Set([...(antes ?? []), ...visibles.map((s) => s.id)]);
    if (!antes) return;
    const nuevas = visibles.filter((s) => !antes.has(s.id) && Date.now() + desfase - s.ini < RECIENTE_MS);
    if (!nuevas.length) return;
    setAvisos((a) => [...a, ...nuevas].slice(-4));
    // Sin cancelar al llegar otra: cada aviso se va a su hora.
    setTimeout(() => setAvisos((a) => a.filter((s) => !nuevas.includes(s))), DURACION_AVISO);
  }, [cargadas, visibles, desfase]);

  return (
    <div className="vigilancia__avisos" role="status" aria-live="polite">
      {avisos.map((s) => {
        const u = personas.get(s.uid);
        return (
          u && (
            <div key={s.id} className="vigilancia__aviso">
              <strong>{nombreDe(u)} ha salido</strong>
              {s.detalle}, a las {HORA.format(s.ini)}
            </div>
          )
        );
      })}
    </div>
  );
}
