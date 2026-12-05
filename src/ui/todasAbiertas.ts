// Modo local: "Abrir todas las misiones" (para revisar el contenido). Lo leen el mapa y la cabecera.

import { useSyncExternalStore } from 'react';

const CLAVE = 'cmdq:local:todasAbiertas';
const oyentes = new Set<() => void>();

function leer(): boolean {
  try {
    return localStorage.getItem(CLAVE) === '1';
  } catch {
    return false;
  }
}

export function cambiarTodasAbiertas(v: boolean): void {
  try {
    localStorage.setItem(CLAVE, v ? '1' : '0');
  } catch {
    // sin almacenamiento: no pasa nada
  }
  for (const o of oyentes) o();
}

export function useTodasAbiertas(activo: boolean): boolean {
  const v = useSyncExternalStore(
    (o) => {
      oyentes.add(o);
      return () => oyentes.delete(o);
    },
    leer,
  );
  return activo && v;
}
