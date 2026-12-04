// notepad y copy con (GDD 8): las dos formas de escribir un .bat en el simulador.

import { MSG } from '../i18n/es-ES';
import { type RutaAbs, formatearRuta, nombreFinal, quitarComillas, rutaPadre } from '../path/rutas';
import type { ComandoInterno, ContextoOrden } from '../shell/tipos';

/** Ruta canónica de un fichero que puede no existir aún (la carpeta sí). */
function canonicaFichero(ctx: ContextoOrden, ruta: RutaAbs): RutaAbs | null {
  const existente = ctx.vfs.canonica(ruta);
  if (existente) return existente;
  const padre = rutaPadre(ruta);
  const carpeta = padre && ctx.vfs.esCarpeta(padre) ? ctx.vfs.canonica(padre) : null;
  return carpeta ? { unidad: carpeta.unidad, partes: [...carpeta.partes, nombreFinal(ruta)] } : null;
}

// ------------------------------------------------------------------ notepad (GDD 8.1)

export const notepad: ComandoInterno = {
  nombres: ['notepad'],
  async ejecutar(ctx) {
    if (ctx.modo === 'batch') return ctx.aviso('NO_SOPORTADO', MSG.enBatchNo('notepad'));
    const escrito = quitarComillas(ctx.resto.trim());
    if (escrito === '') return ctx.aviso('PARAMETRO_FALTA', MSG.notepadSinFichero);
    const r = ctx.resolver(escrito);
    if (!r.ok) {
      return r.error === 'UNIDAD_NO_ENCONTRADA'
        ? ctx.error('UNIDAD_NO_ENCONTRADA', MSG.unidadNoEncontrada)
        : ctx.error('NOMBRE_INVALIDO', MSG.nombreInvalido);
    }
    let ruta = r.ruta;
    let nodo = ctx.vfs.buscar(ruta);
    if (ruta.partes.length === 0 || nodo?.tipo === 'carpeta') {
      return ctx.aviso('NO_SOPORTADO', MSG.notepadEsCarpeta(formatearRuta(ctx.vfs.canonica(ruta) ?? ruta)));
    }
    // Como el Bloc de notas real: `notepad hola` abre hola.txt si hola no existe.
    if (!nodo && !nombreFinal(ruta).includes('.')) {
      ruta = { unidad: ruta.unidad, partes: [...ruta.partes.slice(0, -1), nombreFinal(ruta) + '.txt'] };
      nodo = ctx.vfs.buscar(ruta);
    }
    const canonica = canonicaFichero(ctx, ruta);
    if (!canonica) return ctx.aviso('RUTA_NO_ENCONTRADA', MSG.notepadSinCarpeta(formatearRuta(rutaPadre(ruta) ?? ruta)));
    if (!ctx.editor) return ctx.aviso('NO_SOPORTADO', MSG.sinEditor);

    await ctx.editor.abrir({
      ruta: formatearRuta(canonica),
      nombre: nombreFinal(canonica),
      contenido: nodo?.tipo === 'fichero' ? nodo.contenido : '',
      guardar(texto) {
        const res = ctx.vfs.escribirFichero(canonica, texto, 'crear');
        if (!res.ok) return 'ACCESO_DENEGADO';
        ctx.ficheroGuardado(canonica);
        return 'ok';
      },
    });
  },
};

// ------------------------------------------------------------------ copy con (GDD 8.2)

const CTRL_Z = '\x1a';

/**
 * `copy con fichero`. Lee líneas del teclado hasta `^Z` (Ctrl+Z o F6 y Enter). La UI muestra
 * lo que se teclea y envía `^Z` como el carácter \x1a. Ctrl+C: la lectura devuelve `null`
 * con la interrupción pedida.
 */
export async function copyCon(ctx: ContextoOrden, destinoTxt: string | undefined): Promise<void> {
  const estado = ctx.permitido('copy con');
  if (estado.tipo === 'noAprendido') return ctx.aviso('NO_APRENDIDO', MSG.noAprendido('copy con', estado.mision));
  if (ctx.modo === 'batch') return ctx.aviso('NO_SOPORTADO', MSG.enBatchNo('copy con'));
  if (destinoTxt === undefined) return ctx.error('SINTAXIS', MSG.sintaxis);
  const escrito = quitarComillas(destinoTxt);
  const r = ctx.resolver(escrito);
  if (!r.ok) {
    ctx.error('NOMBRE_INVALIDO', MSG.nombreInvalido);
    ctx.stdout.linea(MSG.copiadosCopy(0));
    return;
  }
  const destino = canonicaFichero(ctx, r.ruta);
  if (!destino) {
    // [Sin captura] Windows lo dice al terminar; aquí se avisa antes de escribir nada.
    ctx.error('RUTA_NO_ENCONTRADA', MSG.rutaNoEncontrada);
    ctx.stdout.linea(MSG.copiadosCopy(0));
    return;
  }
  const existia = ctx.vfs.buscar(destino) !== null && ctx.vfs.buscar(destino) !== undefined;

  let contenido = '';
  let lineas = 0;
  for (;;) {
    const linea = ctx.teclado ? await ctx.teclado.leerLinea() : null;
    if (linea === null) {
      if (ctx.interrupcion?.pendiente) {
        ctx.interrupcion.atender();
        ctx.stdout.linea('^C'); // Ctrl+C: no se crea el fichero
        return;
      }
      break; // sin más entrada: como ^Z
    }
    lineas++;
    const z = linea.indexOf(CTRL_Z);
    // El fichero acaba justo donde está ^Z; lo que va detrás se descarta (verificado).
    contenido += z >= 0 ? linea.slice(0, z) : linea + '\n';

    // Si ya existe, pregunta tras la primera línea, con el nombre tal como se escribió (verificado).
    if (lineas === 1 && existia) {
      for (;;) {
        const resp = await ctx.preguntar(MSG.sobrescribir(escrito));
        if (resp === null) {
          ctx.stdout.escribir('\n');
          ctx.stdout.linea(MSG.copiadosCopy(0));
          return;
        }
        const c = resp.trim().slice(0, 1).toUpperCase();
        if (c === 'N') {
          ctx.stdout.linea(MSG.copiadosCopy(0)); // termina en el acto (verificado)
          return;
        }
        if (c === 'S' || c === 'T') break;
      }
    }
    if (z >= 0) break;
  }

  const res = ctx.vfs.escribirFichero(destino, contenido, 'crear');
  if (!res.ok) {
    ctx.error('ACCESO_DENEGADO', MSG.accesoDenegado);
    ctx.stdout.linea(MSG.copiadosCopy(0));
    return;
  }
  ctx.stdout.linea(MSG.copiadosCopy(1));
  ctx.ficheroGuardado(destino);
}
