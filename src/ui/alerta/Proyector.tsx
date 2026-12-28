// Pantalla para el proyector: cuenta atrás y cómo va la clase. Se abre desde el panel en otra pestaña y
// se queda puesta: pasa sola de la espera a la alerta y al resultado. Nunca dice quién falta.

import { useEffect } from 'react';
import { Link } from 'react-router';
import { ALERTAS } from '../../content/alertas';
import type { ServicioFirebase } from '../../firebase/servicio';
import { type Alerta, XP_NAVE, XP_ORDEN, enMarcha, estadoClase, finDe, quedan, reloj } from '../../game/alerta';
import { useDatos } from '../contexto';
import { Texto } from '../Texto';
import { useTitulo } from '../titulo';
import { useAhora, useParticipantes } from './comun';
import { Cuadros } from './Cuadros';
import { useRelojProfesor } from './relojProfesor';
import './Alerta.css';

/** El resultado se queda en pantalla este tiempo; después vuelve la espera. */
const RESULTADO_MS = 30 * 60_000;

export function Proyector() {
  const { sesion, servicio, alerta } = useDatos();
  useTitulo('Proyector');
  if (sesion.t !== 'dentro' || sesion.usuario.rol !== 'profesor' || !servicio) {
    return (
      <main className="pagina">
        <p>Esta página es solo para el profesor.</p>
        <Link to="/">Volver al mapa</Link>
      </main>
    );
  }
  return alerta ? <EnPantalla key={alerta.id} alerta={alerta} servicio={servicio} /> : <Espera />;
}

function Espera() {
  return (
    <main className="proyector proyector--espera">
      <h1>Zion en calma</h1>
      <p className="proyector__sub">No hay ninguna alerta en marcha. Cuando el profesor lance una, aparecerá aquí.</p>
    </main>
  );
}

function EnPantalla({ alerta, servicio }: { alerta: Alerta; servicio: ServicioFirebase }) {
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

  const def = ALERTAS.find((a) => a.id === alerta.reto);
  if (!def || ahora - finDe(alerta) > RESULTADO_MS) return <Espera />;
  const c = estadoClase(alerta, participantes ?? [], ahora);
  const s = quedan(alerta, ahora);
  const estado = c.salvada ? 'salvada' : activa ? 'marcha' : 'perdida';
  return (
    <main className={`proyector proyector--${estado}`}>
      <header>
        <div>
          <h1>{{ salvada: 'La nave se salva', marcha: 'Alerta roja', perdida: 'Se han acercado' }[estado]}</h1>
          <p className="proyector__sub">
            {
              {
                salvada: 'Lo habéis conseguido juntos.',
                marcha: def.aviso,
                perdida: 'Esta vez los agentes han llegado antes. La nave sigue entera y se puede volver a intentar.',
              }[estado]
            }
          </p>
        </div>
        <p className="proyector__reloj" role="timer">
          {reloj(s)}
        </p>
      </header>
      <div className="proyector__cuerpo">
        <section className="proyector__orden">
          {estado === 'marcha' ? (
            <>
              <h2>Orden para toda la clase</h2>
              <Texto md={def.enunciado} />
              <p className="proyector__nota">Se escribe en vuestra consola. Podéis ayudaros.</p>
            </>
          ) : estado === 'salvada' ? (
            <>
              <h2>Premio para la clase</h2>
              <p>
                <strong>+{XP_NAVE} XP de retos</strong> para quienes habéis cumplido la orden.
              </p>
              <p>
                Logro para todos: <strong>Defensa de Zion</strong>.
              </p>
              {activa && c.superados < c.conectados && <p>Quien falte aún puede terminar.</p>}
            </>
          ) : (
            <>
              <h2>Nadie pierde nada</h2>
              <p>
                Quien cumplió la orden se queda sus <strong>{XP_ORDEN} XP</strong>.
              </p>
              <p>El profesor puede lanzarla otra vez.</p>
            </>
          )}
        </section>
        <section className="proyector__clase">
          <Cuadros hechos={c.superados} total={c.conectados} />
          <p>
            <strong>
              {c.superados} de {c.conectados} lo {c.superados === 1 ? 'ha' : 'han'} conseguido.
            </strong>
            <br />
            {estado === 'marcha' ? 'Hacen falta' : 'Hacían falta'} {c.objetivo}.
          </p>
        </section>
      </div>
    </main>
  );
}
