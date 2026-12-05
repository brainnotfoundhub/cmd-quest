// Título de la pestaña por pantalla (accesibilidad y para encontrar la pestaña).

import { useEffect } from 'react';
import { APP_NAME } from '../config';

export function useTitulo(titulo: string): void {
  useEffect(() => {
    document.title = titulo ? `${titulo} · ${APP_NAME}` : APP_NAME;
  }, [titulo]);
}
