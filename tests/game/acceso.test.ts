import { describe, expect, it } from 'vitest';
import { misionAccesible } from '../../src/game/acceso';
import { progresoVacio } from '../../src/game/progreso';
import { aliasPorDefecto, emailDe, PATRON_USUARIO, progresoADoc, progresoDesdeDoc } from '../../src/firebase/modelo';
import { leerConfig } from '../../src/firebase/config';

describe('acceso a misiones (GDD 17.3)', () => {
  it('bloqueada por el profesor, por la anterior o disponible', () => {
    const p = progresoVacio();
    expect(misionAccesible(1, 0, p)).toBe('profesor');
    expect(misionAccesible(1, 1, p)).toBe('ok');
    expect(misionAccesible(2, 3, p)).toBe('previa');
    p.misiones.m01 = { tutorialHecho: true, retos: {}, completada: true, estrellas: 2 };
    expect(misionAccesible(2, 3, p)).toBe('ok');
    expect(misionAccesible(2, 1, p)).toBe('profesor');
  });
});

describe('modelo de Firestore', () => {
  it('progreso ida y vuelta, con totales', () => {
    const p = progresoVacio();
    p.misiones.m01 = { tutorialHecho: true, retos: { 'm01-r1': { xp: 15, fallos: 0, pistas: 0 }, 'm01-r2': { xp: 10, fallos: 4, pistas: 1 } }, completada: false, estrellas: 0 };
    const d = progresoADoc(p, 'novato');
    expect(d.xpTotal).toBe(25);
    expect(d.misiones.m01).toMatchObject({ erroresTotales: 4, pistasTotales: 1 });
    expect(d.misiones.m01.retos['m01-r2']).toEqual({ xp: 10, errores: 4, pistas: 1 });
    expect(progresoDesdeDoc(d)).toEqual(p);
    expect(progresoDesdeDoc(undefined)).toEqual(progresoVacio());
  });

  it('usuarios, email interno y alias', () => {
    expect(PATRON_USUARIO.test('ana.garcia')).toBe(true);
    expect(PATRON_USUARIO.test('Ana')).toBe(false);
    expect(PATRON_USUARIO.test('ab')).toBe(false);
    expect(emailDe(' Ana.Garcia ')).toBe('ana.garcia@cmdquest.local');
    expect(aliasPorDefecto('Ana', 'García López')).toBe('AnaG');
  });

  it('sin las cuatro variables no hay Firebase (modo local)', () => {
    const env = { VITE_FIREBASE_API_KEY: 'k', VITE_FIREBASE_AUTH_DOMAIN: 'd', VITE_FIREBASE_PROJECT_ID: 'p', VITE_FIREBASE_APP_ID: 'a' };
    expect(leerConfig(env)).toEqual({ apiKey: 'k', authDomain: 'd', projectId: 'p', appId: 'a' });
    expect(leerConfig({ ...env, VITE_FIREBASE_APP_ID: ' ' })).toBeNull();
  });
});
