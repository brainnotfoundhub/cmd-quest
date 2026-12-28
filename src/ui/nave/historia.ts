// Estilo «La nave»: escenas muy cortas de la tripulación al empezar y al terminar cada misión.
// Pocas líneas a propósito: es ambientación, no lectura obligatoria (Espacio o Intro las pasan).

import type { IdAvatar } from '../avatar/personajes';

export type IdPersonaje = 'morfeo' | 'tanque' | 'trinity' | 'switch' | 'apoc' | 'mouse' | 'cypher';

export const PERSONAJES: Record<IdPersonaje, { nombre: string; avatar: IdAvatar }> = {
  morfeo: { nombre: 'Morfeo', avatar: 'morfeo' },
  tanque: { nombre: 'Tanque', avatar: 'tanque' },
  trinity: { nombre: 'Trinity', avatar: 'trinity' },
  switch: { nombre: 'Switch', avatar: 'switch' },
  apoc: { nombre: 'Apoc', avatar: 'apoc' },
  mouse: { nombre: 'Mouse', avatar: 'mouse' },
  cypher: { nombre: 'Cypher', avatar: 'cypher' },
};

export interface Linea {
  quien: IdPersonaje;
  texto: string;
}

export interface Escena {
  inicio: Linea[];
  fin: Linea[];
}

export const HISTORIA: Record<number, Escena> = {
  1: {
    inicio: [
      { quien: 'morfeo', texto: 'Despierta, Neo… Matrix te tiene. Sigue al conejo blanco: te llevará hasta la consola, tu arma aquí dentro.' },
      { quien: 'tanque', texto: 'Soy Tanque, tu operador. Yo te enseño a hablar con el sistema.' },
    ],
    fin: [{ quien: 'morfeo', texto: 'Has despertado. Ahora aprende a moverte.' }],
  },
  2: {
    inicio: [{ quien: 'tanque', texto: 'En Matrix nadie te dice dónde estás. Aprende a leer las rutas o te perderás.' }],
    fin: [{ quien: 'tanque', texto: 'Ya no te pierdes. Bien hecho.' }],
  },
  3: {
    inicio: [{ quien: 'switch', texto: 'Necesitamos un refugio dentro del sistema. Constrúyelo carpeta a carpeta.' }],
    fin: [{ quien: 'switch', texto: 'Mejor de lo que esperaba, novato.' }],
  },
  4: {
    inicio: [{ quien: 'apoc', texto: 'Hemos interceptado ficheros de los agentes. Léelos, cópialos y no dejes rastro.' }],
    fin: [{ quien: 'apoc', texto: 'Limpio. Ni un rastro.' }],
  },
  5: {
    inicio: [{ quien: 'mouse', texto: '¿Uno a uno? ¡Ni hablar! Con un asterisco mueves cien ficheros de golpe.' }],
    fin: [{ quien: 'mouse', texto: '¿A que es lo mejor del mundo?' }],
  },
  6: {
    inicio: [{ quien: 'trinity', texto: 'Mi pendrive está infectado y el antivirus no puede con él. Te necesito en la consola.' }],
    fin: [{ quien: 'trinity', texto: 'Gracias. Te debo una.' }],
  },
  7: {
    inicio: [{ quien: 'morfeo', texto: 'Un buen operador nunca trabaja sin copia. Salva el proyecto antes de que lleguen.' }],
    fin: [{ quien: 'morfeo', texto: 'Ahora, si caemos, nada se pierde.' }],
  },
  8: {
    inicio: [{ quien: 'tanque', texto: 'La salida de una orden puede ser la entrada de otra. Filtra solo lo que importa.' }],
    fin: [{ quien: 'tanque', texto: 'Eso es: menos ruido, más señal.' }],
  },
  9: {
    inicio: [{ quien: 'tanque', texto: 'Hasta ahora tecleabas tú. Hoy la máquina trabajará por ti: tu primer .bat.' }],
    fin: [{ quien: 'mouse', texto: '¡Has programado! Bienvenido al club.' }],
  },
  10: {
    inicio: [{ quien: 'switch', texto: 'Un script que sirve para todo vale el doble. Dale parámetros.' }],
    fin: [{ quien: 'switch', texto: 'Ahora sí. Uno para todos.' }],
  },
  11: {
    inicio: [{ quien: 'cypher', texto: 'A veces me pregunto si elegimos bien... Tu script, al menos, sabrá decidir.' }],
    fin: [{ quien: 'cypher', texto: 'Ojalá todo fuera tan fácil como un if.' }],
  },
  12: {
    inicio: [{ quien: 'apoc', texto: 'Cientos de ficheros y poco tiempo. Que lo repita el bucle por ti.' }],
    fin: [{ quien: 'apoc', texto: 'Ni una gota de sudor. Así se hace.' }],
  },
  13: {
    inicio: [{ quien: 'tanque', texto: 'Alguien se ha conectado a la red de la nave sin permiso. Encuéntralo.' }],
    fin: [{ quien: 'tanque', texto: 'La conexión venía del puesto de Cypher... Morfeo tiene que saberlo.' }],
  },
};

/** Tanque explica el rastreo antes de los retos de una misión que lo tiene. */
export const LINEAS_RASTREO: Linea[] = [
  {
    quien: 'tanque',
    texto: 'Cuidado: ahora los agentes escuchan. Cada fallo sube el **rastreo** y la pantalla se pone naranja. Cada reto superado lo baja.',
  },
  { quien: 'tanque', texto: 'Si te localizan, te saco y repites ese reto. No hay reloj: piensa con calma antes de pulsar Enter.' },
];

/** Tanque, cuando el rastreo llega al máximo. */
export const LINEA_LOCALIZADO: Linea = {
  quien: 'tanque',
  texto: '¡Te han localizado! Te he sacado a tiempo. Este reto empieza de nuevo y ya no hay rastro de ti. Los retos superados siguen siendo tuyos.',
};

/** Morfeo antes de La Prueba. */
export const LINEA_PRUEBA: Linea = {
  quien: 'morfeo',
  texto: 'Ha llegado la hora. Ahí dentro nadie puede ayudarte: solo tú y la consola.',
};
