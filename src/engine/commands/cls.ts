import type { ComandoInterno } from '../shell/tipos';
import { AYUDA, pideAyuda } from './ayuda';

export const cls: ComandoInterno = {
  nombres: ['cls'],
  ejecutar(ctx) {
    if (pideAyuda(ctx.args)) {
      ctx.stdout.escribir(AYUDA.cls);
      return;
    }
    ctx.estado.limpiarPantalla();
  },
};
