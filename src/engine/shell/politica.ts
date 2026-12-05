// Qué órdenes puede usar el alumno en cada momento (GDD 6.5 y 7.10).

/** Misión en la que se aprende cada orden interna del temario. */
export const MISION_DE_COMANDO: Readonly<Record<string, number>> = {
  help: 1, cls: 1, ver: 1, prompt: 1, date: 1, time: 1, exit: 1,
  dir: 2, cd: 2, chdir: 2,
  md: 3, mkdir: 3, rd: 3, rmdir: 3, tree: 3,
  type: 4, copy: 4, ren: 4, rename: 4, move: 4, del: 4, erase: 4,
  attrib: 6,
  xcopy: 7,
  echo: 8, more: 8, sort: 8, find: 8, systeminfo: 8,
  notepad: 9, rem: 9, pause: 9, // nano no existe en Windows: NO_RECONOCIDO
  '.bat': 9, 'copy con': 9, // ejecutar scripts y crear ficheros con copy con
  set: 10,
  if: 11, goto: 11, errorlevel: 11, '&&': 11, '||': 11, // %errorlevel%, if errorlevel y los operadores
  for: 12, call: 12,
  ipconfig: 13, ping: 13, hostname: 13, whoami: 13, tasklist: 13, taskkill: 13, shutdown: 13,
  findstr: 13, choice: 13, robocopy: 13,
};

/** Existen en Windows pero el simulador no los ofrece (aviso [Aula] FUERA_DE_AULA). */
export const FUERA_DE_AULA = new Set([
  'color', 'title', 'shift', 'else', 'netstat',
  'powershell', 'pwsh', 'cmd', 'chcp', 'where', 'start',
  'timeout', 'pushd', 'popd', 'setlocal', 'endlocal', 'vol', 'label', 'path', 'mode', 'assoc',
  'ftype', 'format', 'diskpart', 'chkdsk', 'reg', 'net', 'sc', 'wmic', 'tracert', 'nslookup', 'arp',
  'route', 'cipher', 'icacls', 'mklink', 'subst', 'fc', 'comp', 'replace', 'doskey', 'break', 'verify',
  'curl', 'tar', 'winget', 'explorer', 'regedit', 'taskmgr', 'msconfig', 'control', 'mstsc', 'runas',
]);

export type EstadoComando = { tipo: 'disponible' } | { tipo: 'noAprendido'; mision: number };

export interface Politica {
  estado(nombre: string): EstadoComando;
}

/** Sin restricciones (Laboratorio libre, Prueba y tests). */
export const POLITICA_LIBRE: Politica = { estado: () => ({ tipo: 'disponible' }) };

/** En una misión: las órdenes de esa misión y de las anteriores. */
export function politicaDeMision(numero: number): Politica {
  return {
    estado(nombre) {
      const m = MISION_DE_COMANDO[nombre.toLowerCase()];
      return m !== undefined && m > numero ? { tipo: 'noAprendido', mision: m } : { tipo: 'disponible' };
    },
  };
}

/**
 * Laboratorio (GDD 13): las órdenes de la misión 1 y las de las misiones completadas.
 * `.bat`, `notepad` y `copy con`, solo con la misión 9 completada.
 */
export function politicaDeLaboratorio(completadas: readonly number[]): Politica {
  const hechas = new Set(completadas);
  return {
    estado(nombre) {
      const m = MISION_DE_COMANDO[nombre.toLowerCase()];
      return m === undefined || m === 1 || hechas.has(m) ? { tipo: 'disponible' } : { tipo: 'noAprendido', mision: m };
    },
  };
}
