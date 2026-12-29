// Borrado definitivo y reseteo de una cuenta desde el panel del profesor. Todo lo que el alumno tiene
// repartido por Firestore se borra en una sola escritura: o se hace todo o no se hace nada.
// El acceso (Firebase Auth) no se puede borrar desde la web sin Functions: queda en la consola.

import { type Firestore, type WriteBatch, collection, doc, getDocsFromServer, query, serverTimestamp, where, writeBatch } from 'firebase/firestore';

/** Lote que borra todos los datos de juego de una cuenta (sin su ficha). */
async function loteSinDatos(db: Firestore, uid: string): Promise<WriteBatch> {
  // Del servidor: sin conexión falla aquí, en vez de dar listas vacías y dejar el borrado a medias.
  const [intentos, alertas, salidas] = await Promise.all([
    getDocsFromServer(collection(db, 'exams', uid, 'attempts')),
    getDocsFromServer(collection(db, 'alertas')),
    getDocsFromServer(query(collection(db, 'salidas'), where('uid', '==', uid))).then(
      (s) => s.docs,
      (e: unknown) => {
        // Sin las reglas de la vigilancia publicadas no puede haber salidas: que no impida borrar lo demás.
        if ((e as { code?: string }).code === 'permission-denied') return [];
        throw e;
      },
    ),
  ]);
  const lote = writeBatch(db);
  for (const a of intentos.docs) lote.delete(a.ref);
  for (const a of alertas.docs) lote.delete(doc(db, 'alertas', a.id, 'participantes', uid));
  for (const s of salidas) lote.delete(s.ref);
  for (const c of ['exams', 'retosClase', 'leaderboard', 'progress']) lote.delete(doc(db, c, uid));
  return lote;
}

export async function borrarDatosDe(db: Firestore, uid: string): Promise<void> {
  const lote = await loteSinDatos(db, uid);
  lote.delete(doc(db, 'users', uid));
  await lote.commit();
}

/**
 * Deja la cuenta como recién creada: conserva su ficha y su acceso. La nueva fecha de creación avisa a
 * los navegadores del alumno de que lo que guarden de antes ya no vale (`src/game/cuentaNueva.ts`).
 */
export async function resetearDatosDe(db: Firestore, uid: string): Promise<void> {
  const lote = await loteSinDatos(db, uid);
  lote.update(doc(db, 'users', uid), { creadoEn: serverTimestamp() });
  await lote.commit();
}
