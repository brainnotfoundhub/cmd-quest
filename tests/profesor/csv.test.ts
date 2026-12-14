import { describe, expect, it } from 'vitest';
import { PLANTILLA, aCsv, leerCsv, separarLinea } from '../../src/profesor/csv';

const vacio = { usuarios: new Set<string>(), alias: new Set<string>() };

describe('CSV de usuarios (GDD 15.1)', () => {
  it('lee la plantilla y genera el alias que falta', () => {
    const r = leerCsv(PLANTILLA, vacio);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.separador).toBe(';');
    expect(r.filas.map((f) => [f.usuario, f.alias, f.rol, f.errores])).toEqual([
      ['ana.garcia', 'AnaG', 'alumno', []],
      ['luis.perez', 'LuisP', 'alumno', []],
    ]);
  });

  it('BOM, comas, CRLF, comillas y cabecera con tilde', () => {
    const r = leerCsv('﻿Usuario,Nombre,Apellidos,Contraseña,Rol\r\nmarta.s,"Marta","Sanz, Vera",ClaveSegura1,PROFESOR\r\n', vacio);
    expect(r.ok && r.separador).toBe(',');
    if (!r.ok) return;
    expect(r.filas[0]).toMatchObject({ usuario: 'marta.s', apellidos: 'Sanz, Vera', rol: 'profesor', alias: 'MartaS', errores: [] });
  });

  it('acepta el rol tester', () => {
    const r = leerCsv('usuario;nombre;apellidos;contrasena;rol\nprueba.t;Prueba;Tester;secreto;Tester\n', vacio);
    if (!r.ok) throw new Error(r.error);
    expect(r.filas[0]).toMatchObject({ rol: 'tester', errores: [] });
  });

  it('marca filas inválidas con su motivo', () => {
    const csv = [
      'usuario;nombre;apellidos;alias;contrasena;rol',
      'Ana Garcia;Ana;García;;123456;alumno',
      'luis;Luis;;;123;jefe',
      'eva.l;Eva;López;X;secreto;',
      'eva.l;Eva;López;EvaL2;secreto;',
      'ya.esta;Ya;Está;;secreto;',
      'nuevo;Neo;Anderson;Ocupado;secreto;',
    ].join('\n');
    const r = leerCsv(csv, { usuarios: new Set(['ya.esta']), alias: new Set(['ocupado']) });
    if (!r.ok) throw new Error(r.error);
    const e = r.filas.map((f) => f.errores.join(' | '));
    expect(e[0]).toContain('usuario no válido');
    expect(e[1]).toContain('faltan los apellidos');
    expect(e[1]).toContain('contraseña de menos de 6');
    expect(e[1]).toContain('rol "jefe" no válido');
    expect(e[2]).toContain('alias de menos de 2');
    expect(e[3]).toContain('usuario repetido (línea 4)');
    expect(e[4]).toContain('ya existe un usuario');
    expect(e[5]).toContain('ya existe ese alias');
  });

  it('alias generado que choca: se numera', () => {
    const r = leerCsv('usuario;nombre;apellidos;contrasena\nana.g;Ana;García;secreto\nana.gil;Ana;Gil;secreto\n', { usuarios: new Set(), alias: new Set(['anag']) });
    if (!r.ok) throw new Error(r.error);
    expect(r.filas.map((f) => f.alias)).toEqual(['AnaG2', 'AnaG3']);
  });

  it('sin cabecera o sin filas', () => {
    expect(leerCsv('ana;Ana;García', vacio)).toMatchObject({ ok: false });
    expect(leerCsv('usuario;nombre;apellidos;contrasena\n\n', vacio)).toMatchObject({ ok: false });
  });

  it('separa con comillas y exporta con BOM', () => {
    expect(separarLinea('a;"b;c";"d ""e"""', ';')).toEqual(['a', 'b;c', 'd "e"']);
    expect(aCsv(['x', 'y'], [['1', 'a;b']])).toBe('﻿x;y\r\n1;"a;b"\r\n');
  });
});
