// Panel del profesor (GDD 15): resumen, misiones y ranking, transparencias, alerta roja, la Prueba, vigilancia, usuarios, progreso y estadísticas.

import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router';
import type { UsuarioDoc } from '../firebase/modelo';
import type { ExamenAlumno } from '../firebase/servicio';
import type { Progreso } from '../game/progreso';
import { useDatos } from './contexto';
import { AlertaRoja } from './profesor/AlertaRoja';
import { Alumnos } from './profesor/Alumnos';
import { Estadisticas } from './profesor/Estadisticas';
import { Misiones } from './profesor/Misiones';
import { PruebaPanel } from './profesor/PruebaPanel';
import { Resumen } from './profesor/Resumen';
import { TransparenciasPanel } from './profesor/TransparenciasPanel';
import { Usuarios } from './profesor/Usuarios';
import { AvisosSalida, VigilanciaPanel } from './profesor/VigilanciaPanel';
import { useSalidas } from './profesor/useSalidas';
import './Profesor.css';
import { useTitulo } from './titulo';

export type Fila = UsuarioDoc & { uid: string };

/** Lo que el panel lee de Firestore (una vez, con botón para actualizar: plan Spark). */
export interface DatosPanel {
  usuarios: Fila[];
  progresos: Record<string, { progreso: Progreso; ultimaActividad: number | null }>;
  examenes: Record<string, ExamenAlumno>;
}

const SECCIONES = [
  ['resumen', 'Resumen'],
  ['misiones', 'Misiones y ranking'],
  ['transparencias', 'Transparencias'],
  ['alerta', 'Alerta roja'],
  ['prueba', 'La Prueba'],
  ['vigilancia', 'Vigilancia'],
  ['usuarios', 'Usuarios'],
  ['alumnos', 'Progreso'],
  ['estadisticas', 'Estadísticas'],
] as const;
type Seccion = (typeof SECCIONES)[number][0];

export function Profesor() {
  const { sesion, config, servicio } = useDatos();
  useTitulo('Panel del profesor');
  const [datos, setDatos] = useState<DatosPanel | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [seccion, setSeccion] = useState<Seccion>('resumen');
  const [cargando, setCargando] = useState(false);

  const leer = useCallback((): Promise<void> => {
    if (!servicio) return Promise.resolve();
    return Promise.all([servicio.listarUsuarios(), servicio.listarProgresos(), servicio.listarExamenes()])
      .then(([usuarios, progresos, examenes]) => {
        setDatos({ usuarios, progresos, examenes });
        setError(null);
      })
      .catch((e: unknown) => {
        console.error(e);
        setError('No se han podido leer los datos. Comprueba la conexión y pulsa Actualizar.');
      })
      .finally(() => setCargando(false));
  }, [servicio]);

  useEffect(() => {
    void leer();
  }, [leer]);
  const cargar = useCallback(() => {
    setCargando(true);
    return leer();
  }, [leer]);

  const esProfesor = sesion.t === 'dentro' && sesion.usuario.rol === 'profesor';
  const vigilancia = useSalidas(esProfesor ? servicio : null, config?.vigilancia.activa === true || seccion === 'vigilancia');

  if (sesion.t !== 'dentro' || sesion.usuario.rol !== 'profesor' || !servicio || !config) {
    return (
      <main className="pagina">
        <p>Esta página es solo para el profesor.</p>
        <Link to="/">Volver al mapa</Link>
      </main>
    );
  }

  return (
    <main className="profesor">
      <header className="profesor__cabecera">
        <h1>Panel del profesor</h1>
        <button type="button" className="boton boton--secundario" onClick={() => void cargar()} disabled={cargando}>
          {cargando ? 'Actualizando…' : 'Actualizar'}
        </button>
      </header>
      <nav className="profesor__pestanas" role="tablist" aria-label="Secciones del panel">
        {SECCIONES.map(([id, texto]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={seccion === id}
            className={seccion === id ? 'activa' : ''}
            onClick={() => setSeccion(id)}
          >
            {texto}
          </button>
        ))}
      </nav>
      {error && (
        <p className="acceso__error" role="alert">
          {error}
        </p>
      )}
      {!datos ? (
        <p>Cargando…</p>
      ) : (
        <div role="tabpanel">
          {seccion === 'resumen' && <Resumen datos={datos} config={config} />}
          {seccion === 'alumnos' && <Alumnos datos={datos} />}
          {seccion === 'estadisticas' && <Estadisticas datos={datos} config={config} />}
          {seccion === 'misiones' && <Misiones datos={datos} config={config} servicio={servicio} />}
          {seccion === 'transparencias' && <TransparenciasPanel config={config} />}
          {seccion === 'alerta' && <AlertaRoja config={config} servicio={servicio} />}
          {seccion === 'prueba' && <PruebaPanel datos={datos} />}
          {seccion === 'vigilancia' && <VigilanciaPanel datos={datos} config={config} servicio={servicio} vigilancia={vigilancia} />}
          {seccion === 'usuarios' && <Usuarios datos={datos} servicio={servicio} uidProfesor={sesion.uid} recargar={cargar} />}
        </div>
      )}
      {datos && config.vigilancia.activa && config.vigilancia.avisar && <AvisosSalida datos={datos} vigilancia={vigilancia} />}
    </main>
  );
}
