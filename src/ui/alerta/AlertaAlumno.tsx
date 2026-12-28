// Alerta roja en la pantalla del alumno: el aviso y la consola aparte se abren encima de lo que
// estuviera haciendo, que sigue montado debajo tal como estaba.

import { Suspense, lazy, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router';
import { ALERTAS, type AlertaDef } from '../../content/alertas';
import type { ServicioFirebase } from '../../firebase/servicio';
import { esPermisoDenegado } from '../../firebase/servicio';
import { type Alerta, XP_NAVE, XP_ORDEN, enMarcha, estadoClase, logrosDeAlerta, quedan, reloj } from '../../game/alerta';
import { Avatar } from '../avatar/Avatar';
import { useDatos } from '../contexto';
import { PERSONAJES } from '../nave/historia';
import { ID_CONTENIDO, useAhora, useParticipantes } from './comun';
import './Alerta.css';

const ConsolaAlerta = lazy(() => import('./ConsolaAlerta').then((m) => ({ default: m.ConsolaAlerta })));

/** Pasado este tiempo, una alerta vieja ni se mira (ni para dar un premio pendiente). */
const CADUCA_MS = 12 * 3600_000;
const claveVista = (uid: string) => `cmdq:${uid}:alerta`;

function yaVista(uid: string, id: string): boolean {
  try {
    return localStorage.getItem(claveVista(uid)) === id;
  } catch {
    return false;
  }
}

export function AlertaAlumno() {
  const { sesion, servicio, alerta } = useDatos();
  const { pathname } = useLocation();
  const [ahora] = useState(() => Date.now());
  if (sesion.t !== 'dentro' || sesion.usuario.rol === 'profesor' || !servicio || !alerta) return null;
  // La Prueba no se interrumpe nunca.
  if (pathname.startsWith('/prueba')) return null;
  const def = ALERTAS.find((a) => a.id === alerta.reto);
  if (!def || ahora - alerta.inicio > CADUCA_MS || yaVista(sesion.uid, alerta.id)) return null;
  return (
    <Partida
      key={alerta.id}
      alerta={alerta}
      def={def}
      servicio={servicio}
      uid={sesion.uid}
      alias={sesion.usuario.alias}
      tester={sesion.usuario.rol !== 'alumno'}
      enMision={/^\/(mision|extra)\//.test(pathname)}
    />
  );
}

type Vista = 'aviso' | 'dentro' | 'fuera';

function Partida({
  alerta,
  def,
  servicio,
  uid,
  alias,
  tester,
  enMision,
}: {
  alerta: Alerta;
  def: AlertaDef;
  servicio: ServicioFirebase;
  uid: string;
  alias: string;
  tester: boolean;
  enMision: boolean;
}) {
  const { retosClase, ganarLogros } = useDatos();
  /** Desfase del reloj; `null` hasta que el servidor confirma que este alumno participa. */
  const [desfase, setDesfase] = useState<number | null>(null);
  const [vista, setVista] = useState<Vista>('aviso');
  const [abierta, setAbierta] = useState(false);
  const participantes = useParticipantes(servicio, desfase === null ? null : alerta.id);
  const ahora = useAhora(desfase ?? 0, desfase !== null);
  /** XP que ya tenía de este reto al empezar, para decirle lo que gana de verdad. */
  const [antes, setAntes] = useState<number | null>(null);
  if (antes === null && retosClase) setAntes(retosClase.superadas[alerta.reto] ?? 0);

  // Entrar cuenta a este alumno entre los conectados. Si la alerta ya ha terminado y no participó,
  // las reglas lo impiden y aquí no hay nada que enseñar.
  useEffect(() => {
    let vivo = true;
    let t: ReturnType<typeof setTimeout> | undefined;
    const entrar = () =>
      servicio.alertas
        .entrar(alerta.id, uid, !tester)
        .then((d) => {
          if (vivo) setDesfase(d);
        })
        .catch((e: unknown) => {
          if (esPermisoDenegado(e) || !vivo) return;
          console.warn('Alerta roja: sin conexión, se reintenta', e);
          t = setTimeout(() => void entrar(), 5000);
        });
    void entrar();
    return () => {
      vivo = false;
      clearTimeout(t);
    };
  }, [servicio, alerta.id, uid, tester]);

  const activa = desfase !== null && enMarcha(alerta, ahora);
  const yo = participantes?.find((p) => p.uid === uid);
  const hecho = yo !== undefined && yo.hechoEn !== null;
  const clase = estadoClase(alerta, participantes ?? [], ahora);

  // Premios. Salen de lo que hay en Firestore, así que también llegan si se cerró la pestaña a medias.
  const pedidos = useRef(new Set<string>());
  useEffect(() => {
    if (!yo || !retosClase) return;
    if (clase.salvada) ganarLogros(['defensa_zion']);
    const xp = XP_ORDEN + (clase.salvada ? XP_NAVE : 0);
    if (!hecho || pedidos.current.has(String(xp))) return;
    pedidos.current.add(String(xp));
    if ((retosClase.superadas[alerta.reto] ?? 0) >= xp) {
      // Ya puntuó otro día: solo faltan, si acaso, los logros.
      ganarLogros(logrosDeAlerta(retosClase, 1, ALERTAS.length));
      return;
    }
    servicio.alertas
      .superar(uid, { alias, oculto: tester }, alerta.reto, clase.salvada)
      .then((r) => ganarLogros(logrosDeAlerta(r, 1, ALERTAS.length)))
      .catch((e: unknown) => {
        console.warn('Alerta roja: premio pendiente', e);
        setTimeout(() => pedidos.current.delete(String(xp)), 5000);
      });
  }, [yo, hecho, clase.salvada, retosClase, alerta.reto, servicio, uid, alias, tester, ganarLogros]);

  // Lo de debajo se queda quieto mientras la alerta está encima.
  const avisando = vista === 'aviso' && activa && yo !== undefined && !hecho;
  const encima = avisando || (abierta && vista === 'dentro');
  useTapar(encima);

  const cerrar = () => {
    setVista('fuera');
    // Al acabar, este navegador ya no vuelve a mirarla.
    if (!activa) {
      setAbierta(false);
      try {
        localStorage.setItem(claveVista(uid), alerta.id);
      } catch {
        // Sin almacenamiento: como mucho se vuelve a comprobar.
      }
    }
  };
  const entrar = () => {
    setAbierta(true);
    setVista('dentro');
  };

  const tiempo = reloj(quedan(alerta, ahora));
  return (
    <>
      {avisando && (
        <div className="alerta__fondo">
          <Aviso def={def} tiempo={tiempo} objetivo={clase.objetivo} conectados={clase.conectados} enMision={enMision} alEntrar={entrar} />
        </div>
      )}
      {vista === 'fuera' && activa && !hecho && yo && (
        <button type="button" className="boton alerta__volver" onClick={entrar}>
          Alerta roja {tiempo} · Volver
        </button>
      )}
      {abierta && (
        <div className={vista === 'dentro' ? 'alerta__consola' : 'alerta__consola alerta__consola--oculta'}>
          <Suspense fallback={<p className="pagina">Cargando…</p>}>
            <ConsolaAlerta
              def={def}
              visible={vista === 'dentro'}
              tiempo={tiempo}
              activa={activa}
              hecho={hecho}
              clase={clase}
              antes={antes ?? 0}
              volver={enMision ? 'Volver a mi misión' : 'Volver'}
              alCumplir={() => servicio.alertas.cumplir(alerta.id, uid)}
              alSalir={cerrar}
            />
          </Suspense>
        </div>
      )}
    </>
  );
}

/** Bloquea lo que hay debajo y, al quitarse, devuelve el foco donde estaba. */
function useTapar(tapado: boolean) {
  useLayoutEffect(() => {
    if (!tapado) return;
    const contenido = document.getElementById(ID_CONTENIDO);
    if (!contenido) return;
    const foco = document.activeElement;
    contenido.inert = true;
    return () => {
      contenido.inert = false;
      if (foco instanceof HTMLElement && contenido.contains(foco)) foco.focus();
    };
  }, [tapado]);
}

function Aviso({
  def,
  tiempo,
  objetivo,
  conectados,
  enMision,
  alEntrar,
}: {
  def: AlertaDef;
  tiempo: string;
  objetivo: number;
  conectados: number;
  enMision: boolean;
  alEntrar: () => void;
}) {
  const caja = useRef<HTMLDivElement>(null);
  // El foco va a la caja y no al botón: quien esté escribiendo una orden no la cierra sin querer con Enter.
  useEffect(() => caja.current?.focus(), []);
  const quien = PERSONAJES[def.quien];
  return (
    <div className="alerta__aviso" role="dialog" aria-modal="true" aria-labelledby="t-alerta" tabIndex={-1} ref={caja}>
      <div className="alerta__titular">
        <h2 id="t-alerta">Alerta roja</h2>
        <span className="alerta__reloj" role="timer">
          {tiempo}
        </span>
      </div>
      <div className="alerta__mensaje">
        <Avatar variante={quien.avatar} hablando={false} ancho={112} />
        <div>
          <p className="alerta__quien">{quien.nombre}</p>
          <p className="alerta__texto">{def.aviso}</p>
          <p className="alerta__nota">
            Toda la clase tiene la misma orden: la nave se salva si lo {objetivo === 1 ? 'consigue' : 'consiguen'} {objetivo} de {conectados}.
            {enMision && ' Tu misión se queda como está y vuelves a ella al terminar.'}
          </p>
        </div>
      </div>
      <div className="alerta__pie">
        <button type="button" className="boton" onClick={alEntrar}>
          Entrar en la consola ▸
        </button>
      </div>
    </div>
  );
}
