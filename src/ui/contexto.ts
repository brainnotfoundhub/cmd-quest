// Contexto de datos de la interfaz (ver datos.tsx).

import { createContext, useContext } from 'react';
import type { ConfigGlobal, UsuarioDoc } from '../firebase/modelo';
import type { ServicioFirebase } from '../firebase/servicio';
import type { Progreso, ProgresoMision } from '../game/progreso';

export type EstadoSesion =
  | { t: 'local' }
  | { t: 'cargando' }
  | { t: 'fuera' }
  | { t: 'inactivo' }
  | { t: 'arranque'; uid: string }
  | { t: 'error'; mensaje: string }
  | { t: 'dentro'; uid: string; usuario: UsuarioDoc };

export interface Datos {
  sesion: EstadoSesion;
  progreso: Progreso;
  /** Misión desbloqueada por el profesor. En modo local, `null` (sin límite del profesor). */
  config: ConfigGlobal | null;
  actualizarMision(id: string, cambio: (p: ProgresoMision) => ProgresoMision): void;
  /** Borra el progreso (solo modo local). */
  borrarProgresoLocal(): void;
  servicio: ServicioFirebase | null;
  /** Vuelve a leer la ficha tras el arranque. */
  recargar(): void;
}

export const Contexto = createContext<Datos | null>(null);

export function useDatos(): Datos {
  const d = useContext(Contexto);
  if (!d) throw new Error('useDatos fuera de ProveedorDatos');
  return d;
}

