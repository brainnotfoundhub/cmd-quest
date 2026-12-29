// Transparencias para explicar cada misión en clase (panel del profesor → Transparencias).
// Cada misión lleva solo sus transparencias propias: la portada, la lista de órdenes, el repaso y
// «Ahora tú» los añade `presentacionDe` (src/game/transparencias.ts).

export type ColorPieza = 'orden' | 'opcion' | 'ruta' | 'texto';

/** Un trozo de una orden, con su nombre debajo. */
export interface Pieza {
  texto: string;
  color: ColorPieza;
  nombre: string;
  nota?: string;
}

export interface Tarjeta {
  /** Orden o símbolo, en letra de consola. */
  orden?: string;
  titulo: string;
  texto?: string;
}

export type Bloque =
  /**
   * Consola. Cada línea es:
   *  - `$prompt>orden`: lo que se teclea (`$>dir` si el prompt completo no importa).
   *  - Cualquier otra: lo que responde Windows. `«S»` marca lo que teclea el usuario, y `…` un corte.
   * Un test ejecuta las órdenes en el escenario de la misión y comprueba que responde eso.
   */
  | { t: 'consola'; lineas: string[] }
  /** Un .bat abierto en el Bloc de notas. El test lo guarda en la carpeta de la misión. */
  | { t: 'script'; nombre: string; lineas: string[] }
  | { t: 'piezas'; piezas: Pieza[] }
  | { t: 'tarjetas'; tarjetas: Tarjeta[] }
  /** Idea suelta que sale con un clic. */
  | { t: 'nota'; md: string }
  /** Pregunta para la clase: la respuesta sale con un clic. */
  | { t: 'pregunta'; pregunta: string; respuesta: string }
  /** Dos bloques, uno al lado del otro. `reparto`: ancho del primero, de 0 a 1. */
  | { t: 'dos'; izq: Bloque; der: Bloque; reparto?: number }
  | { t: 'rotulo'; titulo: string; bloque: Bloque };

export interface Diapo {
  titulo: string;
  cuerpo: Bloque[];
  /** Qué decir y qué preguntar: solo se ve en el panel, nunca en la pantalla proyectada. */
  notas: string;
  /** Órdenes que hay que ejecutar antes para que las consolas respondan lo que dicen (solo para el test). */
  antes?: string[];
}

export interface Transparencias {
  mision: number;
  /** Frase de la portada: qué van a saber hacer. */
  objetivo: string;
  notasPortada: string;
  diapos: Diapo[];
  /** Una frase por cada entrada de `comandosNuevos` de la misión (lo comprueba un test). */
  ordenes: Record<string, string>;
  /** Título de esa lista, si «Las órdenes de esta misión» no encaja. */
  tituloOrdenes?: string;
  /** Repaso: [situación, qué escribirías]. */
  repaso: [situacion: string, orden: string][];
}

export const consola = (...lineas: string[]): Bloque => ({ t: 'consola', lineas });
export const script = (nombre: string, ...lineas: string[]): Bloque => ({ t: 'script', nombre, lineas });
export const piezas = (...p: [texto: string, color: ColorPieza, nombre: string, nota?: string][]): Bloque => ({
  t: 'piezas',
  piezas: p.map(([texto, color, nombre, nota]) => ({ texto, color, nombre, nota })),
});
export const tarjetas = (...x: [orden: string, titulo: string, texto?: string][]): Bloque => ({
  t: 'tarjetas',
  tarjetas: x.map(([orden, titulo, texto]) => ({ orden: orden || undefined, titulo, texto })),
});
export const nota = (md: string): Bloque => ({ t: 'nota', md });
export const pregunta = (p: string, respuesta: string): Bloque => ({ t: 'pregunta', pregunta: p, respuesta });
export const dos = (izq: Bloque, der: Bloque, reparto?: number): Bloque => ({ t: 'dos', izq, der, reparto });
export const rotulo = (titulo: string, bloque: Bloque): Bloque => ({ t: 'rotulo', titulo, bloque });
export const r = String.raw;
