// Contexto de datos de la interfaz (ver datos.tsx).

import { createContext, useContext } from 'react';
import type { ConfigGlobal, UsuarioDoc } from '../firebase/modelo';
import type { ServicioFirebase } from '../firebase/servicio';
import type { Alerta, RetosClase } from '../game/alerta';
import type { Logro } from '../game/logros';
import type { Progreso, ProgresoMision } from '../game/progreso';
import type { EntradaHistorial, IntentoPrueba } from '../game/prueba';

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
  actualizarProgreso(cambio: (p: Progreso) => Progreso): void;
  /** Apunta logros; devuelve los que son nuevos y los anuncia. */
  ganarLogros(ids: readonly string[]): string[];
  /** Avisos de logro en pantalla. */
  avisos: AvisoLogro[];
  quitarAviso(clave: number): void;
  /** Intentos de la Prueba (Firestore, o el navegador en modo local). */
  crearIntento(i: IntentoPrueba): Promise<void>;
  guardarIntento(i: IntentoPrueba, nuevas: EntradaHistorial[]): Promise<void>;
  /** Clave del usuario para datos locales (`cmdq:{clave}:…`): uid o `local`. */
  claveLocal: string;
  /** Borra el progreso (solo modo local). */
  borrarProgresoLocal(): void;
  servicio: ServicioFirebase | null;
  /** La última alerta roja lanzada, en marcha o no. */
  alerta: Alerta | null;
  /** Retos de clase cumplidos; `null` mientras se leen o si no hay cuentas. */
  retosClase: RetosClase | null;
  /** Vuelve a leer la ficha tras el arranque. */
  recargar(): void;
}

export interface AvisoLogro {
  clave: number;
  logro: Logro;
}

export const Contexto = createContext<Datos | null>(null);

export function useDatos(): Datos {
  const d = useContext(Contexto);
  if (!d) throw new Error('useDatos fuera de ProveedorDatos');
  return d;
}

