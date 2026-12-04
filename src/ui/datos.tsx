// Datos del alumno para toda la interfaz: sesión, progreso y misión desbloqueada.
// Con Firebase configurado (F5) vienen de Firestore; sin configurar, del navegador (modo local).

import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { CONFIG_FIREBASE } from '../firebase/config';
import type { ConfigGlobal } from '../firebase/modelo';
import { ServicioFirebase, esPermisoDenegado } from '../firebase/servicio';
import { Contexto, type Datos, type EstadoSesion } from './contexto';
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

function ProveedorLocal({ children }: { children: ReactNode }) {
  const [progreso, setProgreso] = useState<Progreso>(cargarProgreso);
  const actualizarMision = useCallback((id: string, cambio: (p: ProgresoMision) => ProgresoMision) => {
    setProgreso((anterior) => {
      const nuevo: Progreso = { ...anterior, misiones: { ...anterior.misiones, [id]: cambio(progresoDe(anterior, id)) } };
      guardarProgreso(nuevo);
      return nuevo;
    });
  }, []);
  const valor = useMemo<Datos>(
    () => ({
      sesion: { t: 'local' },
      progreso,
      config: null,
      actualizarMision,
      borrarProgresoLocal: () => {
        const vacio = progresoVacio();
        guardarProgreso(vacio);
        setProgreso(vacio);
      },
      servicio: null,
      recargar: () => {},
    }),
    [progreso, actualizarMision],
  );
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

function ProveedorFirebase({ srv, children }: { srv: ServicioFirebase; children: ReactNode }) {
  const [sesion, setSesion] = useState<EstadoSesion>({ t: 'cargando' });
  const [progreso, setProgreso] = useState<Progreso>(progresoVacio);
  const [config, setConfig] = useState<ConfigGlobal | null>(null);
  const [vuelta, setVuelta] = useState(0);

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
        if (r.t === 'ok') setSesion({ t: 'dentro', uid: u.uid, usuario: r.usuario });
        else if (r.t === 'sinArranque') setSesion({ t: 'arranque', uid: u.uid });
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
  useEffect(() => {
    if (!uid) return;
    const a = srv.escucharConfig(setConfig, alErrorPropio);
    const b = srv.escucharProgreso(uid, setProgreso, alErrorPropio);
    const c = srv.escucharUsuario(
      uid,
      (u) => {
        if (u?.activo) return;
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
  }, [srv, uid, alErrorPropio]);

  const actualizarMision = useCallback(
    (id: string, cambio: (p: ProgresoMision) => ProgresoMision) => {
      if (!uid) return;
      // Se ve al momento; Firestore confirma después con su copia.
      setProgreso((p) => ({ ...p, misiones: { ...p.misiones, [id]: cambio(progresoDe(p, id)) } }));
      srv.actualizarMision(uid, id, cambio).catch(alErrorPropio);
    },
    [srv, uid, alErrorPropio],
  );

  const valor = useMemo<Datos>(
    () => ({
      sesion,
      progreso,
      config: config ?? { desbloqueadoHasta: 0, rankingActivo: false },
      actualizarMision,
      borrarProgresoLocal: () => {},
      servicio: srv,
      recargar: () => setVuelta((v) => v + 1),
    }),
    [sesion, progreso, config, actualizarMision, srv],
  );
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}
