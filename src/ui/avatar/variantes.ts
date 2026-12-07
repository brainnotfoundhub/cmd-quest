// Avatares del Tutor (cabeza y hombros hechos de código, al estilo Matrix).
// Las siluetas están en un lienzo de 132 × 140 unidades. Se elige en `config.ts` (AVATAR_TUTOR);
// las demás se guardan por si se cambia de idea o se deja elegir a los alumnos.

export type IdAvatar =
  | 'pelo-corto'
  | 'barba'
  | 'melena'
  | 'mono'
  | 'neo'
  | 'morfeo'
  | 'trinity'
  | 'cypher'
  | 'tanque'
  | 'mouse'
  | 'switch'
  | 'apoc';

export interface VarianteAvatar {
  id: IdAvatar;
  nombre: string;
  /** Contorno de la cara. */
  cara: string;
  /** Regiones que van detrás de la cabeza (melena, moño). */
  detras: string[];
  /** Regiones encima de la cara (pelo, barba). */
  pelo: string[];
  /** Altura de los ojos y de la boca. */
  ojos: number;
  boca: number;
  /** Rasgos algo más finos (pestañas, cejas más altas, boca más estrecha). */
  fina: boolean;
  /** Ropa entre el cuello y la cara (cuello alto de un abrigo, chaqueta). */
  ropa?: string[];
  /** Gafas de sol en lugar de ojos. */
  gafas?: 'redondas' | 'finas';
  /** Cascos con micrófono de operador. */
  cascos?: boolean;
  /** Pelo muy claro (casi blanco). */
  claro?: boolean;
}

export const ANCHO_AVATAR = 132;
export const ALTO_AVATAR = 140;

export const CUELLO =
  'M58 98 L58 111 C46 114 24 118 14 128 L10 140 L122 140 L118 128 C108 118 86 114 74 111 L74 98 Z';
const CARA_ANCHA =
  'M66 16 C44 16 35 32 35 52 C35 63 37 71 40 78 C44 89 52 97 66 99 C80 97 88 89 92 78 C95 71 97 63 97 52 C97 32 88 16 66 16 Z';
/** Cuello alto de abrigo, sobre los hombros. */
const ABRIGO =
  'M40 96 C36 104 34 112 30 120 C40 116 50 114 58 114 L66 124 L74 114 C82 114 92 116 102 120 C98 112 96 104 92 96 C88 104 80 110 66 112 C52 110 44 104 40 96 Z';
const CARA_FINA =
  'M66 18 C46 18 37 33 37 52 C37 63 39 71 43 79 C48 89 56 96 66 97 C76 96 84 89 89 79 C93 71 95 63 95 52 C95 33 86 18 66 18 Z';

export const AVATARES: Record<IdAvatar, VarianteAvatar> = {
  'pelo-corto': {
    id: 'pelo-corto',
    nombre: 'Hombre, pelo corto',
    cara: CARA_ANCHA,
    detras: [],
    pelo: ['M34 50 C32 28 44 10 66 10 C88 10 100 26 98 50 C96 42 93 36 88 33 C80 30 70 30 58 29 C48 30 40 36 36 50 Z'],
    ojos: 56,
    boca: 84,
    fina: false,
  },
  barba: {
    id: 'barba',
    nombre: 'Hombre con barba',
    cara: CARA_ANCHA,
    detras: [],
    pelo: [
      'M35 46 C34 26 46 12 66 12 C86 12 98 26 97 46 C94 36 88 30 80 28 C70 30 62 29 52 28 C44 30 38 36 35 46 Z',
      'M36 62 C37 74 40 84 46 92 C52 100 60 104 66 104 C72 104 80 100 86 92 C92 84 95 74 96 62 C93 72 90 80 84 84 C78 80 72 79 66 79 C60 79 54 80 48 84 C42 80 39 72 36 62 Z',
    ],
    ojos: 56,
    boca: 86,
    fina: false,
  },
  melena: {
    id: 'melena',
    nombre: 'Mujer, melena',
    cara: CARA_FINA,
    detras: [
      'M66 8 C38 8 26 28 27 54 C28 76 26 96 20 114 C32 118 44 116 52 110 C46 100 44 88 44 76 L88 76 C88 88 86 100 80 110 C88 116 100 118 112 114 C106 96 104 76 105 54 C106 28 94 8 66 8 Z',
    ],
    pelo: ['M36 52 C34 28 46 12 66 12 C86 12 98 28 96 52 C92 40 84 30 72 27 C66 34 52 40 38 48 Z'],
    ojos: 57,
    boca: 84,
    fina: true,
  },
  mono: {
    id: 'mono',
    nombre: 'Mujer, moño',
    cara: CARA_FINA,
    detras: ['M66 2 C57 2 53 7 53 12 C53 17 58 20 66 20 C74 20 79 17 79 12 C79 7 75 2 66 2 Z'],
    pelo: ['M37 50 C35 28 47 13 66 13 C85 13 97 28 95 50 C92 38 86 30 78 27 C72 26 60 26 54 27 C46 30 40 38 37 50 Z'],
    ojos: 57,
    boca: 84,
    fina: true,
  },
  // Tripulación de la nave: retratos de estilo propio a partir del papel de cada personaje
  // (gafas de sol, cabeza rapada, cascos de operador…), no de ninguna persona real.
  neo: {
    id: 'neo',
    nombre: 'Neo',
    cara: CARA_FINA,
    detras: [],
    pelo: ['M37 46 C35 26 47 13 66 13 C85 13 97 26 95 46 C93 38 90 33 84 30 C76 31 70 27 62 30 C54 27 46 32 41 38 C39 41 38 43 37 46 Z'],
    ropa: [ABRIGO],
    gafas: 'finas',
    ojos: 56,
    boca: 85,
    fina: false,
  },
  morfeo: {
    id: 'morfeo',
    nombre: 'Morfeo',
    cara: CARA_ANCHA,
    detras: [],
    pelo: [],
    ropa: [ABRIGO],
    gafas: 'redondas',
    ojos: 55,
    boca: 86,
    fina: false,
  },
  trinity: {
    id: 'trinity',
    nombre: 'Trinity',
    cara: CARA_FINA,
    detras: ['M66 10 C44 10 33 26 34 50 C35 58 37 64 39 68 L93 68 C95 64 97 58 98 50 C99 26 88 10 66 10 Z'],
    pelo: ['M37 50 C35 26 48 12 66 12 C84 12 97 26 95 50 C94 40 90 31 82 26 C74 23 58 23 50 26 C42 31 38 40 37 50 Z'],
    ropa: [ABRIGO],
    ojos: 57,
    boca: 84,
    fina: true,
  },
  cypher: {
    id: 'cypher',
    nombre: 'Cypher',
    cara: CARA_ANCHA,
    detras: [],
    pelo: [
      'M35 50 C34 40 36 33 40 28 C42 34 42 42 40 52 Z',
      'M97 50 C98 40 96 33 92 28 C90 34 90 42 92 52 Z',
      'M56 80 C60 77 72 77 76 80 C77 86 74 92 70 96 C68 102 64 102 62 96 C58 92 55 86 56 80 Z',
    ],
    gafas: 'finas',
    ojos: 55,
    boca: 85,
    fina: false,
  },
  tanque: {
    id: 'tanque',
    nombre: 'Tanque',
    cara: CARA_ANCHA,
    detras: [],
    pelo: ['M35 48 C33 27 46 13 66 13 C86 13 99 27 97 48 C94 38 88 31 80 29 C72 28 60 28 52 29 C44 31 38 38 35 48 Z'],
    cascos: true,
    ojos: 56,
    boca: 85,
    fina: false,
  },
  mouse: {
    id: 'mouse',
    nombre: 'Mouse',
    cara: CARA_FINA,
    detras: [],
    pelo: [
      'M32 44 C30 22 46 6 66 6 C86 6 102 22 100 44 C96 42 88 40 66 40 C44 40 36 42 32 44 Z',
      'M40 46 C44 42 52 40 58 41 C54 45 50 47 46 50 C44 48 42 47 40 46 Z',
    ],
    ojos: 58,
    boca: 84,
    fina: false,
  },
  switch: {
    id: 'switch',
    nombre: 'Switch',
    cara: CARA_FINA,
    detras: [],
    pelo: ['M37 46 C35 26 48 12 66 12 C84 12 97 26 95 46 C93 38 89 32 83 29 C74 27 58 27 49 29 C43 32 39 38 37 46 Z'],
    claro: true,
    ropa: [ABRIGO],
    ojos: 57,
    boca: 84,
    fina: true,
  },
  apoc: {
    id: 'apoc',
    nombre: 'Apoc',
    cara: CARA_ANCHA,
    detras: ['M66 8 C40 8 28 26 29 50 C30 70 30 86 28 100 C36 102 42 100 46 96 C42 86 40 76 40 66 L92 66 C92 76 90 86 86 96 C90 100 96 102 104 100 C102 86 102 70 103 50 C104 26 92 8 66 8 Z'],
    pelo: ['M35 50 C33 28 46 12 66 12 C86 12 99 28 97 50 C94 40 86 32 76 30 C70 34 60 34 52 31 C44 34 38 42 35 50 Z'],
    ojos: 56,
    boca: 86,
    fina: false,
  },
};


/** Desenfoque de caja (3 pasadas ≈ gaussiano) sobre un canal, en el sitio. */
export function desenfocar(v: Float32Array, ancho: number, alto: number, radio: number): void {
  const r = Math.max(1, Math.round(radio));
  const tmp = new Float32Array(v.length);
  const pasada = (orig: Float32Array, dest: Float32Array, n: number, lineas: number, paso: number, salto: number) => {
    for (let l = 0; l < lineas; l++) {
      const base = l * salto;
      let suma = 0;
      for (let k = -r; k <= r; k++) suma += orig[base + Math.min(n - 1, Math.max(0, k)) * paso];
      for (let i = 0; i < n; i++) {
        dest[base + i * paso] = suma / (2 * r + 1);
        suma += orig[base + Math.min(n - 1, i + r + 1) * paso] - orig[base + Math.max(0, i - r) * paso];
      }
    }
  };
  for (let k = 0; k < 3; k++) {
    pasada(v, tmp, ancho, alto, 1, ancho);
    pasada(tmp, v, alto, ancho, ancho, 1);
  }
}

/** Brillo del borde interior: 1 junto al contorno y 0 en el centro de la región. */
export function bordeInterior(dentro: number, desenfocado: number): number {
  if (dentro < 0.5) return -1;
  return Math.min(1, Math.max(0, (1 - desenfocado) * 2.4));
}
