// echo (GDD 7.5). Verificado: `echo` solo, `echo hola > f` guarda "hola " + CRLF, `echo.` guarda CRLF.

import { MSG } from '../i18n/es-ES';
import type { ComandoInterno } from '../shell/tipos';
import { AYUDA } from './ayuda';

export const echo: ComandoInterno = {
  nombres: ['echo'],
  ejecutar(ctx) {
    const resto = ctx.resto;
    if (/^[ \t]*$/.test(resto)) {
      ctx.stdout.linea(ctx.estado.eco ? MSG.ecoActivado : MSG.ecoDesactivado);
      return;
    }
    // El primer carácter tras ECHO es el separador y no se imprime (`echo.`, `echo:`, `echo hola`).
    const texto = resto.slice(1);
    if (resto[0] === ' ' || resto[0] === '\t') {
      const t = texto.trim().toLowerCase();
      if (texto.trim() === '/?') {
        ctx.stdout.escribir(AYUDA.echo);
        return;
      }
      if (t === 'on' || t === 'off') {
        ctx.estado.eco = t === 'on';
        return;
      }
    }
    ctx.stdout.linea(texto);
  },
};
