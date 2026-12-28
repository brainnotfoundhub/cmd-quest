// Red del mapa de misiones, dibujada como un plano de metro: dónde está cada estación, por dónde van
// las vías y qué línea agrupa cada bloque de misiones. Solo ambientación: no cambia reglas.

/** Medidas del plano, en unidades propias. Todo lo demás se coloca en % de estas medidas. */
export const PLANO = { ancho: 1508, alto: 680 };

export type Punto = readonly [x: number, y: number];

export interface Estacion {
  punto: Punto;
  /** Lado en el que va el nombre. */
  nombre: 'abajo' | 'arriba' | 'derecha';
  /** Final del ramal del reto extra. La Prueba no tiene. */
  ramal?: Punto;
}

/** Una por misión, en orden, y La Prueba al final. */
export const ESTACIONES: Estacion[] = [
  { punto: [120, 584], nombre: 'abajo', ramal: [154, 550] },
  { punto: [300, 584], nombre: 'abajo', ramal: [334, 550] },
  { punto: [480, 584], nombre: 'abajo', ramal: [514, 550] },
  { punto: [660, 490], nombre: 'derecha', ramal: [626, 456] },
  { punto: [660, 322], nombre: 'derecha', ramal: [626, 356] },
  { punto: [560, 200], nombre: 'derecha', ramal: [526, 234] },
  { punto: [390, 150], nombre: 'arriba', ramal: [424, 184] },
  { punto: [180, 150], nombre: 'arriba', ramal: [214, 184] },
  { punto: [330, 420], nombre: 'abajo', ramal: [364, 386] },
  { punto: [500, 420], nombre: 'abajo', ramal: [534, 386] },
  { punto: [856, 420], nombre: 'arriba', ramal: [890, 454] },
  { punto: [990, 420], nombre: 'abajo', ramal: [956, 386] },
  { punto: [1130, 280], nombre: 'derecha', ramal: [1096, 246] },
  { punto: [1360, 150], nombre: 'abajo' },
];

/** Curvas de la vía que sale de cada estación (por número de misión) hacia la siguiente. */
const CURVAS: Record<number, Punto[]> = {
  3: [[566, 584]],
  5: [[660, 300]],
  6: [[510, 150]],
  8: [[180, 330], [270, 420]],
  13: [[1260, 150]],
};

/** Vía de la misión `n` a la siguiente. */
export const tramo = (n: number): Punto[] => [ESTACIONES[n - 1].punto, ...(CURVAS[n] ?? []), ESTACIONES[n].punto];

export interface Linea {
  nombre: string;
  /** Primera y última misión. */
  desde: number;
  hasta: number;
  color: string;
}

export const LINEAS: Linea[] = [
  { nombre: 'La consola', desde: 1, hasta: 4, color: '#2ee66b' },
  { nombre: 'Los ficheros', desde: 5, hasta: 8, color: '#35e0cf' },
  { nombre: 'Los scripts', desde: 9, hasta: 12, color: '#c2f24a' },
  { nombre: 'La red', desde: 13, hasta: 14, color: '#ff7b74' },
];

export const lineaDe = (n: number): Linea => LINEAS.find((l) => n >= l.desde && n <= l.hasta) ?? LINEAS[LINEAS.length - 1];

/** Trazado SVG que pasa por los puntos con las esquinas redondeadas. */
export function trazado(puntos: Punto[], radio: number): string {
  let d = `M${puntos[0].join(' ')}`;
  for (let i = 1; i < puntos.length - 1; i++) {
    const p = puntos[i];
    const hacia = (q: Punto) => {
      const largo = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const k = Math.min(radio, largo / 2) / largo;
      return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k].map((v) => Math.round(v * 10) / 10).join(' ');
    };
    d += `L${hacia(puntos[i - 1])}Q${p.join(' ')} ${hacia(puntos[i + 1])}`;
  }
  return `${d}L${puntos[puntos.length - 1].join(' ')}`;
}

/** Vaivén del tren en su tramo (0 a 1), con una parada en cada estación. Ida y vuelta: 9 s. */
export function posicionTren(s: number): number {
  const q = (s / 9) % 1;
  const suave = (v: number) => {
    const u = Math.min(1, Math.max(0, v));
    return u * u * (3 - 2 * u);
  };
  return q < 0.5 ? suave((q - 0.05) / 0.4) : 1 - suave((q - 0.55) / 0.4);
}
