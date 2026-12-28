// Lo que el navegador guarda de cada cuenta (Laboratorio, racha, última alerta vista) no lo alcanza el
// profesor al resetearla. Por eso se apunta de qué creación de la cuenta es: si la fecha de la ficha ya
// no es la misma, la cuenta se ha reseteado y todo lo local sobra.

const prefijo = (uid: string) => `cmdq:${uid}:`;
const clave = (uid: string) => `${prefijo(uid)}creacion`;

function vaciar(uid: string): void {
  const claves = Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i));
  for (const k of claves) if (k?.startsWith(prefijo(uid))) localStorage.removeItem(k);
}

/**
 * Al entrar en la cuenta (o al resetearla con la sesión abierta): borra lo local si es de antes del
 * reseteo. Un navegador que nunca apuntó la fecha solo se vacía si la cuenta no tiene progreso.
 */
export async function ponerAlDia(uid: string, creacion: number, tieneProgreso: () => Promise<boolean>): Promise<void> {
  try {
    const previa = localStorage.getItem(clave(uid));
    if (previa === String(creacion)) return;
    if (previa !== null || !(await tieneProgreso())) vaciar(uid);
    localStorage.setItem(clave(uid), String(creacion));
  } catch (e) {
    // Sin almacenamiento o sin red: se vuelve a mirar la próxima vez que entre.
    console.warn('Datos locales sin revisar', e);
  }
}
