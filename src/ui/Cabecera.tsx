// Cabecera común (título, alumno/rango/XP y menú). Se ve en todas las pantallas salvo
// dentro de una misión, la Prueba y el Laboratorio. El botón de la pantalla actual va en verde.

import { NavLink, useLocation } from 'react-router';
import { APP_NAME } from '../config';
import { MISIONES } from '../content/missions';
import { RETOS_VACIO, xpRetos } from '../game/alerta';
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
  const { sesion, progreso, config, servicio, retosClase } = useDatos();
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
        <span className="cabecera__lugar">Puente de mando · nave de la resistencia</span>
      </h1>
      <div className="usuario" aria-label="Tu sesión">
        <Insignia rango={rango} tamano={40} />
        <div className="usuario__texto">
          <span className="usuario__alias">{usuario?.alias ?? 'Operador'}</span>
          <span className="usuario__detalle">
            {rango.nombre} · {xpTotal(progreso) + xpRetos(retosClase ?? RETOS_VACIO)} XP
          </span>
        </div>
        {servicio && (
          <button type="button" className="boton boton--secundario usuario__salir" onClick={() => void servicio.salir()}>
            <span aria-hidden="true">⏻ </span>Cerrar sesión
          </button>
        )}
      </div>
      <nav className="cabecera__menu" aria-label="Menú principal">
        <NavLink to="/" end className={clase}>
          Misiones
        </NavLink>
        <NavLink to="/chuleta" className={clase}>
          Chuleta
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
      </nav>
    </header>
  );
}
