// Logros (GDD 5.4). La detección es pura: la pantalla de misión y el Laboratorio le pasan lo que
// ha pasado y reciben los ids conseguidos. Se guardan en el progreso (Firestore o navegador).

import type { HechoLinea } from '../engine';

export type IdLogro =
  | 'primer_comando'
  | 'sin_pistas'
  | 'racha_5'
  | 'escritor'
  | 'cuidado_s'
  | 'domador_bucles'
  | 'perfeccionista'
  | 'cazador'
  | 'agente_caido'
  | 'explorador'
  | 'todos_extras'
  | 'neo'
  | 'primera_alerta'
  | 'defensa_zion'
  | 'sangre_fria'
  | 'siempre_guardia'
  | 'guardian_zion';

export interface Logro {
  id: IdLogro;
  nombre: string;
  descripcion: string;
  /** De la Alerta roja: en el Perfil van en su propia sección. */
  alerta?: true;
}

export const LOGROS: readonly Logro[] = [
  { id: 'primer_comando', nombre: 'Primer comando', descripcion: 'Ejecuta tu primer comando en cualquier terminal.' },
  { id: 'sin_pistas', nombre: 'Sin ayuda', descripcion: 'Completa una misión sin abrir ninguna pista.' },
  { id: 'racha_5', nombre: 'Racha ×5', descripcion: 'Supera 5 retos seguidos a la primera.' },
  { id: 'escritor', nombre: 'Escritor', descripcion: 'Ejecuta sin errores un .bat escrito por ti.' },
  { id: 'cuidado_s', nombre: 'Cuidado con /s', descripcion: 'Responde N cuando rd /s o del *.* te pidan confirmación.' },
  { id: 'domador_bucles', nombre: 'Domador de bucles', descripcion: 'Para un script con Ctrl+C.' },
  { id: 'perfeccionista', nombre: 'Perfeccionista', descripcion: 'Consigue 3 estrellas en una misión.' },
  { id: 'cazador', nombre: 'Cazador de virus', descripcion: 'Completa la misión 6.' },
  { id: 'agente_caido', nombre: 'Agente caído', descripcion: 'Cierra el proceso de un agente con taskkill.' },
  { id: 'explorador', nombre: 'Explorador', descripcion: 'Ejecuta 25 comandos en el Laboratorio.' },
  { id: 'todos_extras', nombre: 'El Elegido', descripcion: 'Consigue la estrella extra de todas las misiones.' },
  { id: 'neo', nombre: 'Neo', descripcion: 'Consigue el rango Neo.' },
  { id: 'primera_alerta', nombre: 'Primera alerta', descripcion: 'Cumple la orden en una alerta roja.', alerta: true },
  { id: 'defensa_zion', nombre: 'Defensa de Zion', descripcion: 'Participa en una alerta en la que la clase salve la nave.', alerta: true },
  { id: 'sangre_fria', nombre: 'Sangre fría', descripcion: 'Cumple la orden de una alerta sin ningún error.', alerta: true },
  { id: 'siempre_guardia', nombre: 'Siempre en guardia', descripcion: 'Cumple la orden de 5 alertas distintas.', alerta: true },
  { id: 'guardian_zion', nombre: 'Guardián de Zion', descripcion: 'Cumple la orden de las 13 alertas.', alerta: true },
];

export const ORDENES_EXPLORADOR = 25;
export const RACHA_LOGRO = 5;

export function logro(id: string): Logro | undefined {
  return LOGROS.find((l) => l.id === id);
}

/** Lo que interesa de una orden ya ejecutada. */
export interface OrdenParaLogros {
  linea: string;
  codigos: readonly string[];
  hechos: readonly HechoLinea[];
}

export interface ContextoOrdenLogros {
  /** Estamos en el Laboratorio; `ordenesLaboratorio` ya cuenta esta orden. */
  laboratorio?: { ordenes: number };
  /** ¿El .bat de esa ruta lo ha escrito o cambiado el alumno? */
  scriptPropio(ruta: string): boolean;
}

const BORRADO = new Set(['rd', 'rmdir', 'del', 'erase']);

/** Logros que da una orden tecleada en un terminal. */
export function logrosDeOrden(o: OrdenParaLogros, ctx: ContextoOrdenLogros): IdLogro[] {
  const r: IdLogro[] = [];
  if (o.linea.trim() !== '') r.push('primer_comando');
  if (o.hechos.some((h) => h.t === 'confirmacion' && !h.si && BORRADO.has(h.orden))) r.push('cuidado_s');
  if (o.hechos.some((h) => h.t === 'interrupcion')) r.push('domador_bucles');
  if (o.hechos.some((h) => h.t === 'proceso' && /^agente/i.test(h.imagen))) r.push('agente_caido');
  if (o.codigos.length === 0 && o.hechos.some((h) => h.t === 'script' && ctx.scriptPropio(h.ruta))) r.push('escritor');
  if (ctx.laboratorio && ctx.laboratorio.ordenes >= ORDENES_EXPLORADOR) r.push('explorador');
  return r;
}

/** Racha de retos superados a la primera: la nueva racha y si da el logro. */
export function rachaTrasReto(racha: number, aLaPrimera: boolean): { racha: number; logros: IdLogro[] } {
  const nueva = aLaPrimera ? racha + 1 : 0;
  return { racha: nueva, logros: nueva >= RACHA_LOGRO ? ['racha_5'] : [] };
}

/** Logros al completar una misión. `pistas`: pistas abiertas en toda la misión. */
export function logrosDeMision(numero: number, pistas: number, estrellas: number): IdLogro[] {
  const r: IdLogro[] = [];
  if (pistas === 0) r.push('sin_pistas');
  if (estrellas === 3) r.push('perfeccionista');
  if (numero === 6) r.push('cazador');
  return r;
}

// ------------------------------------------------------------------ contadores locales

/**
 * Racha y órdenes del Laboratorio. No van a Firestore (GDD 18: estado local por usuario);
 * si el alumno cambia de PC empiezan de cero, y lo que ya consiguió (los logros) no se pierde.
 */
export interface Contadores {
  racha: number;
  laboratorio: number;
  /** Tanque ya ha explicado el rastreo (se cuenta una sola vez). */
  rastreoExplicado?: boolean;
}

const clave = (usuario: string) => `cmdq:${usuario}:contadores`;

export function leerContadores(usuario: string): Contadores {
  try {
    const c = JSON.parse(localStorage.getItem(clave(usuario)) ?? '{}') as Partial<Contadores>;
    return { racha: Number(c.racha) || 0, laboratorio: Number(c.laboratorio) || 0, rastreoExplicado: c.rastreoExplicado === true };
  } catch {
    return { racha: 0, laboratorio: 0 };
  }
}

export function guardarContadores(usuario: string, c: Contadores): void {
  try {
    localStorage.setItem(clave(usuario), JSON.stringify(c));
  } catch {
    // Almacenamiento lleno o bloqueado: los contadores vuelven a cero.
  }
}
