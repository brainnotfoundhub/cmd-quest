import type { ComandoInterno } from '../shell/tipos';

export const cls: ComandoInterno = {
  nombres: ['cls'],
  ejecutar(ctx) {
    ctx.estado.limpiarPantalla();
  },
};
