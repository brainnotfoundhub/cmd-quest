// Vigilancia en la pantalla del alumno: detecta cuándo deja la ventana del juego, lo apunta para el
// profesor y se lo dice al volver. Reglas en `src/game/vigilancia.ts`.

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { RefSalida } from '../firebase/salidas';
import { DetectorSalidas, type Lugar, type Zona, tiempoFuera, vigila } from '../game/vigilancia';
import { contenidoTapado } from './alerta/comun';
import { useDatos } from './contexto';
import './Vigilancia.css';

/** Dónde se está jugando: manda la última pantalla abierta (la alerta roja se abre encima de la misión). */
const lugares: Lugar[] = [];

const DURACION_AVISO = 7000;
const claveAbierta = (uid: string) => `cmdq:${uid}:salida`;

function guardarAbierta(uid: string, abierta: { ref: RefSalida; desde: number } | null): void {
  try {
    if (abierta) localStorage.setItem(claveAbierta(uid), JSON.stringify(abierta));
    else localStorage.removeItem(claveAbierta(uid));
  } catch {
    // Sin almacenamiento: si se recarga la página fuera, no constará la vuelta.
  }
}
function leerAbierta(uid: string): { ref: RefSalida; desde: number } | null {
  try {
    return JSON.parse(localStorage.getItem(claveAbierta(uid)) ?? 'null') as { ref: RefSalida; desde: number } | null;
  } catch {
    return null;
  }
}

function useVigilada(zona: Zona): boolean {
  const { sesion, config } = useDatos();
  return sesion.t === 'dentro' && sesion.usuario.rol !== 'profesor' && vigila(config?.vigilancia, zona);
}

/** En la barra de cada pantalla vigilada: el alumno siempre sabe que lo está. */
export function ChipVigilancia({ zona, detalle }: Lugar) {
  useEffect(() => {
    const lugar = { zona, detalle };
    lugares.push(lugar);
    return () => {
      lugares.splice(lugares.indexOf(lugar), 1);
    };
  }, [zona, detalle]);
  return useVigilada(zona) ? <span className="vigilancia__chip">Vigilancia activa</span> : null;
}

export function NotaVigilancia({ zona }: { zona: Zona }) {
  return useVigilada(zona) ? <p className="tutor__nota vigilancia__nota">Quédate en esta ventana: si sales, el profesor lo verá.</p> : null;
}

export function Vigilancia() {
  const { sesion, config, servicio } = useDatos();
  const uid = sesion.t === 'dentro' && sesion.usuario.rol !== 'profesor' ? sesion.uid : null;
  const ajustes = useRef(config?.vigilancia);
  useLayoutEffect(() => {
    ajustes.current = config?.vigilancia;
  });
  const [aviso, setAviso] = useState<{ ms: number } | null>(null);

  useEffect(() => {
    if (!uid || !servicio) return;
    // Un fallo aquí (reglas sin publicar, tope del día) nunca molesta al alumno.
    const fallo = (e: unknown) => console.warn('Vigilancia: salida sin apuntar', e);
    const cerrar = (ref: RefSalida, ms: number) => {
      guardarAbierta(uid, null);
      servicio.salidas.cerrar(ref, ms).catch(fallo);
    };

    // Se recargó la página o se cerró la pestaña estando fuera: ha vuelto ahora.
    const anterior = leerAbierta(uid);
    if (anterior) {
      const ms = Math.round(Date.now() - anterior.desde);
      if (ms >= 0 && ms < 86_400_000) cerrar(anterior.ref, ms);
      else guardarAbierta(uid, null);
    }

    const detector = new DetectorSalidas({
      ahora: () => Date.now(),
      programar: (fn, ms) => {
        const t = setTimeout(fn, ms);
        return () => clearTimeout(t);
      },
      apuntar: (s) => {
        const { ref, hecho } = servicio.salidas.apuntar(uid, s);
        hecho.catch(fallo);
        if (s.ms === null) guardarAbierta(uid, { ref, desde: Date.now() - s.antes });
        return (ms) => cerrar(ref, ms);
      },
      alVolver: (ms) => setAviso({ ms }),
    });
    const mirar = () => {
      if (!document.hidden && document.hasFocus()) return detector.dentro();
      // Con la alerta roja encima, la misión de debajo está parada: ahí no se cuenta.
      const lugar = lugares.findLast((l) => l.zona === 'alerta' || !contenidoTapado());
      const c = ajustes.current;
      detector.fuera(document.hidden ? 'oculta' : 'foco', lugar && vigila(c, lugar.zona) ? lugar : null, c?.segundos ?? 0);
    };
    // Al cambiar de ventana el foco tarda un instante en quedar en su sitio.
    const mirarLuego = () => setTimeout(mirar, 0);
    document.addEventListener('visibilitychange', mirar);
    window.addEventListener('blur', mirarLuego);
    window.addEventListener('focus', mirar);
    return () => {
      document.removeEventListener('visibilitychange', mirar);
      window.removeEventListener('blur', mirarLuego);
      window.removeEventListener('focus', mirar);
      detector.parar();
    };
  }, [uid, servicio]);

  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), DURACION_AVISO);
    return () => clearTimeout(t);
  }, [aviso]);

  return (
    <div className="vigilancia__vuelta" role="status">
      {aviso && (
        <div>
          <strong>Has estado {tiempoFuera(aviso.ms)} fuera del juego</strong>
          <span>El profesor lo ve en su panel.</span>
        </div>
      )}
    </div>
  );
}
