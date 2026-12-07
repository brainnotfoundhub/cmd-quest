// Título de la pestaña por pantalla (accesibilidad y para encontrar la pestaña).

import { useEffect } from 'react';
import { APP_NAME, ES_DESARROLLO, ES_NAVE } from '../config';

const PREFIJO = ES_NAVE ? '[NAVE] ' : ES_DESARROLLO ? '[DEV] ' : '';

export function useTitulo(titulo: string): void {
  useEffect(() => {
    document.title = PREFIJO + (titulo ? `${titulo} · ${APP_NAME}` : APP_NAME);
  }, [titulo]);
}
