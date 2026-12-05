// Cabecera común (título, alumno/rango/XP y menú). Se ve en todas las pantallas salvo
// dentro de una misión, la Prueba y el Laboratorio. El botón de la pantalla actual va en verde.

import { NavLink, useLocation } from 'react-router';
import { APP_NAME } from '../config';
import { MISIONES } from '../content/missions';
import { xpTotal } from '../game/progreso';
import { rangoDe } from '../game/rangos';
import { useDatos } from './contexto';
import { Insignia } from './Insignia';
import { esPantallaDeTrabajo } from './rutas';
import { TextoDescifrado } from './TextoDescifrado';
import { useTodasAbiertas } from './todasAbiertas';
import './Cabecera.css';

const clase = ({ isActive }: { isActive: boolean }) => (isActive ? 'boton' : 'boton boton--secundario');

export function Cabecera() {
  const { pathname } = useLocation();
  const { sesion, progreso, config, servicio } = useDatos();
  const todas = useTodasAbiertas(sesion.t === 'local');
  if (esPantallaDeTrabajo(pathname)) return null;

  const usuario = sesion.t === 'dentro' ? sesion.usuario : null;
  const profesor = usuario?.rol === 'profesor';
  const numeroDe = (id: string) => MISIONES.find((m) => m.id === id)?.numero ?? 0;
  const rango = rangoDe(progreso, numeroDe);

  return (
    <header className="cabecera">
      <h1 className="cabecera__titulo">
        <TextoDescifrado texto={APP_NAME} />
        <span className="cursor" aria-hidden="true" />
      </h1>
      <dl className="cabecera__datos">
        {usuario && (
          <div>
            <dt>Alumno</dt>
            <dd>{usuario.alias}</dd>
          </div>
        )}
        <div>
          <dt>Rango</dt>
          <dd className="cabecera__rango">
            <Insignia rango={rango} tamano={20} />
            {rango.nombre}
          </dd>
        </div>
        <div>
          <dt>XP</dt>
          <dd>{xpTotal(progreso)}</dd>
        </div>
      </dl>
      <nav className="cabecera__menu" aria-label="Menú principal">
        <NavLink to="/" end className={clase}>
          Misiones
        </NavLink>
        {profesor && (
          <NavLink to="/profesor" className={clase}>
            Panel del profesor
          </NavLink>
        )}
        {servicio && (profesor || config?.rankingActivo) && (
          <NavLink to="/ranking" className={clase}>
            Ranking
          </NavLink>
        )}
        <NavLink to="/perfil" className={clase}>
          Perfil
        </NavLink>
        {profesor || todas || progreso.misiones.m01?.completada ? (
          <NavLink to="/laboratorio" className={clase}>
            Laboratorio
          </NavLink>
        ) : (
          <span className="boton boton--secundario cabecera__desactivado" title="Se abre al completar la misión 1">
            <span aria-hidden="true">🔒 </span>Laboratorio
          </span>
        )}
        {servicio && (
          <button type="button" className="boton boton--secundario" onClick={() => void servicio.salir()}>
            Cerrar sesión
          </button>
        )}
      </nav>
    </header>
  );
}
