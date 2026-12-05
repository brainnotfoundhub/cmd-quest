// Perfil del alumno (GDD 19.4): rango e insignias, logros, estadísticas, contraseña y preferencias.

import { type FormEvent, useState } from 'react';
import { Link } from 'react-router';
import { MISIONES } from '../content/missions';
import { LOGROS, leerContadores } from '../game/logros';
import { xpTotal } from '../game/progreso';
import { RANGOS, rangoDe, tieneRango } from '../game/rangos';
import { useDatos } from './contexto';
import { Insignia } from './Insignia';
import { guardarPreferencias, leerPreferencias } from './preferencias';
import './Perfil.css';
import { useTitulo } from './titulo';

const numeroDe = (id: string) => MISIONES.find((m) => m.id === id)?.numero ?? 0;
const FECHA = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });

export function Perfil() {
  const { sesion, progreso, claveLocal, servicio } = useDatos();
  useTitulo('Perfil');
  const usuario = sesion.t === 'dentro' ? sesion.usuario : null;
  const actual = rangoDe(progreso, numeroDe);
  const [prefs, setPrefs] = useState(() => leerPreferencias(claveLocal));
  const contadores = leerContadores(claveLocal);

  const retos = MISIONES.flatMap((m) => m.retos.map((r) => progreso.misiones[m.id]?.retos[r.id]));
  const hechos = retos.filter((r) => r !== undefined);
  const misiones = MISIONES.map((m) => progreso.misiones[m.id]);
  const estadisticas: [string, string | number][] = [
    ['XP', xpTotal(progreso)],
    ['Misiones completadas', `${misiones.filter((m) => m?.completada).length} de ${MISIONES.length}`],
    ['Estrellas', `${misiones.reduce((s, m) => s + (m?.estrellas ?? 0), 0)} de ${MISIONES.length * 3}`],
    ['Retos superados', `${hechos.length} de ${retos.length}`],
    ['Retos a la primera', hechos.filter((r) => r.fallos === 0 && r.pistas === 0).length],
    ['Fallos', hechos.reduce((s, r) => s + r.fallos, 0)],
    ['Pistas abiertas', hechos.reduce((s, r) => s + r.pistas, 0)],
    ['Racha actual a la primera', contadores.racha],
    ['Órdenes en el Laboratorio', contadores.laboratorio],
    ['La Prueba: mejor nivel', `${progreso.mejorNivelPrueba ?? 0} de 5`],
  ];

  return (
    <main className="pagina perfil">
      <p>
        <Link to="/">← Mapa</Link>
      </p>
      <header className="perfil__cabecera">
        <Insignia rango={actual} tamano={64} />
        <div>
          <h1>{usuario ? usuario.alias : 'Perfil'}</h1>
          <p className="perfil__rango">Rango: {actual.nombre}</p>
          {usuario && (
            <p className="perfil__suave">
              {usuario.nombre} {usuario.apellidos} · usuario <code>{usuario.usuario}</code>
            </p>
          )}
        </div>
      </header>

      <section aria-labelledby="t-rangos">
        <h2 id="t-rangos">Rangos</h2>
        <ul className="perfil__rangos">
          {RANGOS.map((r) => {
            const conseguido = tieneRango(actual, r);
            return (
              <li key={r.id} className={conseguido ? 'conseguido' : ''}>
                <Insignia rango={r} tamano={36} apagada={!conseguido} />
                <span className="perfil__nombre">{r.nombre}</span>
                <span className="perfil__suave">{conseguido ? 'Conseguido' : r.como}</span>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="t-logros">
        <h2 id="t-logros">
          Logros ({LOGROS.filter((l) => progreso.logros?.[l.id]).length} de {LOGROS.length})
        </h2>
        <ul className="perfil__logros">
          {LOGROS.map((l) => {
            const cuando = progreso.logros?.[l.id];
            return (
              <li key={l.id} className={cuando ? 'conseguido' : ''}>
                <span className="perfil__marca" aria-hidden="true">
                  {cuando ? '✓' : '·'}
                </span>
                <span className="perfil__nombre">{l.nombre}</span>
                <span className="perfil__suave">{l.descripcion}</span>
                <span className="perfil__suave">{cuando ? `Conseguido el ${FECHA.format(cuando)}` : 'Sin conseguir'}</span>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="t-estadisticas">
        <h2 id="t-estadisticas">Estadísticas</h2>
        <dl className="perfil__estadisticas">
          {estadisticas.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="t-preferencias">
        <h2 id="t-preferencias">Preferencias</h2>
        <label className="perfil__casilla">
          <input
            type="checkbox"
            checked={prefs.efectos}
            onChange={(e) => {
              const p = { ...prefs, efectos: e.target.checked };
              guardarPreferencias(claveLocal, p);
              setPrefs(p);
            }}
          />{' '}
          Animación al subir de rango
        </label>
      </section>

      {servicio && usuario && <CambiarContrasena alCambiar={(a, n) => servicio.cambiarContrasena(a, n)} />}
    </main>
  );
}

const MENSAJES: Record<'actual' | 'debil' | 'otro' | 'distintas', string> = {
  actual: 'La contraseña actual no es correcta.',
  debil: 'La nueva contraseña es demasiado corta (mínimo 6 caracteres).',
  otro: 'No se ha podido cambiar. Inténtalo más tarde o habla con el profesor.',
  distintas: 'Las dos contraseñas nuevas no coinciden.',
};

function CambiarContrasena({ alCambiar }: { alCambiar: (actual: string, nueva: string) => Promise<'ok' | 'actual' | 'debil' | 'otro'> }) {
  const [actual, setActual] = useState('');
  const [nueva, setNueva] = useState('');
  const [repetida, setRepetida] = useState('');
  const [estado, setEstado] = useState<'ok' | keyof typeof MENSAJES | 'enviando' | null>(null);
  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    if (nueva !== repetida) return setEstado('distintas');
    if (nueva.length < 6) return setEstado('debil');
    setEstado('enviando');
    const r = await alCambiar(actual, nueva);
    setEstado(r);
    if (r === 'ok') {
      setActual('');
      setNueva('');
      setRepetida('');
    }
  };
  return (
    <section aria-labelledby="t-contrasena">
      <h2 id="t-contrasena">Cambiar contraseña</h2>
      <form className="perfil__form" onSubmit={enviar}>
        <label>
          Contraseña actual
          <input type="password" autoComplete="current-password" value={actual} onChange={(e) => setActual(e.target.value)} required />
        </label>
        <label>
          Nueva contraseña
          <input type="password" autoComplete="new-password" value={nueva} onChange={(e) => setNueva(e.target.value)} required />
        </label>
        <label>
          Repite la nueva
          <input type="password" autoComplete="new-password" value={repetida} onChange={(e) => setRepetida(e.target.value)} required />
        </label>
        <button type="submit" className="boton" disabled={estado === 'enviando'}>
          Cambiar contraseña
        </button>
        {estado === 'ok' && <p role="status">Contraseña cambiada.</p>}
        {estado && estado !== 'ok' && estado !== 'enviando' && (
          <p role="alert" className="perfil__error">
            {MENSAJES[estado]}
          </p>
        )}
      </form>
    </section>
  );
}
