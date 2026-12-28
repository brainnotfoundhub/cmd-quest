// Pantalla para el proyector: cuenta atrás y cómo va la clase. Se abre desde el panel en otra pestaña y
// se queda puesta: pasa sola de la espera a la alerta y al resultado. Nunca dice quién falta.

import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import { Link } from 'react-router';
import { ALERTAS } from '../../content/alertas';
import type { ServicioFirebase } from '../../firebase/servicio';
import { type Alerta, XP_NAVE, XP_ORDEN, enMarcha, estadoClase, finDe, guionDe, quedan, reloj } from '../../game/alerta';
import { useDatos } from '../contexto';
import { Texto } from '../Texto';
import { useTitulo } from '../titulo';
import { useAhora, useParticipantes } from './comun';
import { BotonSonido } from './BotonSonido';
import { Contador } from './Contador';
import { Cuadros } from './Cuadros';
import { FondoSala } from './FondoSala';
import { useRelojProfesor } from './relojProfesor';
import { cargaSala } from './sala/carga';
import { type Sonido, useSonido } from './useSonido';
import './Alerta.css';

/** El resultado se queda en pantalla este tiempo; después vuelve la espera. */
const RESULTADO_MS = 30 * 60_000;
/** Al acabar, primero se ve la escena entera; los textos vuelven después. */
const ESCENA_FINAL_S = 6.5;

export function Proyector() {
  const { sesion, servicio, alerta } = useDatos();
  const sonido = useSonido();
  useTitulo('Proyector');
  if (sesion.t !== 'dentro' || sesion.usuario.rol !== 'profesor' || !servicio) {
    return (
      <main className="pagina">
        <p>Esta página es solo para el profesor.</p>
        <Link to="/">Volver al mapa</Link>
      </main>
    );
  }
  return alerta ? <EnPantalla key={alerta.id} alerta={alerta} servicio={servicio} sonido={sonido} /> : <Espera sonido={sonido} />;
}

function Espera({ sonido }: { sonido: Sonido | null }) {
  // El 3D se va bajando ya, para que la alerta empiece con la sala puesta.
  useEffect(() => void cargaSala().catch(() => {}), []);
  return (
    <main className="proyector proyector--espera">
      <h1>Zion en calma</h1>
      <p className="proyector__sub">No hay ninguna alerta en marcha. Cuando el profesor lance una, aparecerá aquí.</p>
      <BotonSonido sonido={sonido} />
    </main>
  );
}

function EnPantalla({ alerta, servicio, sonido }: { alerta: Alerta; servicio: ServicioFirebase; sonido: Sonido | null }) {
  const desfase = useRelojProfesor(servicio, alerta);
  const ahora = useAhora(desfase, true);
  const participantes = useParticipantes(servicio, alerta.id);
  // Nada de apagar la pantalla a mitad de la cuenta atrás.
  const activa = enMarcha(alerta, ahora);
  useEffect(() => {
    if (!activa) return;
    let vivo = true;
    let cierre: { release(): Promise<void> } | null = null;
    navigator.wakeLock
      ?.request('screen')
      .then((b) => {
        if (vivo) cierre = b;
        else void b.release();
      })
      .catch(() => {});
    return () => {
      vivo = false;
      void cierre?.release().catch(() => {});
    };
  }, [activa]);

  const c = estadoClase(alerta, participantes ?? [], ahora);
  const g = guionDe(alerta, c.salvadaEn, ahora);
  // La sala, el contador y la música van a su ritmo: leen la hora en cada fotograma.
  const ultimo = useRef({ alerta, desfase, salvadaEn: c.salvadaEn });
  useLayoutEffect(() => {
    ultimo.current = { alerta, desfase, salvadaEn: c.salvadaEn };
  });
  const leer = useCallback(() => {
    const u = ultimo.current;
    const hora = Date.now() + u.desfase;
    return { ...guionDe(u.alerta, u.salvadaEn, hora), ahora: hora };
  }, []);
  const leerMs = useCallback(() => leer().quedaMs, [leer]);

  const def = ALERTAS.find((a) => a.id === alerta.reto);
  // Al abrir la página con la alerta ya acabada, hasta leer a los participantes no se sabe cómo acabó.
  const enEspera = !def || ahora - finDe(alerta) > RESULTADO_MS || (!activa && participantes === null);
  const sigue = sonido?.sigue;
  const para = sonido?.para;
  useEffect(() => {
    if (enEspera || !sigue) return;
    const t = setInterval(() => sigue(leer()), 60);
    return () => {
      clearInterval(t);
      para?.();
    };
  }, [enEspera, sigue, para, leer]);

  if (enEspera) return <Espera sonido={sonido} />;
  const estado = g.fin === 'gana' ? 'salvada' : g.fin === 'pierde' ? 'perdida' : 'marcha';
  const escena = g.fin !== null && g.f < ESCENA_FINAL_S;
  return (
    <main className={`proyector proyector--${estado}`}>
      <FondoSala leer={leer} inicio={alerta.inicio} duracion={alerta.duracion} />
      <header>
        <div>
          <h1>{{ salvada: 'Zion resiste', marcha: 'Alerta roja', perdida: 'Han entrado en Zion' }[estado]}</h1>
          <p className="proyector__sub">
            {
              {
                salvada: 'Las máquinas se retiran. Lo habéis conseguido entre todos.',
                marcha: def.aviso,
                perdida: 'Las máquinas han sido más rápidas. Nadie pierde nada y se puede volver a intentar.',
              }[estado]
            }
          </p>
        </div>
        <Contador ms={g.quedaMs} leer={leerMs} fin={g.fin} />
      </header>
      <BotonSonido sonido={sonido} />
      <div className={escena ? 'proyector__cuerpo proyector__cuerpo--oculto' : 'proyector__cuerpo'}>
        <section className="proyector__orden">
          {estado === 'marcha' ? (
            <>
              <h2>Orden para toda la clase</h2>
              <Texto md={def.enunciado} />
            </>
          ) : estado === 'salvada' ? (
            <>
              <h2>Premio para la clase</h2>
              <p>
                <strong>+{XP_NAVE} XP de retos</strong> para quienes habéis cumplido la orden. Logro para todos: <strong>Defensa de Zion</strong>.
              </p>
              {activa && c.superados < c.conectados && <p>Quien falte aún puede terminar: quedan {reloj(quedan(alerta, ahora))}.</p>}
            </>
          ) : (
            <>
              <h2>Nadie pierde nada</h2>
              <p>
                Quien cumplió la orden se queda sus <strong>{XP_ORDEN} XP</strong>. El profesor puede lanzarla otra vez.
              </p>
            </>
          )}
        </section>
        <section className="proyector__clase">
          <Cuadros hechos={c.superados} total={c.conectados} />
          <p>
            <strong>
              {c.superados} de {c.conectados} lo {c.superados === 1 ? 'ha' : 'han'} conseguido.
            </strong>{' '}
            {estado === 'marcha' ? 'Hacen falta' : 'Hacían falta'} {c.objetivo}.
          </p>
        </section>
      </div>
    </main>
  );
}
