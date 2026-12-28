// Borrado definitivo de una cuenta desde el panel del profesor. La ficha y todo lo que el alumno
// tiene repartido por Firestore se borran en una sola escritura: o se borra todo o no se borra nada.
// El acceso (Firebase Auth) no se puede borrar desde la web sin Functions: queda en la consola.

import { type Firestore, collection, doc, getDocsFromServer, writeBatch } from 'firebase/firestore';

export async function borrarDatosDe(db: Firestore, uid: string): Promise<void> {
  // Del servidor: sin conexión falla aquí, en vez de dar listas vacías y dejar el borrado a medias.
  const [intentos, alertas] = await Promise.all([
    getDocsFromServer(collection(db, 'exams', uid, 'attempts')),
    getDocsFromServer(collection(db, 'alertas')),
  ]);
  const lote = writeBatch(db);
  for (const a of intentos.docs) lote.delete(a.ref);
  for (const a of alertas.docs) lote.delete(doc(db, 'alertas', a.id, 'participantes', uid));
  for (const c of ['exams', 'retosClase', 'leaderboard', 'progress', 'users']) lote.delete(doc(db, c, uid));
  await lote.commit();
}
