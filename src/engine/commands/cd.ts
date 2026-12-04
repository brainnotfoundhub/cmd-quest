// cd / chdir (GDD 7.5). Verificado: sin argumentos, espacios sin comillas, carpeta inexistente.
// [Sin captura] `cd D:\x` desde C: sin /d: cambia el directorio de D: pero no la unidad
// actual (documentado en la ayuda de CD; el profesor no tiene segunda unidad para capturarlo).

import { MSG } from '../i18n/es-ES';
import { formatearRuta } from '../path/rutas';
import type { ComandoInterno } from '../shell/tipos';
import { AYUDA, pideAyuda } from './ayuda';

export const cd: ComandoInterno = {
  nombres: ['cd', 'chdir'],
  ejecutar(ctx) {
    if (pideAyuda(ctx.args)) {
      ctx.stdout.escribir(AYUDA.cd);
      return;
    }
    let texto = ctx.resto.replace(/^[ \t]+/, '');
    // Delimitador pegado al nombre: `cd..`, `cd\`. Solo se quita un separador de espacio/tab.
    let cambiarUnidad = false;
    const d = /^\/d(?=[ \t]|$)/i.exec(texto);
    if (d) {
      cambiarUnidad = true;
      texto = texto.slice(2).replace(/^[ \t]+/, '');
    }
    texto = texto.replace(/[ \t]+$/, '').replace(/"/g, '');

    if (texto === '') {
      ctx.stdout.linea(formatearRuta(ctx.estado.rutaActual()));
      return;
    }

    // `cd D:` muestra el directorio actual de esa unidad.
    const soloUnidad = /^([A-Za-z]):$/.exec(texto);
    if (soloUnidad && !cambiarUnidad) {
      const r = ctx.resolver(texto);
      if (!r.ok) return ctx.error('UNIDAD_NO_ENCONTRADA', MSG.unidadNoEncontrada);
      ctx.stdout.linea(formatearRuta(r.ruta));
      return;
    }

    const r = ctx.resolver(texto);
    if (!r.ok) {
      return r.error === 'UNIDAD_NO_ENCONTRADA'
        ? ctx.error('UNIDAD_NO_ENCONTRADA', MSG.unidadNoEncontrada)
        : ctx.error('NOMBRE_INVALIDO', MSG.nombreInvalido);
    }
    const nodo = ctx.vfs.buscar(r.ruta);
    if (!nodo) return ctx.error('RUTA_NO_ENCONTRADA', MSG.rutaNoEncontrada);
    if (nodo.tipo !== 'carpeta') return ctx.error('DIRECTORIO_NO_VALIDO', MSG.directorioNoValido);

    const canonica = ctx.vfs.canonica(r.ruta)!;
    ctx.estado.ponerCwd(canonica.unidad, canonica.partes);
    if (cambiarUnidad) ctx.estado.unidadActual = canonica.unidad;
  },
};
