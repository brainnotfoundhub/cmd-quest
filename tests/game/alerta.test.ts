import { describe, expect, it } from 'vitest';
import { type Alerta, type Participante, conAlertaSuperada, enMarcha, estadoClase, finDe, logrosDeAlerta, objetivoDe, ordenCuadros, quedan, reloj, xpRetos } from '../../src/game/alerta';

const T = 1_000_000;
const alerta: Alerta = { id: 'a', reto: 'alerta-04', inicio: T, duracion: 180, porcentaje: 70, cerradaEn: null, resumen: null };
const p = (uid: string, entrada: number, hecho: number | null = null, cuenta = true): Participante => ({
  uid, cuenta, entrada: T + entrada * 1000, hechoEn: hecho === null ? null : T + hecho * 1000,
});
const en = (s: number) => T + s * 1000;

describe('tiempo de la alerta', () => {
  it('acaba al agotarse la duración o cuando la termina el profesor', () => {
    expect(finDe(alerta)).toBe(en(180));
    expect(finDe({ ...alerta, cerradaEn: en(60) })).toBe(en(60));
    expect(enMarcha(alerta, en(179))).toBe(true);
    expect(enMarcha(alerta, en(180))).toBe(false);
    expect(reloj(quedan(alerta, en(96)))).toBe('1:24');
    expect(quedan(alerta, en(500))).toBe(0);
  });
});

describe('objetivo de la clase', () => {
  it('redondea hacia arriba', () => {
    expect(objetivoDe(22, 70)).toBe(16);
    expect(objetivoDe(10, 70)).toBe(7);
    expect(objetivoDe(0, 70)).toBe(1);
  });

  it('se salva al llegar al objetivo', () => {
    const clase = Array.from({ length: 10 }, (_, i) => p(`u${i}`, 1, i < 7 ? 40 + i : null));
    expect(estadoClase(alerta, clase, en(45))).toMatchObject({ conectados: 10, objetivo: 7, salvada: false });
    expect(estadoClase(alerta, clase, en(46))).toMatchObject({ superados: 7, salvada: true });
  });

  it('no se decide en los primeros segundos, cuando aún faltan alumnos por conectarse', () => {
    const uno = [p('a', 1, 8)];
    expect(estadoClase(alerta, uno, en(10)).salvada).toBe(false);
    expect(estadoClase(alerta, uno, en(20)).salvada).toBe(true);
    const llegan = [p('a', 1, 8), p('b', 12), p('c', 15)];
    expect(estadoClase(alerta, llegan, en(60)).salvada).toBe(false);
  });

  it('una vez salvada, no la pierde quien se conecta después', () => {
    const clase = [p('a', 1, 30), p('b', 90), p('c', 95)];
    expect(estadoClase(alerta, clase, en(100))).toMatchObject({ conectados: 3, objetivo: 3, superados: 1, salvada: true });
  });

  it('los testers no cuentan, y sin nadie no hay victoria', () => {
    expect(estadoClase(alerta, [p('t', 1, 30, false), p('a', 1)], en(100))).toMatchObject({ conectados: 1, superados: 0, salvada: false });
    expect(estadoClase(alerta, [], en(500)).salvada).toBe(false);
  });
});

describe('premios', () => {
  it('cada reto puntúa una vez y se queda el mejor resultado', () => {
    let r = conAlertaSuperada({ superadas: {} }, 'alerta-01', false);
    expect(xpRetos(r)).toBe(50);
    r = conAlertaSuperada(r, 'alerta-01', true);
    expect(xpRetos(r)).toBe(75);
    expect(conAlertaSuperada(r, 'alerta-01', false)).toBe(r);
    expect(xpRetos(conAlertaSuperada(r, 'alerta-02', false))).toBe(125);
  });

  it('logros', () => {
    const con = (n: number) => ({ superadas: Object.fromEntries(Array.from({ length: n }, (_, i) => [`r${i}`, 50])) });
    expect(logrosDeAlerta(con(1), 2, 13)).toEqual(['primera_alerta']);
    expect(logrosDeAlerta(con(5), 0, 13)).toEqual(['primera_alerta', 'sangre_fria', 'siempre_guardia']);
    expect(logrosDeAlerta(con(13), 1, 13)).toContain('guardian_zion');
  });

  it('los cuadros son una permutación', () => {
    expect([...ordenCuadros(22)].sort((a, b) => a - b)).toEqual(Array.from({ length: 22 }, (_, i) => i));
  });
});
