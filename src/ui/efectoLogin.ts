// Preferencia del efecto de fondo del login (GDD 19.3), por navegador.

import { useState } from 'react';

const CLAVE = 'cmdq:efectoLogin';

export function useEfectoLogin(): [boolean, (v: boolean) => void] {
  const [activo, setActivo] = useState(() => {
    try {
      return localStorage.getItem(CLAVE) !== '0';
    } catch {
      return true;
    }
  });
  const cambiar = (v: boolean) => {
    setActivo(v);
    try {
      localStorage.setItem(CLAVE, v ? '1' : '0');
    } catch {
      // Sin almacenamiento: vale para esta visita.
    }
  };
  return [activo, cambiar];
}
