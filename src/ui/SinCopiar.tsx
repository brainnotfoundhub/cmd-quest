// En el juego no se copia ni se pega nada (decisión del profesor, 28/12/2026): ni enunciados, ni la
// Chuleta, ni lo que dice la tripulación, ni en el Bloc de notas. Quedan fuera el inicio de sesión
// (esto solo se monta con la sesión dentro) y el panel del profesor, donde maneja listas y cuentas.

import { useLayoutEffect } from 'react';
import { useLocation } from 'react-router';
import { useDatos } from './contexto';
import { bloquearPortapapeles } from './terminal/sinPortapapeles';

export function SinCopiar() {
  const { sesion } = useDatos();
  const { pathname } = useLocation();
  const enPanel = pathname.startsWith('/profesor') && sesion.t === 'dentro' && sesion.usuario.rol === 'profesor';

  useLayoutEffect(() => {
    if (enPanel) return;
    const permitir = bloquearPortapapeles(document);
    // Sin selección de texto (global.css); en los campos se puede seleccionar para corregir.
    document.documentElement.classList.add('sin-copiar');
    return () => {
      permitir();
      document.documentElement.classList.remove('sin-copiar');
    };
  }, [enPanel]);

  return null;
}
