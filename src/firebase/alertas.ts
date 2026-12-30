// Alerta roja en Firestore: `alertas/{id}` con sus `participantes/{uid}`, y `retosClase/{uid}` con la
// XP de cada alumno. Van en colecciones propias porque `progress` y `leaderboard` los reescriben enteros
// las versiones de la web que no conocen las alertas (main y dev comparten el mismo Firebase).

import {
  type DocumentData,
  type DocumentReference,
  type Firestore,
  type Timestamp,
  type Unsubscribe,
  collection,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { type Alerta, type Participante, type ResumenAlerta, type RetosClase, conAlertaSuperada, estadoClase, finDe, xpRetos } from '../game/alerta';

type Hora = Timestamp | null | undefined;
const ms = (t: Hora) => t?.toMillis() ?? null;

/** `null` mientras el servidor no ha puesto la hora de inicio. */
function alertaDesdeDoc(id: string, d: DocumentData): Alerta | null {
  const inicio = ms(d.inicio as Hora);
  if (inicio === null) return null;
  return {
    id,
    reto: String(d.reto),
    inicio,
    duracion: Number(d.duracion) || 0,
    porcentaje: Number(d.porcentaje) || 0,
    cerradaEn: ms(d.cerradaEn as Hora),
    resumen: (d.resumen as ResumenAlerta | undefined) ?? null,
  };
}

function participantesDesde(docs: readonly { id: string; data(): DocumentData }[]): Participante[] {
  return docs.flatMap((x) => {
    const d = x.data();
    const entrada = ms(d.entrada as Hora);
    return entrada === null ? [] : [{ uid: x.id, cuenta: d.cuenta === true, entrada, hechoEn: ms(d.hechoEn as Hora) }];
  });
}

export interface FilaRetos {
  uid: string;
  alias: string;
  xp: number;
  superadas: number;
}

export class ServicioAlertas {
  private readonly db: Firestore;
  constructor(db: Firestore) {
    this.db = db;
  }

  private ref(id: string) {
    return doc(this.db, 'alertas', id);
  }
  private refParticipante(id: string, uid: string) {
    return doc(this.db, 'alertas', id, 'participantes', uid);
  }

  /** Las `n` últimas alertas, de la más nueva a la más antigua. */
  escuchar(n: number, cb: (a: Alerta[]) => void, alError: (e: unknown) => void): Unsubscribe {
    return onSnapshot(
      query(collection(this.db, 'alertas'), orderBy('inicio', 'desc'), limit(n)),
      (s) => cb(s.docs.flatMap((d) => alertaDesdeDoc(d.id, d.data()) ?? [])),
      alError,
    );
  }

  escucharParticipantes(id: string, cb: (p: Participante[]) => void, alError: (e: unknown) => void): Unsubscribe {
    return onSnapshot(collection(this.db, 'alertas', id, 'participantes'), (s) => cb(participantesDesde(s.docs)), alError);
  }

  // ---- Profesor

  async lanzar(o: { reto: string; duracion: number; porcentaje: number }): Promise<void> {
    await setDoc(doc(collection(this.db, 'alertas')), { ...o, inicio: serverTimestamp(), cerradaEn: null });
  }
  darTiempo(id: string, segundos: number): Promise<void> {
    return updateDoc(this.ref(id), { duracion: increment(segundos) });
  }
  terminar(id: string): Promise<void> {
    return updateDoc(this.ref(id), { cerradaEn: serverTimestamp() });
  }
  /** Guarda el resultado de una alerta acabada, para el historial del panel. */
  async resumir(a: Alerta): Promise<void> {
    const lista = participantesDesde((await getDocs(collection(this.db, 'alertas', a.id, 'participantes'))).docs);
    const { conectados, superados, salvada } = estadoClase(a, lista, Infinity);
    await updateDoc(this.ref(a.id), { resumen: { conectados, superados, salvada } satisfies ResumenAlerta });
  }
  relojProfesor(id: string): Promise<number> {
    return this.medirReloj(this.ref(id), 'latido', (h) => updateDoc(this.ref(id), { latido: h }));
  }

  // ---- Alumno

  /**
   * El aviso ha llegado a este alumno. Devuelve cuánto hay que sumar al reloj de su PC para tener la
   * hora del servidor (los relojes del aula no son fiables). Falla con `permission-denied` si la
   * alerta ya ha terminado.
   */
  async entrar(id: string, uid: string, cuenta: boolean): Promise<number> {
    const ref = this.refParticipante(id, uid);
    const existe = async () => (await getDoc(ref)).exists();
    const revisar = () => this.medirReloj(ref, 'visto', (h) => updateDoc(ref, { visto: h }));
    if (await existe()) return revisar();
    try {
      return await this.medirReloj(ref, 'visto', (h) => setDoc(ref, { cuenta, entrada: serverTimestamp(), hechoEn: null, visto: h }));
    } catch (e) {
      // Otra pestaña del mismo alumno ha entrado a la vez.
      if (await existe()) return revisar();
      throw e;
    }
  }
  cumplir(id: string, uid: string): Promise<void> {
    return updateDoc(this.refParticipante(id, uid), { hechoEn: serverTimestamp() });
  }

  private async medirReloj(ref: DocumentReference, campo: string, escribir: (hora: unknown) => Promise<void>): Promise<number> {
    const antes = Date.now();
    await escribir(serverTimestamp());
    const despues = Date.now();
    const hora = ms((await getDoc(ref)).get(campo) as Hora);
    return hora === null ? 0 : hora - (antes + despues) / 2;
  }

  // ---- XP de retos

  escucharRetos(uid: string, cb: (r: RetosClase) => void, alError: (e: unknown) => void): Unsubscribe {
    return onSnapshot(doc(this.db, 'retosClase', uid), (s) => cb({ superadas: (s.data()?.superadas as Record<string, number> | undefined) ?? {} }), alError);
  }
  escucharRanking(cb: (filas: FilaRetos[]) => void, alError: (e: unknown) => void): Unsubscribe {
    return onSnapshot(
      collection(this.db, 'retosClase'),
      (s) =>
        cb(
          s.docs.flatMap((d) => {
            const x = d.data();
            return x.oculto ? [] : [{ uid: d.id, alias: String(x.alias), xp: Number(x.xp) || 0, superadas: Object.keys(x.superadas ?? {}).length }];
          }),
        ),
      alError,
    );
  }
  /** Apunta un reto cumplido (no baja lo que ya hubiera) y devuelve cómo queda. */
  superar(uid: string, quien: { alias: string; oculto: boolean }, reto: string, salvada: boolean): Promise<RetosClase> {
    const ref = doc(this.db, 'retosClase', uid);
    return runTransaction(this.db, async (tx) => {
      const actual: RetosClase = { superadas: ((await tx.get(ref)).data()?.superadas as Record<string, number> | undefined) ?? {} };
      const nuevo = conAlertaSuperada(actual, reto, salvada);
      tx.set(ref, { ...quien, superadas: nuevo.superadas, xp: xpRetos(nuevo), actualizadoEn: serverTimestamp() });
      return nuevo;
    });
  }

  /**
   * Muestra u oculta a un alumno en el ranking de retos (cambio de rol o cuenta desactivada). Aparte de la
   * operación principal: si las reglas nuevas aún no están publicadas, esa no debe fallar.
   */
  async ocultar(uid: string, oculto: boolean): Promise<void> {
    try {
      const ref = doc(this.db, 'retosClase', uid);
      if ((await getDoc(ref)).exists()) await updateDoc(ref, { oculto });
    } catch (e) {
      console.warn('Ranking de retos sin actualizar', e);
    }
  }
  /** Lleva la XP de retos de una cuenta a otra. */
  async migrar(viejo: string, nuevo: string, alias: string): Promise<void> {
    try {
      const d = await getDoc(doc(this.db, 'retosClase', viejo));
      if (!d.exists()) return;
      await setDoc(doc(this.db, 'retosClase', nuevo), { ...d.data(), alias, oculto: false });
      await updateDoc(doc(this.db, 'retosClase', viejo), { oculto: true });
    } catch (e) {
      console.warn('XP de retos sin migrar', e);
    }
  }
}

/** ¿Ha acabado ya, con margen para las últimas escrituras? */
export const acabadaDelTodo = (a: Alerta, ahora: number) => ahora > finDe(a) + 6000;
