// Utilidades para probar el motor.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { SalidaCapturada, Shell, Vfs, type SemillaVfs, type Politica } from '../../src/engine';

/** 04/12/2026 21:49:18,72: el momento de las capturas. */
export const MOMENTO_CAPTURA = new Date(2026, 11, 4, 21, 49, 18, 720);

export function relojFijo(fecha = MOMENTO_CAPTURA) {
  return { ahora: () => new Date(fecha) };
}

/** Escenario parecido a la carpeta de pruebas de las capturas (`C:\CMDQUEST_PRUEBA`). */
export const SEMILLA_CAPTURAS: SemillaVfs = {
  C: {
    CMDQUEST_PRUEBA: {
      'carpeta con espacios': {},
      Documentos: { Fotos: {}, VaciaInterior: {}, 'informe.txt': 'Informe' },
      'notas.txt': 'Notas',
    },
    Users: { Alumno: { Documents: {} } },
  },
  D: { Datos: { 'lista.txt': 'Ana\nLuis' } },
};

export function crearShell(
  opciones: { semilla?: SemillaVfs; cwd?: string; politica?: Politica; fecha?: Date } = {},
) {
  const vfs = new Vfs(opciones.semilla ?? SEMILLA_CAPTURAS, { reloj: relojFijo(opciones.fecha) });
  const shell = new Shell({ vfs, cwdInicial: opciones.cwd ?? 'C:\\CMDQUEST_PRUEBA', politica: opciones.politica });
  return { vfs, shell };
}

/** Ejecuta las líneas y devuelve la salida de la última junto con sus códigos de error. */
export async function ejecutar(shell: Shell, ...lineas: string[]) {
  let salida = new SalidaCapturada();
  let res = await shell.ejecutar('', { salida });
  for (const l of lineas) {
    salida = new SalidaCapturada();
    res = await shell.ejecutar(l, { salida });
  }
  return { ...res, salida };
}

const RAIZ_GOLDEN = fileURLToPath(new URL('../golden/windows/', import.meta.url));

/** Captura real de Windows 11 es-ES, ya en UTF-8 y con saltos `\n`. */
export function golden(ruta: string): string {
  return readFileSync(RAIZ_GOLDEN + ruta, 'utf8');
}

/** Bytes de un fichero del VFS tal como los guardaría Windows (CRLF, UTF-8), en hex. */
export function bytesHex(contenido: string): string {
  return [...new TextEncoder().encode(contenido.replace(/\n/g, '\r\n'))]
    .map((b) => b.toString(16).padStart(2, '0'))
    .join(' ');
}

/** Extrae los bytes de una captura de `bytes/` o de las de volcado hex (`0000\t68 6f ...`). */
export function hexDeVolcado(texto: string): string {
  return texto
    .split('\n')
    .filter((l) => /^[0-9a-f]{4}\t/i.test(l))
    .map((l) => l.split('\t')[1].trim().split(/\s{2,}/)[0])
    .join(' ');
}
