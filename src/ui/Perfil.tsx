// Perfil del alumno (GDD 19.4): rango e insignias, logros, y estadísticas.

import { MISIONES } from '../content/missions';
import { ALERTAS } from '../content/alertas';
import { RETOS_VACIO, xpRetos } from '../game/alerta';
import { contarExtras } from '../game/extras';
import { LOGROS, type Logro, leerContadores } from '../game/logros';
import { xpTotal } from '../game/progreso';
import { RANGOS, rangoDe, tieneRango } from '../game/rangos';
import { useDatos } from './contexto';
import { Insignia } from './Insignia';
import './Perfil.css';
import { useTitulo } from './titulo';

const numeroDe = (id: string) => MISIONES.find((m) => m.id === id)?.numero ?? 0;
const FECHA = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });

export function Perfil() {
  const { sesion, progreso, claveLocal, retosClase } = useDatos();
  useTitulo('Perfil');
  const usuario = sesion.t === 'dentro' ? sesion.usuario : null;
  const actual = rangoDe(progreso, numeroDe);
  const clase = retosClase ?? RETOS_VACIO;
  const contadores = leerContadores(claveLocal);

  const retos = MISIONES.flatMap((m) => m.retos.map((r) => progreso.misiones[m.id]?.retos[r.id]));
  const hechos = retos.filter((r) => r !== undefined);
  const misiones = MISIONES.map((m) => progreso.misiones[m.id]);
  const estadisticas: [string, string | number][] = [
    ['XP de misiones', xpTotal(progreso)],
    ['XP de retos de clase', xpRetos(clase)],
    ['Alertas superadas', `${Object.keys(clase.superadas).length} de ${ALERTAS.length}`],
    ['Misiones completadas', `${misiones.filter((m) => m?.completada).length} de ${MISIONES.length}`],
    ['Estrellas', `${misiones.reduce((s, m) => s + (m?.estrellas ?? 0), 0)} de ${MISIONES.length * 3}`],
    ['Estrellas extra', `${contarExtras(progreso)} de ${MISIONES.length}`],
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

      <section className="perfil__seccion" aria-labelledby="t-rangos">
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

      <SeccionLogros id="t-logros" titulo="Logros" logros={LOGROS.filter((l) => !l.alerta)} conseguidos={progreso.logros} />
      <SeccionLogros id="t-logros-alerta" titulo="Logros de alerta roja" logros={LOGROS.filter((l) => l.alerta)} conseguidos={progreso.logros} />

      <section className="perfil__resumen" aria-labelledby="t-estadisticas">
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
    </main>
  );
}

function SeccionLogros({ id, titulo, logros, conseguidos }: { id: string; titulo: string; logros: readonly Logro[]; conseguidos?: Record<string, number> }) {
  return (
    <section className="perfil__seccion" aria-labelledby={id}>
      <h2 id={id}>
        {titulo} ({logros.filter((l) => conseguidos?.[l.id]).length} de {logros.length})
      </h2>
      <ul className="perfil__logros">
        {logros.map((l) => {
          const cuando = conseguidos?.[l.id];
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
  );
}
