// Alta de usuarios por CSV (GDD 15.1): lectura, validación y vista previa. Sin Firebase.

import { PATRON_USUARIO, type Rol, aliasPorDefecto } from '../firebase/modelo';

export const CABECERA = ['usuario', 'nombre', 'apellidos', 'alias', 'contrasena', 'rol'] as const;

export const PLANTILLA =
  'usuario;nombre;apellidos;alias;contrasena;rol\n' +
  'ana.garcia;Ana;García López;AnaG;Cmd2026!;alumno\n' +
  'luis.perez;Luis;Pérez Ruiz;;Matrix#24;alumno\n';

export interface FilaCsv {
  /** Línea del fichero (desde 1, contando la cabecera). */
  linea: number;
  usuario: string;
  nombre: string;
  apellidos: string;
  alias: string;
  contrasena: string;
  rol: Rol;
  /** Motivos por los que no se puede crear. Vacío: fila válida. */
  errores: string[];
}

export type LecturaCsv = { ok: true; filas: FilaCsv[]; separador: ';' | ',' } | { ok: false; error: string };

/** Separa una línea respetando comillas dobles (`"a;b"` y `""` dentro). */
export function separarLinea(linea: string, sep: string): string[] {
  const campos: string[] = [];
  let actual = '';
  let comillas = false;
  for (let i = 0; i < linea.length; i++) {
    const c = linea[i];
    if (comillas) {
      if (c === '"' && linea[i + 1] === '"') {
        actual += '"';
        i++;
      } else if (c === '"') comillas = false;
      else actual += c;
    } else if (c === '"') comillas = true;
    else if (c === sep) {
      campos.push(actual);
      actual = '';
    } else actual += c;
  }
  campos.push(actual);
  return campos.map((x) => x.trim());
}

/**
 * Lee el CSV y valida cada fila. `existentes`: usuarios y alias que ya hay en la base de datos
 * (en minúsculas para comparar).
 */
export function leerCsv(texto: string, existentes: { usuarios: Set<string>; alias: Set<string> }): LecturaCsv {
  const lineas = texto.replace(/^﻿/, '').replace(/\r\n?/g, '\n').split('\n');
  const primera = lineas[0] ?? '';
  const separador = (primera.split(';').length >= primera.split(',').length ? ';' : ',') as ';' | ',';
  const cabecera = separarLinea(primera, separador).map((c) => c.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''));
  const faltan = CABECERA.filter((c) => c !== 'alias' && c !== 'rol' && !cabecera.includes(c));
  if (faltan.length) return { ok: false, error: `Falta la cabecera o le faltan columnas: ${faltan.join(', ')}.` };
  const col = (nombre: string) => cabecera.indexOf(nombre);

  const filas: FilaCsv[] = [];
  const vistosUsuario = new Map<string, number>();
  const vistosAlias = new Map<string, number>();
  lineas.slice(1).forEach((l, i) => {
    if (l.trim() === '') return;
    const c = separarLinea(l, separador);
    const dato = (nombre: string) => (col(nombre) >= 0 ? (c[col(nombre)] ?? '') : '');
    const errores: string[] = [];
    const usuario = dato('usuario').toLowerCase();
    const nombre = dato('nombre');
    const apellidos = dato('apellidos');
    const rolTexto = dato('rol').toLowerCase() || 'alumno';
    const contrasena = dato('contrasena');
    let alias = dato('alias');

    if (!PATRON_USUARIO.test(usuario)) errores.push('usuario no válido (3 a 20 minúsculas, números, . _ -)');
    if (!nombre) errores.push('falta el nombre');
    if (!apellidos) errores.push('faltan los apellidos');
    if (contrasena.length < 6) errores.push('contraseña de menos de 6 caracteres');
    if (rolTexto !== 'alumno' && rolTexto !== 'profesor') errores.push(`rol "${rolTexto}" no válido`);
    if (existentes.usuarios.has(usuario)) errores.push('ya existe un usuario con ese nombre');
    else if (vistosUsuario.has(usuario)) errores.push(`usuario repetido (línea ${vistosUsuario.get(usuario)})`);

    if (alias) {
      if (alias.length < 2 || alias.length > 16) errores.push('alias de menos de 2 o más de 16 caracteres');
      else if (existentes.alias.has(alias.toLowerCase())) errores.push('ya existe ese alias');
      else if (vistosAlias.has(alias.toLowerCase())) errores.push(`alias repetido (línea ${vistosAlias.get(alias.toLowerCase())})`);
    } else if (nombre) {
      // Alias generado: si está cogido, se le añade un número.
      const base = aliasPorDefecto(nombre, apellidos);
      alias = base;
      for (let n = 2; existentes.alias.has(alias.toLowerCase()) || vistosAlias.has(alias.toLowerCase()); n++) {
        alias = base.slice(0, 16 - String(n).length) + n;
      }
    }

    const linea = i + 2;
    if (!vistosUsuario.has(usuario)) vistosUsuario.set(usuario, linea);
    if (alias && !vistosAlias.has(alias.toLowerCase())) vistosAlias.set(alias.toLowerCase(), linea);
    filas.push({ linea, usuario, nombre, apellidos, alias, contrasena, rol: rolTexto === 'profesor' ? 'profesor' : 'alumno', errores });
  });
  if (!filas.length) return { ok: false, error: 'El fichero no tiene filas de usuarios.' };
  return { ok: true, filas, separador };
}

/** Campo de CSV con comillas si hace falta. */
export function campoCsv(x: string | number): string {
  const s = String(x);
  return /[;",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** Fichero CSV con `;` y BOM (Excel en español lo abre bien). */
export function aCsv(cabecera: string[], filas: (string | number)[][]): string {
  return '﻿' + [cabecera, ...filas].map((f) => f.map(campoCsv).join(';')).join('\r\n') + '\r\n';
}
