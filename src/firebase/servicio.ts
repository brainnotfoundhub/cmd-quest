// Acceso a Firebase (GDD 16.5 y 17): sesión, ficha de usuario, configuración global y progreso.

import { type FirebaseApp, deleteApp, initializeApp } from 'firebase/app';
import {
  type Auth,
  type User,
  browserLocalPersistence,
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  setPersistence,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import {
  type Firestore,
  type Unsubscribe,
  arrayUnion,
  collection,
  collectionGroup,
  connectFirestoreEmulator,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  onSnapshot,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { MISIONES } from '../content/missions';
import { type Progreso, xpTotal } from '../game/progreso';
import { type EntradaHistorial, type IntentoPrueba, intentoDesdeDoc } from '../game/prueba';
import { rangoDe } from '../game/rangos';
import { ServicioAlertas } from './alertas';
import { ServicioSalidas } from './salidas';
import { borrarDatosDe, resetearDatosDe } from './borrado';
import type { ConfigFirebase } from './config';
import {
  CONFIG_INICIAL,
  type ConfigGlobal,
  type ProgresoDoc,
  type Rol,
  type UsuarioDoc,
  creacionDe,
  emailDe,
  progresoADoc,
  progresoDesdeDoc,
} from './modelo';

export interface ExamenAlumno {
  notaOficial: number;
  intentos: number;
  mejorNivel: number;
  /** Del más reciente al más antiguo. */
  lista: IntentoPrueba[];
}

export interface FilaRanking {
  uid: string;
  alias: string;
  xp: number;
  rango: string;
  misionesCompletadas: number;
}

function filaRanking(alias: string, p: Progreso, rango: string) {
  return {
    alias,
    xp: xpTotal(p),
    rango,
    misionesCompletadas: Object.values(p.misiones).filter((m) => m.completada).length,
    actualizadoEn: serverTimestamp(),
  };
}

export type ErrorLogin = 'credenciales' | 'red' | 'demasiados' | 'otro';

/** ¿Es un `permission-denied` de Firestore? En una operación propia significa cuenta inactiva (GDD 15.4). */
export function esPermisoDenegado(e: unknown): boolean {
  return typeof e === 'object' && e !== null && (e as { code?: string }).code === 'permission-denied';
}

const numeroDe = (id: string) => MISIONES.find((m) => m.id === id)?.numero ?? 0;


export class ServicioFirebase {
  readonly app: FirebaseApp;
  readonly auth: Auth;
  readonly db: Firestore;
  /** Alerta roja y XP de los retos de clase. */
  readonly alertas: ServicioAlertas;
  /** Vigilancia: salidas de la ventana del juego. */
  readonly salidas: ServicioSalidas;
  private config: ConfigFirebase;

  constructor(config: ConfigFirebase) {
    this.config = config;
    this.app = initializeApp(config);
    this.auth = getAuth(this.app);
    this.db = getFirestore(this.app);
    this.alertas = new ServicioAlertas(this.db);
    this.salidas = new ServicioSalidas(this.db);
    if (import.meta.env.VITE_FIREBASE_EMULADORES === '1') {
      connectAuthEmulator(this.auth, 'http://127.0.0.1:9099', { disableWarnings: true });
      connectFirestoreEmulator(this.db, '127.0.0.1', 8080);
    }
    void setPersistence(this.auth, browserLocalPersistence);
  }

  alCambiarSesion(cb: (u: User | null) => void): Unsubscribe {
    return onAuthStateChanged(this.auth, cb);
  }

  async entrar(usuario: string, contrasena: string): Promise<ErrorLogin | null> {
    try {
      await signInWithEmailAndPassword(this.auth, emailDe(usuario), contrasena);
      return null;
    } catch (e) {
      const code = (e as { code?: string }).code ?? '';
      if (/invalid-credential|wrong-password|user-not-found|invalid-email|user-disabled/.test(code)) return 'credenciales';
      if (/too-many-requests/.test(code)) return 'demasiados';
      if (/network/.test(code)) return 'red';
      console.error(e);
      return 'otro';
    }
  }

  salir(): Promise<void> {
    return signOut(this.auth);
  }

  /**
   * Ficha del usuario. `inactivo` si no existe o las reglas no dejan leerla (cuenta desactivada).
   * `sinArranque` si aún no hay configuración: la base de datos está vacía y esta cuenta puede
   * hacerse profesor inicial.
   */
  async leerUsuario(uid: string): Promise<{ t: 'ok'; usuario: UsuarioDoc } | { t: 'inactivo' } | { t: 'sinArranque' }> {
    try {
      const d = await getDoc(doc(this.db, 'users', uid));
      if (d.exists()) {
        const u = d.data() as UsuarioDoc;
        return u.activo ? { t: 'ok', usuario: u } : { t: 'inactivo' };
      }
    } catch (e) {
      if (!esPermisoDenegado(e)) throw e;
      // Sin documento propio las reglas pueden denegar: decide si falta la puesta en marcha.
    }
    return (await this.hayArranque()) ? { t: 'inactivo' } : { t: 'sinArranque' };
  }

  /** ¿Existe ya config/global? (cualquier sesión puede leerla). */
  private async hayArranque(): Promise<boolean> {
    return (await getDoc(doc(this.db, 'config', 'global'))).exists();
  }

  /** Primera puesta en marcha: esta cuenta pasa a ser el profesor inicial y se crea config/global. */
  async arrancar(uid: string, datos: { usuario: string; nombre: string; apellidos: string; alias: string }): Promise<void> {
    const lote = writeBatch(this.db);
    lote.set(doc(this.db, 'users', uid), {
      ...datos,
      rol: 'profesor',
      activo: true,
      esInicial: true,
      creadoEn: serverTimestamp(),
      creadoPor: uid,
    });
    lote.set(doc(this.db, 'config', 'global'), CONFIG_INICIAL);
    await lote.commit();
  }

  escucharConfig(cb: (c: ConfigGlobal) => void, alError: (e: unknown) => void): Unsubscribe {
    return onSnapshot(
      doc(this.db, 'config', 'global'),
      (s) => cb({ ...CONFIG_INICIAL, ...(s.data() as Partial<ConfigGlobal> | undefined) }),
      alError,
    );
  }

  cambiarConfig(cambio: Partial<ConfigGlobal>): Promise<void> {
    return updateDoc(doc(this.db, 'config', 'global'), cambio);
  }

  /** La propia ficha: si el profesor desactiva la cuenta, el alumno sale al momento (GDD 15.4). */
  escucharUsuario(uid: string, cb: (u: UsuarioDoc | null) => void, alError: (e: unknown) => void): Unsubscribe {
    return onSnapshot(doc(this.db, 'users', uid), (s) => cb((s.data() as UsuarioDoc | undefined) ?? null), alError);
  }

  escucharProgreso(uid: string, cb: (p: Progreso) => void, alError: (e: unknown) => void): Unsubscribe {
    return onSnapshot(
      doc(this.db, 'progress', uid),
      (s) => cb(progresoDesdeDoc(s.data() as Partial<ProgresoDoc> | undefined)),
      alError,
    );
  }

  async tieneProgreso(uid: string): Promise<boolean> {
    return (await getDoc(doc(this.db, 'progress', uid))).exists();
  }

  /** Cambia el progreso de una misión en una transacción (dos PC a la vez no se pisan, GDD 17.1). */
  /** Cambia el progreso en una transacción (dos PC a la vez no se pisan, GDD 17.1). */
  /**
   * `ranking`: alias del alumno para su fila del ranking (GDD 14), que se escribe en la misma
   * transacción. Los profesores no salen en el ranking.
   * `creacion`: la de la cuenta cuando se hizo el cambio. Si desde entonces la han reseteado, el cambio
   * es del progreso antiguo y se descarta.
   */
  async actualizarProgreso(uid: string, creacion: number, cambio: (p: Progreso) => Progreso, ranking?: { alias: string }): Promise<void> {
    const ref = doc(this.db, 'progress', uid);
    await runTransaction(this.db, async (tx) => {
      if (creacionDe((await tx.get(doc(this.db, 'users', uid))).data() as UsuarioDoc | undefined) !== creacion) return;
      const actual = progresoDesdeDoc((await tx.get(ref)).data() as Partial<ProgresoDoc> | undefined);
      const nuevo = cambio(actual);
      const d = progresoADoc(nuevo, rangoDe(nuevo, numeroDe).id);
      tx.set(ref, { ...d, ultimaActividad: serverTimestamp() });
      if (ranking) tx.set(doc(this.db, 'leaderboard', uid), filaRanking(ranking.alias, nuevo, d.rango));
    });
  }

  /** Ranking en tiempo real (GDD 14). Solo si está activo, o para el profesor. */
  escucharRanking(cb: (filas: FilaRanking[]) => void, alError: (e: unknown) => void): Unsubscribe {
    return onSnapshot(
      collection(this.db, 'leaderboard'),
      (s) => cb(s.docs.map((d) => ({ uid: d.id, ...(d.data() as Omit<FilaRanking, 'uid'>) }))),
      alError,
    );
  }

  /** Progreso de todos los alumnos (panel del profesor). */
  async listarProgresos(): Promise<Record<string, { progreso: Progreso; ultimaActividad: number | null }>> {
    const s = await getDocs(collection(this.db, 'progress'));
    const r: Record<string, { progreso: Progreso; ultimaActividad: number | null }> = {};
    for (const d of s.docs) {
      const datos = d.data() as Partial<ProgresoDoc> & { ultimaActividad?: { toMillis?: () => number } };
      r[d.id] = { progreso: progresoDesdeDoc(datos), ultimaActividad: datos.ultimaActividad?.toMillis?.() ?? null };
    }
    return r;
  }

  /**
   * Intentos de la Prueba de todos los alumnos (GDD 12), agrupados por alumno. La nota oficial
   * es la mejor de sus intentos; el alumno no puede leerla.
   */
  async listarExamenes(): Promise<Record<string, ExamenAlumno>> {
    const s = await getDocs(collectionGroup(this.db, 'attempts'));
    const r: Record<string, ExamenAlumno> = {};
    for (const d of s.docs) {
      const uid = d.ref.parent.parent?.id;
      if (!uid) continue;
      const i = intentoDesdeDoc(d.id, d.data());
      const e = (r[uid] ??= { notaOficial: 0, intentos: 0, mejorNivel: 0, lista: [] });
      e.lista.push(i);
      e.intentos++;
      e.notaOficial = Math.max(e.notaOficial, i.nota);
      e.mejorNivel = Math.max(e.mejorNivel, i.nivelAlcanzado);
    }
    for (const e of Object.values(r)) e.lista.sort((a, b) => b.inicio - a.inicio);
    return r;
  }

  /** Empieza un intento de la Prueba (el alumno solo puede crearlo y avanzarlo, no leerlo). */
  crearIntento(uid: string, i: IntentoPrueba): Promise<void> {
    const { id: _, ...datos } = i;
    return setDoc(doc(this.db, 'exams', uid, 'attempts', i.id), datos);
  }

  /** Guarda el avance de un intento; el historial nuevo se añade al que ya había. */
  guardarIntento(uid: string, i: IntentoPrueba, nuevas: EntradaHistorial[]): Promise<void> {
    const { id: _, historial: __, ...datos } = i;
    return updateDoc(doc(this.db, 'exams', uid, 'attempts', i.id), {
      ...datos,
      ...(nuevas.length ? { historial: arrayUnion(...nuevas) } : {}),
    });
  }

  /** Solo los alumnos tienen fila en el ranking: con otro rol, la suya se borra (vuelve con su siguiente avance si vuelve a ser alumno). */
  async cambiarRol(uid: string, rol: Rol): Promise<void> {
    const lote = writeBatch(this.db);
    lote.update(doc(this.db, 'users', uid), { rol });
    if (rol !== 'alumno') lote.delete(doc(this.db, 'leaderboard', uid));
    await lote.commit();
    await this.alertas.ocultar(uid, rol !== 'alumno');
  }

  /**
   * Migrar progreso (GDD 15.3): copia progreso, fila del ranking y Prueba (con sus intentos) de la
   * cuenta antigua a la nueva y desactiva la antigua. Lo que ya tuviera la nueva se sobrescribe.
   */
  async migrarProgreso(viejo: string, nuevo: string, aliasNuevo: string): Promise<void> {
    const lote = writeBatch(this.db);
    const progreso = await getDoc(doc(this.db, 'progress', viejo));
    if (progreso.exists()) {
      const p = progresoDesdeDoc(progreso.data() as Partial<ProgresoDoc>);
      const d = progresoADoc(p, rangoDe(p, numeroDe).id);
      lote.set(doc(this.db, 'progress', nuevo), { ...d, ultimaActividad: serverTimestamp() });
      lote.set(doc(this.db, 'leaderboard', nuevo), filaRanking(aliasNuevo, p, d.rango));
      lote.delete(doc(this.db, 'leaderboard', viejo));
    }
    const examen = await getDoc(doc(this.db, 'exams', viejo));
    if (examen.exists()) lote.set(doc(this.db, 'exams', nuevo), examen.data());
    const intentos = await getDocs(collection(this.db, 'exams', viejo, 'attempts'));
    for (const a of intentos.docs) lote.set(doc(this.db, 'exams', nuevo, 'attempts', a.id), a.data());
    lote.update(doc(this.db, 'users', viejo), { activo: false });
    await lote.commit();
    await this.alertas.migrar(viejo, nuevo, aliasNuevo);
  }

  /** Fichas de todos los usuarios (solo profesores). */
  async listarUsuarios(): Promise<(UsuarioDoc & { uid: string })[]> {
    const s = await getDocs(collection(this.db, 'users'));
    return s.docs.map((d) => ({ uid: d.id, ...(d.data() as UsuarioDoc) })).sort((a, b) => a.usuario.localeCompare(b.usuario));
  }

  /** Al desactivar una cuenta, su fila sale del ranking (vuelve con su siguiente avance). */
  async cambiarActivo(uid: string, activo: boolean): Promise<void> {
    const lote = writeBatch(this.db);
    lote.update(doc(this.db, 'users', uid), { activo });
    if (!activo) lote.delete(doc(this.db, 'leaderboard', uid));
    await lote.commit();
    const rol = activo ? ((await getDoc(doc(this.db, 'users', uid))).data() as UsuarioDoc | undefined)?.rol : null;
    await this.alertas.ocultar(uid, rol !== 'alumno');
  }

  /** Borra para siempre la ficha y los datos de una cuenta. Su acceso sigue en Firebase Auth (`consolaAccesos`). */
  borrarUsuario(uid: string): Promise<void> {
    return borrarDatosDe(this.db, uid);
  }

  /** Deja una cuenta como recién creada: conserva la ficha y la contraseña, y borra todo lo jugado. */
  resetearUsuario(uid: string): Promise<void> {
    return resetearDatosDe(this.db, uid);
  }

  /** Página de la consola de Firebase donde se borran los accesos. */
  get consolaAccesos(): string {
    return `https://console.firebase.google.com/project/${this.config.projectId}/authentication/users`;
  }

  /**
   * Alta de una cuenta sin cerrar la sesión del profesor (GDD 15.2): se crea con una segunda
   * instancia de Firebase y la ficha se escribe con la sesión del profesor.
   */
  async crearCuenta(
    datos: Omit<UsuarioDoc, 'activo' | 'esInicial' | 'creadoEn'> & { contrasena: string },
    creadoPor: string,
  ): Promise<'ok' | 'existe' | 'contrasena' | 'otro'> {
    const secundaria = initializeApp(this.config, `alta-${Date.now()}`);
    try {
      const authSec = getAuth(secundaria);
      if (import.meta.env.VITE_FIREBASE_EMULADORES === '1') connectAuthEmulator(authSec, 'http://127.0.0.1:9099', { disableWarnings: true });
      const cred = await createUserWithEmailAndPassword(authSec, emailDe(datos.usuario), datos.contrasena);
      await signOut(authSec);
      const { contrasena: _, ...ficha } = datos;
      await setDoc(doc(this.db, 'users', cred.user.uid), { ...ficha, activo: true, creadoEn: serverTimestamp(), creadoPor });
      return 'ok';
    } catch (e) {
      const code = (e as { code?: string }).code ?? '';
      if (code.includes('email-already-in-use')) return 'existe';
      if (code.includes('weak-password')) return 'contrasena';
      console.error(e);
      return 'otro';
    } finally {
      await deleteApp(secundaria);
    }
  }
}
