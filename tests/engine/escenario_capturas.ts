// Réplica del escenario que montó captura_cmdquest.bat en C:\CMDQUEST_PRUEBA (04/12/2026).

import { type Entrada, SalidaCapturada, Shell, Vfs, type SemillaVfs } from '../../src/engine';

const veces = (s: string, n: number) => s.repeat(n);

export const SEMILLA_SCRIPT: SemillaVfs = {
  C: {
    CMDQUEST_PRUEBA: {
      'notas.txt': 'Primera linea de notas\nSegunda linea de notas\n',
      'lista.txt': 'pedro\nAna\nzoe\nana belen\nLuis\ncarlos\n',
      'mediano.txt': veces('0123456789\n', 103),
      'grande.dat': veces('0123456789\n', 103 * 1024),
      'oculto.txt': { contenido: 'fichero oculto\n', attrs: 'ah' },
      'sistema.txt': { contenido: 'fichero de sistema\n', attrs: 'ahs' },
      'solo_lectura.txt': { contenido: 'fichero de solo lectura\n', attrs: 'ar' },
      'oculto_rl.txt': { contenido: 'oculto y solo lectura\n', attrs: 'arh' },
      oculto_prueba: {
        'visible.txt': 'visible\n',
        'escondido.txt': { contenido: 'escondido\n', attrs: 'ah' },
      },
      Documentos: {
        Fotos: { 'foto1.jpg': 'no es una foto de verdad\n' },
        VaciaInterior: {},
        'informe.txt': 'informe trimestral\n',
      },
      vacia: {},
      'carpeta con espacios': { 'a.txt': 'a\n' },
      type_prueba: { 'uno.txt': 'contenido de uno\n', 'dos.txt': 'contenido de dos\n' },
      copy_prueba: {
        destino: {},
        'origen.txt': 'origen\n',
        'destino.txt': 'destino\n',
        'a.txt': 'a\n',
        'b.txt': 'b\n',
      },
      ren_prueba: { carpeta: {}, 'uno.txt': 'uno\n', 'dos.txt': 'dos\n', 'tres.log': 'tres\n' },
      move_prueba: {
        destino: { 'm1.txt': 'm1 viejo\n' },
        subcarpeta: {},
        'm1.txt': 'm1\n',
        'm2.txt': 'm2\n',
      },
      del_prueba: { 'x1.txt': 'x1\n', 'x2.txt': 'x2\n' },
      rd_prueba: { vacia2: {}, llena: { 'f.txt': 'f\n' } },
      scripts: {},
    },
  },
};

/** Reloj que se puede mover. */
export class RelojManual {
  t = new Date(2026, 11, 4, 21, 49, 18, 720);
  ahora() {
    return new Date(this.t);
  }
}

/**
 * Teclado de prueba: devuelve las respuestas en orden y las "pinta" en la salida, como
 * haría el terminal al teclear (en las capturas aparecen detrás de la pregunta).
 */
class TecladoGuion implements Entrada {
  private respuestas: string[];
  private salida: SalidaCapturada;
  constructor(respuestas: string[], salida: SalidaCapturada) {
    this.respuestas = respuestas;
    this.salida = salida;
  }
  async leerLinea() {
    const r = this.respuestas.shift();
    if (r === undefined) return null;
    this.salida.escribir(r + '\n', 'stdout');
    return r;
  }
  async leerTecla() {
    return this.respuestas.shift() ?? null;
  }
}

export function crearEscenario() {
  const reloj = new RelojManual();
  const vfs = new Vfs(SEMILLA_SCRIPT, {
    reloj,
    volumenes: { C: { etiqueta: 'Windows', serie: 'B635-FD0E', bytesLibres: 63_386_193_920 } },
  });
  const shell = new Shell({ vfs, cwdInicial: 'C:\\CMDQUEST_PRUEBA', esperar: async () => {} });
  /**
   * Ejecuta como en el script de captura: salida a fichero (`> F 2>&1`).
   * `batch`: como las órdenes lanzadas desde el .bat o con `cmd /c` (no preguntan al sobrescribir).
   */
  const ejecutar = async (linea: string, opciones: { respuestas?: string[]; batch?: boolean } = {}) => {
    const salida = new SalidaCapturada();
    const teclado = new TecladoGuion([...(opciones.respuestas ?? [])], salida);
    const r = await shell.ejecutar(linea, {
      salida,
      teclado,
      modo: opciones.batch ? 'batch' : 'consola',
      salidaEsPantalla: false,
    });
    return { ...r, salida };
  };
  return { reloj, vfs, shell, ejecutar };
}

/** Los bytes libres cambian entre capturas (se escriben ficheros): se comparan sin ellos. */
export function sinBytesLibres(texto: string): string {
  return texto.replace(/dirs\s+[\d.]+ bytes libres/g, 'dirs N bytes libres');
}
