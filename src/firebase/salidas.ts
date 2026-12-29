// Vigilancia en Firestore: `salidas/{uid}_{día}`, un documento por alumno y día con sus salidas dentro.
// Así abrir el panel lee como mucho un documento por alumno. Cada salida son dos escrituras: al
// apuntarla y al volver. Las horas son del servidor, porque los relojes del aula no son fiables.

import {
  type DocumentData,
  type Firestore,
  Timestamp,
  type Unsubscribe,
  collection,
  doc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { DIAS_GUARDADAS, type NuevaSalida, type Salida, ZONAS, type Zona } from '../game/vigilancia';

/** Dónde quedó apuntada una salida abierta, para poder cerrarla. */
export interface RefSalida {
  doc: string;
  id: string;
}

function salidasDesdeDoc(d: DocumentData): Salida[] {
  return Object.entries((d.s ?? {}) as Record<string, DocumentData>).flatMap(([id, x]) => {
    const hora = (x.ini as Timestamp | null | undefined)?.toMillis();
    if (hora === undefined || !ZONAS.includes(x.z as Zona)) return [];
    return [
      {
        uid: String(d.uid),
        id,
        zona: x.z as Zona,
        detalle: String(x.d),
        tipo: x.t === 'foco' ? 'foco' : 'oculta',
        ini: hora - (Number(x.antes) || 0),
        ms: typeof x.ms === 'number' ? x.ms : null,
      } satisfies Salida,
    ];
  });
}

const dosCifras = (n: number) => String(n).padStart(2, '0');

export class ServicioSalidas {
  private readonly db: Firestore;
  constructor(db: Firestore) {
    this.db = db;
  }

  // ---- Alumno

  /** Apunta una salida. `hecho` falla con `permission-denied` si se ha llegado al tope del día. */
  apuntar(uid: string, s: NuevaSalida): { ref: RefSalida; hecho: Promise<void> } {
    const hoy = new Date();
    const dia = `${hoy.getFullYear()}-${dosCifras(hoy.getMonth() + 1)}-${dosCifras(hoy.getDate())}`;
    const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
    const ref = { doc: `${uid}_${dia}`, id };
    const hecho = setDoc(
      doc(this.db, 'salidas', ref.doc),
      {
        uid,
        dia,
        ultima: id,
        actualizado: serverTimestamp(),
        s: { [id]: { z: s.zona, d: s.detalle, t: s.tipo, antes: s.antes, ini: serverTimestamp(), ms: s.ms } },
      },
      { merge: true },
    );
    return { ref, hecho };
  }

  cerrar(ref: RefSalida, ms: number): Promise<void> {
    return updateDoc(doc(this.db, 'salidas', ref.doc), { ultima: ref.id, actualizado: serverTimestamp(), [`s.${ref.id}.ms`]: ms });
  }

  // ---- Profesor

  /**
   * Salidas desde una hora. `desfase`: lo que hay que sumar al reloj de este PC para tener la hora del
   * servidor; solo se sabe cuando llega un cambio en directo.
   */
  escuchar(desde: number, cb: (salidas: Salida[], desfase: number | null) => void, alError: (e: unknown) => void): Unsubscribe {
    let primera = true;
    return onSnapshot(
      query(collection(this.db, 'salidas'), where('actualizado', '>=', Timestamp.fromMillis(desde))),
      (s) => {
        const horas = s.docChanges().flatMap((c) => (c.type === 'removed' ? [] : ((c.doc.data().actualizado as Timestamp | null)?.toMillis() ?? [])));
        const desfase = primera || s.metadata.fromCache || !horas.length ? null : Math.max(...horas) - Date.now();
        if (!s.metadata.fromCache) primera = false;
        cb(s.docs.flatMap((d) => salidasDesdeDoc(d.data())).filter((x) => x.ini >= desde), desfase);
      },
      alError,
    );
  }

  /** Borra las salidas que ya han cumplido su plazo. */
  async borrarAntiguas(): Promise<void> {
    const limite = Timestamp.fromMillis(Date.now() - DIAS_GUARDADAS * 86_400_000);
    const viejas = await getDocs(query(collection(this.db, 'salidas'), where('actualizado', '<', limite), limit(400)));
    if (viejas.empty) return;
    const lote = writeBatch(this.db);
    for (const d of viejas.docs) lote.delete(d.ref);
    await lote.commit();
  }
}
