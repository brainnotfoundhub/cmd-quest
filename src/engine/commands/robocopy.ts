// robocopy (misión 13): copia de carpetas "inteligente" (solo lo que cambia) y espejo (/mir).
// Capturado en Windows 11 es-ES (tests/golden/windows/m13): cabecera, lista, resumen, origen que no
// existe y uso. [Sin captura]: ficheros cambiados, extras, /mir y los parámetros no válidos.
// ERRORLEVEL es una suma: 1 = copió algo, 2 = hay extras en el destino, 8 = fallos, 16 = error grave.

import { type RutaAbs, formatearRuta } from '../path/rutas';
import type { ComandoInterno, ContextoOrden } from '../shell/tipos';
import { crearComodin } from '../vfs/nombres';
import type { Carpeta, Fichero } from '../vfs/tipos';
import { Vfs } from '../vfs/vfs';
import { AYUDA_ROBOCOPY } from './ayuda_m13';
import { miles } from './comun';
import { fechaLarga } from './red';

const RAYA = '-'.repeat(79);
const RAYA2 = '-'.repeat(78);

interface Opciones {
  sub: boolean;
  vacias: boolean;
  purgar: boolean;
  mover: boolean;
  sinCabecera: boolean;
  sinResumen: boolean;
  sinFicheros: boolean;
  sinCarpetas: boolean;
  sinProgreso: boolean;
  excluirF: ((n: string) => boolean)[];
  excluirD: ((n: string) => boolean)[];
  texto: string[];
}

function leer(args: string[]): { rutas: string[]; o: Opciones } | string {
  const o: Opciones = {
    sub: false, vacias: false, purgar: false, mover: false,
    sinCabecera: false, sinResumen: false, sinFicheros: false, sinCarpetas: false, sinProgreso: false,
    excluirF: [], excluirD: [], texto: [],
  };
  const rutas: string[] = [];
  let lista: ((n: string) => boolean)[] | null = null;
  for (const a of args) {
    if (!a.startsWith('/')) {
      if (lista) lista.push(crearComodin(a));
      else rutas.push(a);
      continue;
    }
    lista = null;
    const k = a.slice(1).toLowerCase();
    switch (k) {
      case 's': o.sub = true; break;
      case 'e': o.sub = true; o.vacias = true; o.texto.push('/S'); break;
      case 'mir': o.sub = true; o.vacias = true; o.purgar = true; o.texto.push('/S', '/E', '/DCOPY:DA', '/COPY:DAT', '/PURGE'); continue;
      case 'purge': o.purgar = true; break;
      case 'mov': o.mover = true; break;
      case 'njh': o.sinCabecera = true; continue;
      case 'njs': o.sinResumen = true; continue;
      case 'nfl': o.sinFicheros = true; continue;
      case 'ndl': o.sinCarpetas = true; continue;
      case 'np': o.sinProgreso = true; continue;
      case 'z': case 'v': continue;
      case 'xf': lista = o.excluirF; o.texto.push('/XF'); continue;
      case 'xd': lista = o.excluirD; o.texto.push('/XD'); continue;
      default: return a;
    }
    o.texto.push('/' + k.toUpperCase());
  }
  return { rutas, o };
}

const conBarra = (r: RutaAbs) => formatearRuta(r).replace(/\\?$/, '\\');

export const robocopy: ComandoInterno = {
  nombres: ['robocopy'],
  ejecutar(ctx) {
    const inicio = ctx.reloj.ahora();
    if (ctx.args.length === 1 && ctx.args[0] === '/?') {
      ctx.stdout.escribir(AYUDA_ROBOCOPY.antes + `  Iniciado : ${fechaLarga(inicio)}\n` + AYUDA_ROBOCOPY.despues);
      return ctx.codigoSalida(16);
    }
    const l = leer(ctx.args);
    if (typeof l === 'string') {
      // [Sin captura]
      cabecera(ctx);
      ctx.stdout.linea();
      ctx.stdout.linea(`ERROR : parámetro no válido #${ctx.args.indexOf(l) + 1} : "${l}"`);
      ctx.stdout.linea();
      ctx.stdout.linea('       Uso simple :: ROBOCOPY origen destino /MIR');
      ctx.stdout.linea();
      ctx.stdout.linea('Para ver todas las opciones, escriba ROBOCOPY /?');
      ctx.error('SINTAXIS', '');
      return ctx.codigoSalida(16);
    }
    const { rutas, o } = l;
    if (rutas.length < 2) {
      cabecera(ctx);
      ctx.stdout.linea();
      ctx.stdout.linea(`  Iniciado : ${fechaLarga(inicio)}`);
      ctx.stdout.escribir(USO_SENCILLO);
      ctx.error('SINTAXIS', '');
      return ctx.codigoSalida(16);
    }
    const [origenTxt, destinoTxt, ...patrones] = rutas;
    const ro = ctx.resolver(origenTxt);
    const rd = ctx.resolver(destinoTxt);
    const origen = ro.ok ? (ctx.vfs.canonica(ro.ruta) ?? ro.ruta) : null;
    const destino = rd.ok ? (ctx.vfs.canonica(rd.ruta) ?? rd.ruta) : null;
    const filtros = (patrones.length ? patrones : ['*.*']).map(crearComodin);
    // Con ficheros escritos, no salen en Opciones (capturado: `robocopy origen destino2 *.txt`).
    const opcionesTexto = [...(patrones.length ? [] : ['*.*']), ...o.texto, '/DCOPY:DA', '/COPY:DAT', '/R:1000000', '/W:30'].join(' ');

    if (!o.sinCabecera) {
      cabecera(ctx);
      ctx.stdout.linea();
      ctx.stdout.linea(`  Iniciado : ${fechaLarga(inicio)}`);
      ctx.stdout.linea(`   Origen : ${origen ? conBarra(origen) : origenTxt}`);
      ctx.stdout.linea(`     Destino : ${destino ? conBarra(destino) : destinoTxt}`);
      ctx.stdout.linea();
      ctx.stdout.linea(`    Archivos: ${(patrones.length ? patrones : ['*.*']).join(' ')}`);
      ctx.stdout.linea('\t    ');
      ctx.stdout.linea(`  Opciones: ${opcionesTexto} `);
      ctx.stdout.linea();
      ctx.stdout.linea(RAYA2);
      ctx.stdout.linea();
    }

    const nodoOrigen = origen ? ctx.vfs.buscar(origen) : null;
    if (!origen || !destino || !nodoOrigen || nodoOrigen.tipo !== 'carpeta') {
      const f = inicio;
      const dos = (n: number) => String(n).padStart(2, '0');
      const marca = `${f.getFullYear()}/${dos(f.getMonth() + 1)}/${dos(f.getDate())} ${dos(f.getHours())}:${dos(f.getMinutes())}:${dos(f.getSeconds())}`;
      ctx.error(
        'RUTA_NO_ENCONTRADA',
        `${marca} ERROR 2 (0x00000002) Obteniendo acceso al directorio de origen ${origen ? conBarra(origen) : origenTxt}\nEl sistema no puede encontrar el archivo especificado.\r`, // con \r final (capturado)
      );
      return ctx.codigoSalida(16);
    }

    const cuenta = {
      dirs: { total: 0, copiados: 0, omitidos: 0, extras: 0 },
      ficheros: { total: 0, copiados: 0, omitidos: 0, extras: 0 },
      bytes: { total: 0, copiados: 0, omitidos: 0, extras: 0 },
    };
    const linea = (t = '') => ctx.stdout.linea(t);
    // `\t    Nuevo arch\t\t       3\ta.txt` y el progreso `\r100%  `, también en un fichero (capturado).
    const fila = (clase: string, tam: number, nombre: string) =>
      linea(`\t    ${clase}\t\t${String(tam).padStart(8)}\t${nombre}${o.sinProgreso ? '' : '\r100%  '}`);

    const recorrer = (o_: Carpeta, rutaO: RutaAbs, rutaD: RutaAbs, nivel: number) => {
      cuenta.dirs.total++;
      const nodoD = ctx.vfs.buscar(rutaD);
      const nueva = !nodoD;
      if (nueva) cuenta.dirs.copiados++;
      else cuenta.dirs.omitidos++;
      const hijos = ctx.vfs.listar(o_);
      const ficheros = hijos.filter((n): n is Fichero => n.tipo === 'fichero' && filtros.some((f) => f(n.nombre)) && !o.excluirF.some((f) => f(n.nombre)));
      if (!o.sinCarpetas) {
        linea(`\t${nueva ? '   Nuevo dir' : ' '.repeat(12)}${String(ficheros.length).padStart(8)}\t${conBarra(rutaO)}`);
      }
      // Extras del destino: con /purge se borran.
      if (nodoD && nodoD.tipo === 'carpeta') {
        for (const n of ctx.vfs.listar(nodoD)) {
          if (hijos.some((h) => h.nombre.toLowerCase() === n.nombre.toLowerCase())) continue;
          if (n.tipo === 'fichero') {
            if (!filtros.some((f) => f(n.nombre))) continue;
            cuenta.ficheros.extras++;
            cuenta.bytes.extras += Vfs.tamano(n);
            if (!o.sinFicheros) fila('*EXTRA arch', Vfs.tamano(n), n.nombre); // [Sin captura]
          } else if (o.sub) {
            cuenta.dirs.extras++;
            if (!o.sinCarpetas) linea(`\t*EXTRA dir       -1\t${conBarra({ unidad: rutaD.unidad, partes: [...rutaD.partes, n.nombre] })}`); // [Sin captura]
          } else continue;
          if (o.purgar) ctx.vfs.eliminar({ unidad: rutaD.unidad, partes: [...rutaD.partes, n.nombre] }, true);
        }
      }
      for (const f of ficheros) {
        const tam = Vfs.tamano(f);
        cuenta.ficheros.total++;
        cuenta.bytes.total += tam;
        const dest = { unidad: rutaD.unidad, partes: [...rutaD.partes, f.nombre] };
        const existente = ctx.vfs.buscar(dest);
        // [Sin captura] Las clases de un fichero que ya existe (la columna corta a 10 letras).
        let clase: string | null = 'Nuevo arch';
        if (existente?.tipo === 'fichero') {
          if (Vfs.tamano(existente) === tam && existente.mtime.getTime() === f.mtime.getTime()) clase = null;
          else clase = existente.mtime < f.mtime ? 'Más recien' : existente.mtime > f.mtime ? 'Más antigu' : 'Modificado';
        }
        if (clase === null) {
          cuenta.ficheros.omitidos++;
          cuenta.bytes.omitidos += tam;
          continue;
        }
        if (!ctx.vfs.esCarpeta(rutaD)) ctx.vfs.crearCarpeta(rutaD, true);
        const r = ctx.vfs.copiarFichero({ unidad: rutaO.unidad, partes: [...rutaO.partes, f.nombre] }, dest);
        if (!r.ok) {
          ctx.error('ACCESO_DENEGADO', `ERROR 5 (0x00000005) Copiando archivo ${formatearRuta(dest)}\nAcceso denegado.`);
          continue;
        }
        if (!o.sinFicheros) fila(clase, tam, f.nombre);
        cuenta.ficheros.copiados++;
        cuenta.bytes.copiados += tam;
        if (o.mover) ctx.vfs.eliminar({ unidad: rutaO.unidad, partes: [...rutaO.partes, f.nombre] });
      }
      if (nueva && (nivel === 0 || o.vacias || ficheros.length > 0)) {
        if (!ctx.vfs.esCarpeta(rutaD)) ctx.vfs.crearCarpeta(rutaD, true);
      }
      if (!o.sub) return;
      for (const sub of hijos.filter((n): n is Carpeta => n.tipo === 'carpeta' && !o.excluirD.some((f) => f(n.nombre)))) {
        if (!o.vacias && !tieneFicheros(sub)) continue;
        recorrer(sub, { unidad: rutaO.unidad, partes: [...rutaO.partes, sub.nombre] }, { unidad: rutaD.unidad, partes: [...rutaD.partes, sub.nombre] }, nivel + 1);
      }
    };
    recorrer(nodoOrigen, origen, destino, 0);

    if (!o.sinResumen) {
      const n = (x: number) => String(x).padStart(10);
      const filaR = (etq: string, c: { total: number; copiados: number; omitidos: number; extras: number }) =>
        linea(`${etq.padStart(10)}${n(c.total)}${n(c.copiados)}${n(c.omitidos)}${n(0)}${n(0)}${n(c.extras)}`);
      linea();
      linea(RAYA2);
      linea();
      linea('               Total   Copiado   OmitidoNo coincidencia     ERROR    Extras');
      filaR('Director.:', cuenta.dirs);
      filaR('Archivos:', cuenta.ficheros);
      filaR('Bytes:', cuenta.bytes);
      linea('   Tiempo:   0:00:00   0:00:00                       0:00:00   0:00:00');
      if (cuenta.bytes.copiados > 0) {
        // Velocidad de mentira, con el formato capturado.
        const bps = Math.round((cuenta.bytes.copiados * 1000) / Math.max(1, cuenta.ficheros.copiados));
        linea();
        linea();
        linea(`Velocidad:${miles(bps).padStart(21)} Bytes/s`);
        linea(`Velocidad:${((bps * 60) / 1048576).toFixed(3).replace('.', ',').padStart(21)} Megabytes/min`);
      }
      linea(`   Finalizado: ${fechaLarga(ctx.reloj.ahora())}`);
      linea();
    }
    const extras = cuenta.ficheros.extras + cuenta.dirs.extras > 0;
    ctx.codigoSalida((cuenta.ficheros.copiados > 0 ? 1 : 0) + (extras ? 2 : 0));
  },
};

function tieneFicheros(c: Carpeta): boolean {
  for (const n of c.hijos.values()) if (n.tipo === 'fichero' || tieneFicheros(n)) return true;
  return false;
}

function cabecera(ctx: ContextoOrden): void {
  ctx.stdout.linea();
  ctx.stdout.linea(RAYA);
  ctx.stdout.linea('   ROBOCOPY     ::     Herramienta para copia eficaz de archivos         ');
  ctx.stdout.linea(RAYA);
}

/** `robocopy` sin origen y destino (capturado). */
const USO_SENCILLO = `       Uso sencillo :: ROBOCOPY origen destino /MIR

             origen :: Directorio de origen (unidad:\\ruta o
                       \\\\servidor\\recurso_compartido\\ruta).
            destino :: Directorio de destino  (unidad:\\ruta o
                       \\\\servidor\\recurso_compartido\\ruta).
               /MIR :: Reflejar un árbol de directorios completo.

    Para obtener más información de uso, ejecute ROBOCOPY /?

                                                          
****  /MIR puede tanto ELIMINAR archivos como copiarlos
`;
