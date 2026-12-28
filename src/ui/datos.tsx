// Datos del alumno para toda la interfaz: sesión, progreso y misión desbloqueada.
// Con Firebase configurado (F5) vienen de Firestore; sin configurar, del navegador (modo local).

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { CONFIG_FIREBASE } from '../firebase/config';
import { CONFIG_INICIAL, type ConfigGlobal, creacionDe } from '../firebase/modelo';
import { ServicioFirebase, esPermisoDenegado } from '../firebase/servicio';
import type { Alerta, RetosClase } from '../game/alerta';
import { ponerAlDia } from '../game/cuentaNueva';
import { logro } from '../game/logros';
import type { EntradaHistorial, IntentoPrueba } from '../game/prueba';
import { type AvisoLogro, Contexto, type Datos, type EstadoSesion } from './contexto';
import { type Progreso, type ProgresoMision, cargarProgreso, guardarProgreso, progresoDe, progresoVacio } from '../game/progreso';

let servicioUnico: ServicioFirebase | null = null;
function servicio(): ServicioFirebase | null {
  if (!CONFIG_FIREBASE) return null;
  servicioUnico ??= new ServicioFirebase(CONFIG_FIREBASE);
  return servicioUnico;
}

export function ProveedorDatos({ children }: { children: ReactNode }) {
  const srv = servicio();
  return srv ? <ProveedorFirebase srv={srv}>{children}</ProveedorFirebase> : <ProveedorLocal>{children}</ProveedorLocal>;
}

/** Cambia una misión dentro del progreso. */
function conMision(id: string, cambio: (p: ProgresoMision) => ProgresoMision) {
  return (p: Progreso): Progreso => ({ ...p, misiones: { ...p.misiones, [id]: cambio(progresoDe(p, id)) } });
}

/** Logros: se apuntan en el progreso y se anuncian con un aviso (GDD 5.4). */
function useLogros(progreso: Progreso, actualizarProgreso: (cambio: (p: Progreso) => Progreso) => void) {
  const actual = useRef(progreso);
  useLayoutEffect(() => {
    actual.current = progreso;
  });
  const [avisos, setAvisos] = useState<AvisoLogro[]>([]);
  const siguiente = useRef(1);
  const ganarLogros = useCallback(
    (ids: readonly string[]) => {
      const nuevos = [...new Set(ids)].filter((id) => !actual.current.logros?.[id] && logro(id));
      if (!nuevos.length) return [];
      const ahora = Date.now();
      // Se marca ya para no anunciarlo dos veces antes de que llegue el progreso nuevo.
      actual.current = { ...actual.current, logros: { ...actual.current.logros, ...Object.fromEntries(nuevos.map((id) => [id, ahora])) } };
      actualizarProgreso((p) => {
        const logros = { ...p.logros };
        for (const id of nuevos) logros[id] ??= ahora;
        return { ...p, logros };
      });
      setAvisos((a) => [...a, ...nuevos.map((id) => ({ clave: siguiente.current++, logro: logro(id)! }))]);
      return nuevos;
    },
    [actualizarProgreso],
  );
  const quitarAviso = useCallback((clave: number) => setAvisos((a) => a.filter((x) => x.clave !== clave)), []);
  return { ganarLogros, avisos, quitarAviso };
}

/** Intentos de la Prueba en modo local (sin cuentas no hay nota oficial). */
const CLAVE_INTENTOS = 'cmdq:local:intentos';
function guardarIntentoLocal(i: IntentoPrueba, nuevas: EntradaHistorial[]): Promise<void> {
  try {
    const todos = JSON.parse(localStorage.getItem(CLAVE_INTENTOS) ?? '{}') as Record<string, IntentoPrueba>;
    const previo = todos[i.id]?.historial ?? [];
    todos[i.id] = { ...i, historial: [...previo, ...nuevas].slice(0, 500) };
    localStorage.setItem(CLAVE_INTENTOS, JSON.stringify(todos));
  } catch {
    // Sin almacenamiento: el intento solo vive en esta pestaña.
  }
  return Promise.resolve();
}

function ProveedorLocal({ children }: { children: ReactNode }) {
  const [progreso, setProgreso] = useState<Progreso>(cargarProgreso);
  const actualizarProgreso = useCallback((cambio: (p: Progreso) => Progreso) => {
    setProgreso((anterior) => {
      const nuevo = cambio(anterior);
      guardarProgreso(nuevo);
      return nuevo;
    });
  }, []);
  const actualizarMision = useCallback(
    (id: string, cambio: (p: ProgresoMision) => ProgresoMision) => actualizarProgreso(conMision(id, cambio)),
    [actualizarProgreso],
  );
  const { ganarLogros, avisos, quitarAviso } = useLogros(progreso, actualizarProgreso);
  const valor = useMemo<Datos>(
    () => ({
      sesion: { t: 'local' },
      progreso,
      config: null,
      actualizarMision,
      actualizarProgreso,
      ganarLogros,
      avisos,
      quitarAviso,
      crearIntento: (i) => guardarIntentoLocal(i, []),
      guardarIntento: guardarIntentoLocal,
      claveLocal: 'local',
      borrarProgresoLocal: () => {
        const vacio = progresoVacio();
        guardarProgreso(vacio);
        setProgreso(vacio);
      },
      servicio: null,
      alerta: null,
      retosClase: null,
      recargar: () => {},
    }),
    [progreso, actualizarMision, actualizarProgreso, ganarLogros, avisos, quitarAviso],
  );
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

function ProveedorFirebase({ srv, children }: { srv: ServicioFirebase; children: ReactNode }) {
  const [sesion, setSesion] = useState<EstadoSesion>({ t: 'cargando' });
  const [progreso, setProgreso] = useState<Progreso>(progresoVacio);
  const [config, setConfig] = useState<ConfigGlobal | null>(null);
  const [vuelta, setVuelta] = useState(0);
  const [alerta, setAlerta] = useState<Alerta | null>(null);
  const [retosClase, setRetosClase] = useState<RetosClase | null>(null);

  /** Un permission-denied en algo propio = cuenta desactivada (GDD 15.4): fuera y aviso. */
  const alErrorPropio = useCallback(
    (e: unknown) => {
      if (esPermisoDenegado(e)) {
        setSesion({ t: 'inactivo' });
        void srv.salir();
      } else {
        console.error(e);
      }
    },
    [srv],
  );

  useEffect(() => {
    let cancelado = false;
    const quitar = srv.alCambiarSesion(async (u) => {
      if (!u) {
        // Tras desactivar la cuenta se cierra la sesión, pero se sigue mostrando el aviso.
        setSesion((s) => (s.t === 'inactivo' ? s : { t: 'fuera' }));
        return;
      }
      setSesion({ t: 'cargando' });
      try {
        const r = await srv.leerUsuario(u.uid);
        if (cancelado) return;
        if (r.t === 'ok') {
          await ponerAlDia(u.uid, creacionDe(r.usuario), () => srv.tieneProgreso(u.uid));
          if (!cancelado) setSesion({ t: 'dentro', uid: u.uid, usuario: r.usuario });
        } else if (r.t === 'sinArranque') setSesion({ t: 'arranque', uid: u.uid });
        else {
          setSesion({ t: 'inactivo' });
          await srv.salir();
        }
      } catch (e) {
        console.error(e);
        if (!cancelado) setSesion({ t: 'error', mensaje: 'No se puede conectar con el servidor. Comprueba la conexión y recarga la página.' });
      }
    });
    return () => {
      cancelado = true;
      quitar();
    };
  }, [srv, vuelta]);

  // Listeners solo con la sesión dentro (GDD 16.4).
  const uid = sesion.t === 'dentro' ? sesion.uid : null;
  const creacion = sesion.t === 'dentro' ? creacionDe(sesion.usuario) : 0;
  // Solo los alumnos tienen fila en el ranking.
  const aliasRanking = sesion.t === 'dentro' && sesion.usuario.rol === 'alumno' ? sesion.usuario.alias : null;
  useEffect(() => {
    if (!uid) return;
    const a = srv.escucharConfig(setConfig, alErrorPropio);
    const b = srv.escucharProgreso(uid, setProgreso, alErrorPropio);
    const c = srv.escucharUsuario(
      uid,
      (u) => {
        if (u?.activo) {
          // 0: escritura propia a la que el servidor aún no ha puesto la hora.
          const ahora = creacionDe(u);
          if (ahora === 0 || ahora === creacion) return;
          // Han reseteado la cuenta: se recarga para no seguir con nada de lo que hubiera en pantalla.
          void ponerAlDia(uid, ahora, () => Promise.resolve(false)).then(() => window.location.reload());
          return;
        }
        setSesion({ t: 'inactivo' });
        void srv.salir();
      },
      alErrorPropio,
    );
    return () => {
      a();
      b();
      c();
      setProgreso(progresoVacio());
      setConfig(null);
    };
  }, [srv, uid, creacion, alErrorPropio]);

  // Alerta roja. Un error aquí nunca cierra la sesión: si las reglas nuevas aún no están publicadas,
  // el juego sigue igual pero sin alertas.
  useEffect(() => {
    if (!uid) return;
    const sinAlertas = (e: unknown) => console.warn('Alerta roja no disponible', e);
    const a = srv.alertas.escuchar(1, (l) => setAlerta(l[0] ?? null), sinAlertas);
    const b = srv.alertas.escucharRetos(uid, setRetosClase, sinAlertas);
    return () => {
      a();
      b();
      setAlerta(null);
      setRetosClase(null);
    };
  }, [srv, uid]);

  // Cambios que no llegaron a Firestore (sin conexión): se reintentan al volver la red. Una
  // transacción no funciona sin conexión, así que la cola es nuestra.
  const pendientes = useRef<((p: Progreso) => Progreso)[]>([]);
  const enviar = useCallback(
    (cambio: (p: Progreso) => Progreso) => {
      if (!uid) return;
      srv.actualizarProgreso(uid, creacion, cambio, aliasRanking ? { alias: aliasRanking } : undefined).catch((e: unknown) => {
        if (esPermisoDenegado(e)) return alErrorPropio(e);
        console.warn('Progreso pendiente de guardar', e);
        pendientes.current.push(cambio);
      });
    },
    [srv, uid, creacion, aliasRanking, alErrorPropio],
  );
  useEffect(() => {
    const reintentar = () => {
      if (!navigator.onLine || !pendientes.current.length) return;
      for (const c of pendientes.current.splice(0)) enviar(c);
    };
    window.addEventListener('online', reintentar);
    const t = setInterval(reintentar, 30_000);
    return () => {
      window.removeEventListener('online', reintentar);
      clearInterval(t);
    };
  }, [enviar]);

  const actualizarProgreso = useCallback(
    (cambio: (p: Progreso) => Progreso) => {
      if (!uid) return;
      // Se ve al momento; Firestore confirma después con su copia.
      setProgreso(cambio);
      enviar(cambio);
    },
    [uid, enviar],
  );
  const actualizarMision = useCallback(
    (id: string, cambio: (p: ProgresoMision) => ProgresoMision) => actualizarProgreso(conMision(id, cambio)),
    [actualizarProgreso],
  );
  const { ganarLogros, avisos, quitarAviso } = useLogros(progreso, actualizarProgreso);

  const valor = useMemo<Datos>(
    () => ({
      sesion,
      progreso,
      config: config ?? { ...CONFIG_INICIAL, desbloqueadoHasta: 0 },
      actualizarMision,
      actualizarProgreso,
      ganarLogros,
      avisos,
      quitarAviso,
      crearIntento: (i) => (uid ? srv.crearIntento(uid, i) : Promise.reject(new Error('sin sesión'))),
      guardarIntento: (i, nuevas) => (uid ? srv.guardarIntento(uid, i, nuevas) : Promise.reject(new Error('sin sesión'))),
      claveLocal: uid ?? 'fuera',
      borrarProgresoLocal: () => {},
      servicio: srv,
      alerta,
      retosClase,
      recargar: () => setVuelta((v) => v + 1),
    }),
    [sesion, progreso, config, actualizarMision, actualizarProgreso, ganarLogros, avisos, quitarAviso, uid, srv, alerta, retosClase],
  );
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}
