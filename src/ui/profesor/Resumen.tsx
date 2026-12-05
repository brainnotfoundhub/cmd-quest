import { useState } from 'react';
import type { ConfigGlobal } from '../../firebase/modelo';
import { MISIONES, NUMERO_PRUEBA } from '../../content/missions';
import { cifrasAlumno } from '../../profesor/estadisticas';
import type { DatosPanel } from '../Profesor';
import { fechaHora } from './comun';

export function Resumen({ datos, config }: { datos: DatosPanel; config: ConfigGlobal }) {
  const [ahora] = useState(() => Date.now());
  const alumnos = datos.usuarios.filter((u) => u.rol === 'alumno');
  const activos = alumnos.filter((u) => u.activo);
  const cifras = activos.map((u) => cifrasAlumno(datos.progresos[u.uid]?.progreso));
  const media = (f: (c: (typeof cifras)[number]) => number) => (cifras.length ? (cifras.reduce((s, c) => s + f(c), 0) / cifras.length).toFixed(1) : '—');
  const ultima = Math.max(0, ...activos.map((u) => datos.progresos[u.uid]?.ultimaActividad ?? 0));
  const hace7dias = ahora - 7 * 24 * 3600 * 1000;
  const conActividad = activos.filter((u) => (datos.progresos[u.uid]?.ultimaActividad ?? 0) > hace7dias).length;
  const desbloqueada = config.desbloqueadoHasta;

  const tarjetas: [string, string | number][] = [
    ['Alumnos activos', `${activos.length}${alumnos.length > activos.length ? ` (${alumnos.length - activos.length} desactivados)` : ''}`],
    ['Con actividad en 7 días', conActividad],
    ['Última actividad', fechaHora(ultima || null)],
    ['Misión desbloqueada', desbloqueada === 0 ? 'Ninguna' : desbloqueada === NUMERO_PRUEBA ? `${NUMERO_PRUEBA} · La Prueba` : `${desbloqueada} · ${MISIONES[desbloqueada - 1].titulo}`],
    ['Media de misiones completadas', media((c) => c.completadas)],
    ['Media de XP', media((c) => c.xp)],
    ['Media de estrellas', media((c) => c.estrellas)],
  ];
  return (
    <section className="profesor__seccion" aria-label="Resumen">
      <dl className="profesor__tarjetas">
        {tarjetas.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
