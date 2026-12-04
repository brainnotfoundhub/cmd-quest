// Laboratorio (GDD 13): terminal libre. Su disco se guarda en este navegador, por usuario
// (`cmdq:{clave}:lab`), y nunca se sube a la red.

import { type Politica, Shell, type VfsJson, Vfs, deserializarVfs, formatearRuta, rutaAbsoluta, serializarVfs } from '../engine';

export const SEMILLA_LABORATORIO = {
  C: {
    Users: {
      Alumno: {
        Documents: { 'notas.txt': 'Mis primeras notas.\n', Apuntes: { 'tema1.txt': 'La consola de Windows.\n' } },
        Pictures: { 'foto1.jpg': 'JPG', 'foto2.jpg': 'JPG' },
        Desktop: {},
        Downloads: {},
      },
    },
    Scripts: {},
  },
  D: {
    Datos: {
      'nombres.txt': 'Trinity\nMorfeo\nNeo\nNiobe\nSwitch\n',
      'agenda.txt': 'Trinity;Barcelona\nMorfeo;Madrid\nNiobe;MADRID\nLink;Sevilla\n',
      Informes: { 'enero.txt': 'Ventas de enero.\n', 'febrero.txt': 'Ventas de febrero.\n' },
    },
  },
  E: {},
};

export const CWD_LABORATORIO = 'C:\\Users\\Alumno';

export interface EstadoLaboratorio {
  version: 1;
  vfs: VfsJson;
  cwd: string;
}

const clave = (usuario: string) => `cmdq:${usuario}:lab`;

/** Laboratorio guardado o, si no hay (o está roto), uno nuevo. */
export function abrirLaboratorio(usuario: string, politica: Politica): Shell {
  const guardado = leerEstado(usuario);
  if (guardado) {
    const shell = desdeEstado(guardado, politica);
    if (shell) return shell;
  }
  return laboratorioNuevo(politica);
}

export function laboratorioNuevo(politica: Politica): Shell {
  return new Shell({ vfs: new Vfs(SEMILLA_LABORATORIO), cwdInicial: CWD_LABORATORIO, politica });
}

function desdeEstado(e: EstadoLaboratorio, politica: Politica): Shell | null {
  try {
    const vfs = deserializarVfs(e.vfs);
    const cwd = vfs.esCarpeta(rutaAbsoluta(e.cwd)) ? e.cwd : CWD_LABORATORIO;
    return new Shell({ vfs, cwdInicial: cwd, politica });
  } catch {
    return null;
  }
}

function leerEstado(usuario: string): EstadoLaboratorio | null {
  try {
    const t = localStorage.getItem(clave(usuario));
    return t ? (JSON.parse(t) as EstadoLaboratorio) : null;
  } catch {
    return null;
  }
}

export function estadoDe(shell: Shell): EstadoLaboratorio {
  return { version: 1, vfs: serializarVfs(shell.vfs), cwd: formatearRuta(shell.rutaActual()) };
}

/** Guarda el laboratorio. `false` si no cabe en el navegador. */
export function guardarLaboratorio(usuario: string, shell: Shell): boolean {
  try {
    localStorage.setItem(clave(usuario), JSON.stringify(estadoDe(shell)));
    return true;
  } catch {
    return false;
  }
}

export function borrarLaboratorio(usuario: string): void {
  try {
    localStorage.removeItem(clave(usuario));
  } catch {
    // Nada que borrar.
  }
}

/** Importa un laboratorio exportado (JSON). `null` si el fichero no es válido. */
export function importarLaboratorio(texto: string, politica: Politica): Shell | null {
  try {
    const e = JSON.parse(texto) as EstadoLaboratorio;
    if (e?.version !== 1 || !e.vfs || typeof e.cwd !== 'string') return null;
    return desdeEstado(e, politica);
  } catch {
    return null;
  }
}
