// Avatares del Tutor (cabeza y hombros hechos de código, al estilo Matrix).
// Las siluetas están en un lienzo de 132 × 140 unidades. Se elige en `config.ts` (AVATAR_TUTOR);
// las demás se guardan por si se cambia de idea o se deja elegir a los alumnos.

export type IdAvatar = 'pelo-corto' | 'barba' | 'melena' | 'mono';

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
}

export const ANCHO_AVATAR = 132;
export const ALTO_AVATAR = 140;

export const CUELLO =
  'M58 98 L58 111 C46 114 24 118 14 128 L10 140 L122 140 L118 128 C108 118 86 114 74 111 L74 98 Z';
const CARA_ANCHA =
  'M66 16 C44 16 35 32 35 52 C35 63 37 71 40 78 C44 89 52 97 66 99 C80 97 88 89 92 78 C95 71 97 63 97 52 C97 32 88 16 66 16 Z';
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
