// Reglas de Firestore (GDD 17.2) contra el emulador. Se lanzan con `npm run test:reglas`.

import { readFileSync } from 'node:fs';
import {
  type RulesTestEnvironment,
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from '@firebase/rules-unit-testing';
import { type Firestore, Timestamp, arrayUnion, collection, collectionGroup, deleteDoc, doc, getDoc, getDocs, limit, orderBy, query, serverTimestamp, setDoc, updateDoc, writeBatch } from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { borrarDatosDe, resetearDatosDe } from '../../src/firebase/borrado';
import { ServicioSalidas } from '../../src/firebase/salidas';
import { type NuevaSalida, type Salida, TOPE_SALIDAS, VIGILANCIA_INICIAL } from '../../src/game/vigilancia';

let env: RulesTestEnvironment;

const ficha = (usuario: string, rol: 'alumno' | 'profesor' | 'tester', extra: Record<string, unknown> = {}) => ({
  usuario,
  nombre: 'Nombre',
  apellidos: 'Apellido',
  alias: usuario.slice(0, 10),
  rol,
  activo: true,
  ...extra,
});

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-cmdquest',
    firestore: { rules: readFileSync('firebase/firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 },
  });
});

afterAll(async () => {
  await env?.cleanup();
});

beforeEach(async () => {
  await env.clearFirestore();
});

/** Base de datos puesta en marcha: profesor inicial, un alumno activo y uno inactivo. */
async function sembrar() {
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'users/prof'), ficha('prof.marta', 'profesor', { esInicial: true }));
    await setDoc(doc(db, 'users/ana'), ficha('ana.garcia', 'alumno'));
    await setDoc(doc(db, 'users/luis'), ficha('luis.perez', 'alumno', { activo: false }));
    await setDoc(doc(db, 'config/global'), { desbloqueadoHasta: 1, rankingActivo: false });
    await setDoc(doc(db, 'progress/ana'), { misiones: {}, xpTotal: 0, rango: 'novato' });
  });
}

const como = (uid: string) => env.authenticatedContext(uid).firestore();

describe('arranque', () => {
  it('con la base vacía, la primera cuenta se hace profesor inicial y crea config/global', async () => {
    const db = como('nuevo');
    const lote = writeBatch(db);
    lote.set(doc(db, 'users/nuevo'), ficha('prof.rodrigo', 'profesor', { esInicial: true }));
    lote.set(doc(db, 'config/global'), { desbloqueadoHasta: 1, rankingActivo: false });
    await assertSucceeds(lote.commit());
  });

  it('una vez puesta en marcha, nadie más puede hacerse profesor', async () => {
    await sembrar();
    const db = como('intruso');
    await assertFails(setDoc(doc(db, 'users/intruso'), ficha('intruso', 'profesor', { esInicial: true })));
  });

  it('el arranque no vale sin crear config/global a la vez, ni como alumno', async () => {
    const db = como('nuevo');
    await assertFails(setDoc(doc(db, 'users/nuevo'), ficha('prof.rodrigo', 'profesor', { esInicial: true })));
    const lote = writeBatch(db);
    lote.set(doc(db, 'users/nuevo'), ficha('prof.rodrigo', 'alumno', { esInicial: true }));
    lote.set(doc(db, 'config/global'), { desbloqueadoHasta: 13, rankingActivo: false });
    await assertFails(lote.commit());
  });
});

describe('usuarios', () => {
  beforeEach(sembrar);

  it('cada alumno lee su ficha y no la de otros', async () => {
    await assertSucceeds(getDoc(doc(como('ana'), 'users/ana')));
    await assertFails(getDoc(doc(como('ana'), 'users/prof')));
  });

  it('una cuenta inactiva no lee ni su propia ficha (GDD 15.4)', async () => {
    await assertFails(getDoc(doc(como('luis'), 'users/luis')));
    await assertFails(getDoc(doc(como('luis'), 'progress/luis')));
  });

  it('un alumno no puede cambiarse el rol ni crear cuentas', async () => {
    await assertFails(updateDoc(doc(como('ana'), 'users/ana'), { rol: 'profesor' }));
    await assertFails(setDoc(doc(como('ana'), 'users/otro'), ficha('otro.alumno', 'alumno')));
  });

  it('el profesor crea y desactiva alumnos; el usuario debe ser válido', async () => {
    const db = como('prof');
    await assertSucceeds(setDoc(doc(db, 'users/nuevo'), ficha('nuevo.alumno', 'alumno')));
    await assertSucceeds(updateDoc(doc(db, 'users/ana'), { activo: false }));
    await assertFails(setDoc(doc(db, 'users/malo'), ficha('Mal Usuario', 'alumno')));
  });

  it('el profesor da de alta testers y cambia el rol; un tester no se lo cambia', async () => {
    const db = como('prof');
    await assertSucceeds(setDoc(doc(db, 'users/tes'), ficha('tester.uno', 'tester')));
    await assertSucceeds(updateDoc(doc(db, 'users/ana'), { rol: 'tester' }));
    await assertFails(updateDoc(doc(db, 'users/ana'), { rol: 'jefe' }));
    await assertFails(updateDoc(doc(como('ana'), 'users/ana'), { rol: 'alumno' }));
  });

  it('el profesor inicial no se puede desactivar', async () => {
    await assertFails(updateDoc(doc(como('prof'), 'users/prof'), { activo: false }));
  });
});

describe('config y progreso', () => {
  beforeEach(sembrar);

  it('solo el profesor desbloquea misiones, y dentro de 0..13', async () => {
    await assertSucceeds(getDoc(doc(como('ana'), 'config/global')));
    await assertFails(updateDoc(doc(como('ana'), 'config/global'), { desbloqueadoHasta: 12 }));
    await assertSucceeds(updateDoc(doc(como('prof'), 'config/global'), { desbloqueadoHasta: 3 }));
    await assertSucceeds(updateDoc(doc(como('prof'), 'config/global'), { desbloqueadoHasta: 14 })); // La Prueba
    await assertFails(updateDoc(doc(como('prof'), 'config/global'), { desbloqueadoHasta: 15 }));
  });

  it('cada alumno escribe su progreso; no el de otros', async () => {
    const p = { misiones: { m01: { completada: true } }, xpTotal: 85, rango: 'novato' };
    await assertSucceeds(setDoc(doc(como('ana'), 'progress/ana'), p));
    await assertFails(setDoc(doc(como('ana'), 'progress/luis'), p));
    await assertFails(setDoc(doc(como('luis'), 'progress/luis'), p));
    await assertSucceeds(getDoc(doc(como('prof'), 'progress/ana')));
    await assertFails(setDoc(doc(como('ana'), 'progress/ana'), { ...p, trampa: 1 }));
  });

  it('un alumno no lee los exámenes (no ve su nota)', async () => {
    await assertFails(getDoc(doc(como('ana'), 'exams/ana')));
  });
});

describe('ranking', () => {
  beforeEach(sembrar);
  const fila = { alias: 'AnaG', xp: 85, rango: 'novato', misionesCompletadas: 1 };

  it('cada alumno escribe solo su fila, con datos válidos', async () => {
    await assertSucceeds(setDoc(doc(como('ana'), 'leaderboard/ana'), fila));
    await assertFails(setDoc(doc(como('ana'), 'leaderboard/luis'), fila));
    await assertFails(setDoc(doc(como('ana'), 'leaderboard/ana'), { ...fila, nombre: 'Ana García' }));
    await assertFails(setDoc(doc(como('ana'), 'leaderboard/ana'), { ...fila, xp: -1 }));
  });

  it('un tester no tiene fila en el ranking', async () => {
    await assertSucceeds(updateDoc(doc(como('prof'), 'users/ana'), { rol: 'tester' }));
    await assertFails(setDoc(doc(como('ana'), 'leaderboard/ana'), fila));
  });

  it('los alumnos solo lo leen si el profesor lo activa; el profesor siempre', async () => {
    await assertSucceeds(setDoc(doc(como('ana'), 'leaderboard/ana'), fila));
    await assertFails(getDoc(doc(como('ana'), 'leaderboard/ana')));
    await assertSucceeds(getDoc(doc(como('prof'), 'leaderboard/ana')));
    await assertSucceeds(updateDoc(doc(como('prof'), 'config/global'), { rankingActivo: true }));
    await assertSucceeds(getDoc(doc(como('ana'), 'leaderboard/ana')));
    await assertFails(getDoc(doc(como('luis'), 'leaderboard/ana')));
  });

  it('el profesor elige cuántos puestos ven los alumnos (0 = todos, hasta 100)', async () => {
    await assertSucceeds(updateDoc(doc(como('prof'), 'config/global'), { rankingTop: 10 }));
    await assertSucceeds(updateDoc(doc(como('prof'), 'config/global'), { rankingTop: 0 }));
    await assertFails(updateDoc(doc(como('prof'), 'config/global'), { rankingTop: -1 }));
    await assertFails(updateDoc(doc(como('prof'), 'config/global'), { rankingTop: 101 }));
    await assertFails(updateDoc(doc(como('prof'), 'config/global'), { rankingTop: '10' }));
    await assertFails(updateDoc(doc(como('ana'), 'config/global'), { rankingTop: 50 }));
  });
});

describe('retos extra', () => {
  beforeEach(sembrar);

  it('solo el profesor los activa o desactiva, y solo de las misiones 1 a 13', async () => {
    const ref = (uid: string) => doc(como(uid), 'config/global');
    await assertSucceeds(updateDoc(ref('prof'), { extrasDesactivados: [3, 13] }));
    await assertSucceeds(updateDoc(ref('prof'), { extrasDesactivados: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13] }));
    await assertSucceeds(updateDoc(ref('prof'), { extrasDesactivados: [] }));
    await assertFails(updateDoc(ref('prof'), { extrasDesactivados: [14] }));
    await assertFails(updateDoc(ref('prof'), { extrasDesactivados: ['3'] }));
    await assertFails(updateDoc(ref('prof'), { extrasDesactivados: 3 }));
    await assertFails(updateDoc(ref('ana'), { extrasDesactivados: [] }));
  });
});

describe('la Prueba', () => {
  beforeEach(sembrar);
  const intento = {
    inicio: 1,
    fin: null,
    estado: 'en_curso',
    tareaActual: '1.1',
    tareasCompletadas: [],
    nivelAlcanzado: 0,
    puntos: 0,
    nota: 0,
    historial: [],
    reinicios: 0,
  };

  it('el alumno crea y avanza su intento, pero no lo lee', async () => {
    const ref = doc(como('ana'), 'exams/ana/attempts/i1');
    await assertSucceeds(setDoc(ref, intento));
    await assertSucceeds(updateDoc(ref, { tareasCompletadas: ['1.1'], nota: 0.1, historial: arrayUnion({ t: 2, tarea: '1.1', cmd: 'ver', ok: true }) }));
    await assertFails(getDoc(ref));
    await assertFails(setDoc(doc(como('ana'), 'exams/luis/attempts/i1'), intento));
    await assertFails(setDoc(doc(como('ana'), 'exams/ana/attempts/i2'), { ...intento, nota: 11 }));
    await assertFails(setDoc(doc(como('ana'), 'exams/ana'), { notaOficial: 10 }));
    // Las 25 tareas de la Prueba caben; 26 no.
    const tareas = Array.from({ length: 26 }, (_, i) => `t${i}`);
    await assertSucceeds(setDoc(doc(como('ana'), 'exams/ana/attempts/i3'), { ...intento, tareasCompletadas: tareas.slice(0, 25) }));
    await assertFails(setDoc(doc(como('ana'), 'exams/ana/attempts/i4'), { ...intento, tareasCompletadas: tareas }));
  });

  it('un intento terminado ya no se puede cambiar', async () => {
    const ref = doc(como('ana'), 'exams/ana/attempts/i1');
    await assertSucceeds(setDoc(ref, intento));
    await assertSucceeds(updateDoc(ref, { estado: 'finalizado', fin: 5 }));
    await assertFails(updateDoc(ref, { nota: 10 }));
  });

  it('el profesor lee todos los intentos; un alumno no', async () => {
    await assertSucceeds(setDoc(doc(como('ana'), 'exams/ana/attempts/i1'), intento));
    await assertSucceeds(getDocs(collectionGroup(como('prof'), 'attempts')));
    await assertFails(getDocs(collectionGroup(como('ana'), 'attempts')));
  });

  it('el progreso guarda la prueba en curso', async () => {
    const p = { misiones: {}, xpTotal: 0, rango: 'novato', mejorNivelPrueba: 2, pruebaEnCurso: { intento: 'i1', inicio: 1, tareasCompletadas: ['1.1'], reinicios: 0, historial: 1 } };
    await assertSucceeds(setDoc(doc(como('ana'), 'progress/ana'), p));
  });
});

describe('Alerta roja', () => {
  beforeEach(sembrar);
  const alerta = () => ({ reto: 'alerta-04', inicio: serverTimestamp(), duracion: 180, porcentaje: 70, cerradaEn: null });
  const entrar = (cuenta = true) => ({ cuenta, entrada: serverTimestamp(), hechoEn: null });
  const lanzar = () => setDoc(doc(como('prof'), 'alertas/a1'), alerta());
  const mia = (uid = 'ana') => doc(como(uid), `alertas/a1/participantes/${uid}`);

  it('solo la lanza y la cambia el profesor; los alumnos activos la leen', async () => {
    await assertFails(setDoc(doc(como('ana'), 'alertas/a1'), alerta()));
    await assertFails(setDoc(doc(como('prof'), 'alertas/a1'), { ...alerta(), inicio: Timestamp.fromMillis(1) }));
    await assertFails(setDoc(doc(como('prof'), 'alertas/a1'), { ...alerta(), porcentaje: 0 }));
    await assertSucceeds(lanzar());
    await assertSucceeds(getDocs(query(collection(como('ana'), 'alertas'), orderBy('inicio', 'desc'), limit(1))));
    await assertFails(getDocs(collection(como('luis'), 'alertas')));
    await assertFails(updateDoc(doc(como('ana'), 'alertas/a1'), { duracion: 600 }));
    await assertSucceeds(updateDoc(doc(como('prof'), 'alertas/a1'), { duracion: 240 }));
    await assertFails(updateDoc(doc(como('prof'), 'alertas/a1'), { reto: 'alerta-05' }));
  });

  it('cada alumno entra y cumple la orden una vez, con la hora del servidor', async () => {
    await lanzar();
    await assertFails(setDoc(mia(), { ...entrar(), hechoEn: serverTimestamp() }));
    await assertFails(setDoc(mia(), entrar(false)));
    await assertFails(setDoc(doc(como('ana'), 'alertas/a1/participantes/prof'), entrar()));
    await assertFails(setDoc(mia('prof'), entrar(false)));
    await assertSucceeds(setDoc(mia(), entrar()));
    await assertFails(updateDoc(mia(), { hechoEn: Timestamp.fromMillis(1) }));
    await assertFails(updateDoc(mia(), { cuenta: false }));
    await assertSucceeds(updateDoc(mia(), { visto: serverTimestamp() }));
    await assertSucceeds(updateDoc(mia(), { hechoEn: serverTimestamp() }));
    await assertFails(updateDoc(mia(), { hechoEn: serverTimestamp() }));
    await assertFails(updateDoc(mia(), { hechoEn: null }));
    await assertSucceeds(getDocs(collection(como('prof'), 'alertas/a1/participantes')));
    await assertSucceeds(getDocs(collection(como('ana'), 'alertas/a1/participantes')));
  });

  it('un tester participa sin contar para la clase', async () => {
    await updateDoc(doc(como('prof'), 'users/ana'), { rol: 'tester' });
    await lanzar();
    await assertFails(setDoc(mia(), entrar(true)));
    await assertSucceeds(setDoc(mia(), entrar(false)));
  });

  it('terminada o pasada de tiempo, ya no se puede entrar ni cumplir la orden', async () => {
    await lanzar();
    await assertSucceeds(setDoc(mia(), entrar()));
    await assertSucceeds(updateDoc(doc(como('prof'), 'alertas/a1'), { cerradaEn: serverTimestamp() }));
    await assertFails(updateDoc(mia(), { hechoEn: serverTimestamp() }));
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'alertas/a1'), { ...alerta(), inicio: Timestamp.fromMillis(Date.now() - 200_000) });
    });
    await assertFails(updateDoc(mia(), { hechoEn: serverTimestamp() }));
  });

  it('la XP de retos va en su documento, propio y con un máximo por reto', async () => {
    const fila = { alias: 'AnaG', xp: 125, superadas: { 'alerta-01': 75, 'alerta-02': 50 }, oculto: false };
    const ref = (uid: string) => doc(como(uid), 'retosClase/ana');
    await assertSucceeds(setDoc(ref('ana'), fila));
    await assertFails(setDoc(ref('ana'), { ...fila, xp: 151 }));
    await assertFails(setDoc(ref('ana'), { ...fila, oculto: true }));
    await assertFails(setDoc(doc(como('ana'), 'retosClase/prof'), fila));
    await assertSucceeds(getDoc(ref('ana')));
    await assertFails(getDocs(collection(como('ana'), 'retosClase')));
    await assertSucceeds(updateDoc(doc(como('prof'), 'config/global'), { rankingActivo: true }));
    await assertSucceeds(getDocs(collection(como('ana'), 'retosClase')));
    await assertSucceeds(updateDoc(ref('prof'), { oculto: true }));
  });
});

describe('borrar cuentas', () => {
  beforeEach(sembrar);
  const rutas = (uid: string) => [
    `users/${uid}`,
    `progress/${uid}`,
    `leaderboard/${uid}`,
    `retosClase/${uid}`,
    `exams/${uid}`,
    `exams/${uid}/attempts/i1`,
    `exams/${uid}/attempts/i2`,
    `alertas/a1/participantes/${uid}`,
    `alertas/a2/participantes/${uid}`,
  ];
  const borrar = (como_: string, uid: string) => borrarDatosDe(como(como_) as unknown as Firestore, uid);
  /** Cuáles de sus documentos existen. */
  const quedan = async (uid: string) => {
    const r: string[] = [];
    await env.withSecurityRulesDisabled(async (ctx) => {
      for (const p of rutas(uid)) if ((await getDoc(doc(ctx.firestore(), p))).exists()) r.push(p);
    });
    return r;
  };
  beforeEach(async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      await setDoc(doc(db, 'users/prof2'), ficha('prof.dos', 'profesor'));
      for (const a of ['a1', 'a2']) await setDoc(doc(db, `alertas/${a}`), { reto: 'alerta-01' });
      for (const uid of ['ana', 'luis']) for (const p of rutas(uid).slice(1)) await setDoc(doc(db, p), { x: 1 });
    });
  });

  it('el profesor borra la cuenta con todos sus datos, sin tocar los de otros', async () => {
    await borrar('prof', 'ana');
    expect(await quedan('ana')).toEqual([]);
    expect(await quedan('luis')).toEqual(rutas('luis'));
    // Quien tuviera la sesión abierta ya no puede volver a escribir.
    await assertFails(setDoc(doc(como('ana'), 'progress/ana'), { misiones: {}, xpTotal: 0, rango: 'novato' }));
  });

  it('el profesor resetea una cuenta: solo queda la ficha, con fecha nueva', async () => {
    const resetear = (como_: string, uid: string) => resetearDatosDe(como(como_) as unknown as Firestore, uid);
    await resetear('prof', 'ana');
    expect(await quedan('ana')).toEqual(['users/ana']);
    expect(await quedan('luis')).toEqual(rutas('luis'));
    const { creadoEn, ...resto } = (await getDoc(doc(como('ana'), 'users/ana'))).data()!;
    expect(creadoEn).toBeInstanceOf(Timestamp);
    expect(resto).toEqual(ficha(resto.usuario, 'alumno'));
    // Puede volver a empezar; la del profesor inicial también se puede resetear, y un alumno no resetea nada.
    await assertSucceeds(setDoc(doc(como('ana'), 'progress/ana'), { misiones: {}, xpTotal: 0, rango: 'novato' }));
    await resetear('prof', 'prof');
    await assertFails(resetear('ana', 'ana'));
  });

  it('una cuenta sin datos o desactivada también se borra', async () => {
    await borrar('prof', 'prof2');
    await borrar('prof', 'luis');
    expect(await quedan('prof2')).toEqual([]);
    expect(await quedan('luis')).toEqual([]);
  });

  it('nadie se borra a sí mismo ni al profesor inicial, y un alumno no borra a nadie', async () => {
    await assertFails(deleteDoc(doc(como('prof'), 'users/prof')));
    await assertFails(deleteDoc(doc(como('prof2'), 'users/prof2')));
    await assertFails(deleteDoc(doc(como('prof2'), 'users/prof')));
    await assertFails(deleteDoc(doc(como('ana'), 'users/luis')));
    await assertFails(deleteDoc(doc(como('ana'), 'users/ana')));
  });

  it('si no se permite borrar la ficha, no se borra nada', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await updateDoc(doc(ctx.firestore(), 'users/ana'), { esInicial: true });
    });
    await assertFails(borrar('prof', 'ana'));
    expect(await quedan('ana')).toEqual(rutas('ana'));
  });
});

describe('vigilancia', () => {
  beforeEach(sembrar);
  const servicio = (uid: string) => new ServicioSalidas(como(uid) as unknown as Firestore);
  const salida: NuevaSalida = { zona: 'mision', detalle: 'Misión 4', tipo: 'oculta', antes: 3000, ms: null };
  const leer = (uid: string, desde = 0) =>
    new Promise<Salida[]>((ok, mal) => {
      const quitar = servicio(uid).escuchar(desde, (s) => (ok(s), setTimeout(() => quitar())), mal);
    });

  it('el alumno apunta sus salidas y las cierra una sola vez; solo el profesor las lee', async () => {
    const ana = servicio('ana');
    const a = ana.apuntar('ana', salida);
    await assertSucceeds(a.hecho);
    await assertSucceeds(ana.apuntar('ana', { ...salida, zona: 'prueba', antes: 9000, ms: 9000 }).hecho);
    await assertSucceeds(ana.cerrar(a.ref, 12_000));
    await assertFails(ana.cerrar(a.ref, 1));
    const l = await leer('prof');
    expect(l.map((s) => [s.uid, s.zona, s.ms]).sort()).toEqual([
      ['ana', 'mision', 12_000],
      ['ana', 'prueba', 9000],
    ]);
    // La hora es la del servidor menos lo que ya llevaba fuera.
    expect(Math.abs(l.find((s) => s.zona === 'mision')!.ini - (Date.now() - 3000))).toBeLessThan(5000);
    await assertFails(leer('ana'));
    await assertFails(deleteDoc(doc(como('ana'), 'salidas', a.ref.doc)));
  });

  it('nadie apunta salidas de otro, ni un profesor, ni una cuenta inactiva; un tester sí', async () => {
    await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), 'users/tes'), ficha('tester.uno', 'tester')));
    await assertFails(servicio('ana').apuntar('prof', salida).hecho);
    await assertFails(servicio('prof').apuntar('prof', salida).hecho);
    await assertFails(servicio('luis').apuntar('luis', salida).hecho);
    await assertSucceeds(servicio('tes').apuntar('tes', salida).hecho);
  });

  it('no se pueden borrar ni retocar las ya apuntadas, ni inventar la hora', async () => {
    const { ref, hecho } = servicio('ana').apuntar('ana', salida);
    await hecho;
    const d = doc(como('ana'), 'salidas', ref.doc);
    const base = { ultima: ref.id, actualizado: serverTimestamp() };
    await assertFails(updateDoc(d, { ...base, s: {} }));
    await assertFails(updateDoc(d, { ...base, [`s.${ref.id}.z`]: 'extra' }));
    await assertFails(updateDoc(d, { ...base, [`s.${ref.id}.ms`]: -1 }));
    const x = { z: 'mision', d: 'Misión 4', t: 'foco', antes: 0, ms: null };
    await assertFails(updateDoc(d, { ...base, ultima: 'x', 's.x': { ...x, ini: Timestamp.fromMillis(0) } }));
    await assertFails(updateDoc(d, { ...base, 's.x': { ...x, ini: serverTimestamp() } }));
    await assertSucceeds(updateDoc(d, { ...base, ultima: 'x', 's.x': { ...x, ini: serverTimestamp() } }));
  });

  it('hay un tope de salidas al día, pero la última se puede cerrar', async () => {
    const ana = servicio('ana');
    const { ref, hecho } = ana.apuntar('ana', salida);
    await hecho;
    await env.withSecurityRulesDisabled(async (ctx) => {
      const muchas = Object.fromEntries(Array.from({ length: TOPE_SALIDAS - 1 }, (_, i) => [`s.x${i}`, { ms: 1 }]));
      await updateDoc(doc(ctx.firestore(), 'salidas', ref.doc), muchas);
    });
    await assertFails(ana.apuntar('ana', salida).hecho);
    await assertSucceeds(ana.cerrar(ref, 5000));
  });

  it('el panel borra solo las de hace más de 30 días', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      const hace = (dias: number) => Timestamp.fromMillis(Date.now() - dias * 86_400_000);
      await setDoc(doc(ctx.firestore(), 'salidas/ana_vieja'), { uid: 'ana', actualizado: hace(31), s: {} });
      await setDoc(doc(ctx.firestore(), 'salidas/ana_nueva'), { uid: 'ana', actualizado: hace(29), s: {} });
    });
    await servicio('prof').borrarAntiguas();
    expect((await getDocs(collection(como('prof'), 'salidas'))).docs.map((d) => d.id)).toEqual(['ana_nueva']);
  });

  it('al borrar una cuenta se van sus salidas y no las de otros', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      for (const id of ['ana_1', 'ana_2', 'luis_1']) await setDoc(doc(ctx.firestore(), 'salidas', id), { uid: id.split('_')[0] });
    });
    await borrarDatosDe(como('prof') as unknown as Firestore, 'ana');
    expect((await getDocs(collection(como('prof'), 'salidas'))).docs.map((d) => d.id)).toEqual(['luis_1']);
  });

  it('solo el profesor cambia los ajustes, y tienen que ser válidos', async () => {
    const cambiar = (uid: string, vigilancia: unknown) => updateDoc(doc(como(uid), 'config/global'), { vigilancia });
    await assertSucceeds(cambiar('prof', { ...VIGILANCIA_INICIAL, activa: true, zonas: ['prueba'] }));
    await assertFails(cambiar('ana', VIGILANCIA_INICIAL));
    await assertFails(cambiar('prof', { ...VIGILANCIA_INICIAL, zonas: ['otra'] }));
    await assertFails(cambiar('prof', { ...VIGILANCIA_INICIAL, segundos: 0 }));
  });
});
