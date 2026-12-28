// La ciudad que se ve bajo el plano de metro, desde arriba. Los tejados se separan del suelo según
// el punto de vista, que se desplaza muy despacio: así los edificios tienen volumen.

import { PLANO, type Punto } from './redMetro';

/** Lado de una manzana con su calle, en unidades del plano. */
const MANZANA = 76;
/** Desplazamiento máximo del punto de vista. */
const VAIVEN = 170;
/** Segundos que tarda la ciudad en ir y volver cuando el ratón no está encima. */
const PERIODO = 70;

const PALETA = [
  [2, 13, 7],
  [4, 38, 20],
  [9, 88, 45],
  [28, 176, 88],
  [104, 246, 148],
  [226, 255, 236],
];

function tono(t: number, opacidad = 1): string {
  const v = Math.min(5, Math.max(0, t));
  const i = Math.min(4, Math.floor(v));
  const c = PALETA[i].map((a, k) => Math.round(a + (PALETA[i + 1][k] - a) * (v - i)));
  return `rgba(${c.join(',')},${opacidad})`;
}

/** Número repetible entre 0 y 1: la ciudad es siempre la misma. */
const azar = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

interface Edificio {
  x: number;
  y: number;
  ancho: number;
  fondo: number;
  altura: number;
  /** Colores de las cuatro caras, el tejado, su borde y la caseta. Dependen de la luz. */
  colores: string[];
}

/** Río que cruza la esquina inferior derecha. */
const enRio = (x: number, y: number) => x > 660 && Math.abs(y - (640 - (x - 700) * 0.42)) < 70;

function levantar(): Edificio[] {
  const r: Edificio[] = [];
  const poner = (x: number, y: number, ancho: number, fondo: number) => {
    const a = azar(x * 1.3 + y * 2.7);
    r.push({ x, y, ancho, fondo, altura: 0.03 + a * a * 0.2, colores: [] });
  };
  // La rejilla sobra por los cuatro lados: el monitor puede ser más ancho o más alto que el plano.
  for (let a = -9; a < 30; a++) {
    for (let b = -6; b < 16; b++) {
      const x = a * MANZANA + 8;
      const y = b * MANZANA + 8;
      if (enRio(x, y)) continue;
      const tipo = azar(a * 7 + b * 13);
      if (tipo < 0.35) poner(x, y, 60, 60);
      else if (tipo < 0.7) {
        poner(x, y, 28, 60);
        poner(x + 33, y, 27, 60);
      } else {
        poner(x, y, 60, 27);
        poner(x, y + 32, 27, 28);
        poner(x + 32, y + 32, 28, 28);
      }
    }
  }
  return r;
}

export interface Foco {
  punto: Punto;
  luz: number;
}

/** Zona visible en unidades del plano y escala a píxeles del lienzo. */
export interface Vista {
  x: number;
  y: number;
  ancho: number;
  alto: number;
  escala: number;
}

/** Punto de vista en reposo (-1 a 1) en el segundo `s`. */
export const vaivenEnReposo = (s: number) => Math.sin((s / PERIODO) * 2 * Math.PI) * 0.6;

/** Luz de cada cara de un edificio: norte, este, sur y oeste. */
const CARAS = [0.5, 1.5, 0.9, 0.35];

export class Ciudad {
  private edificios = levantar();

  /** Las manzanas se encienden cerca de las estaciones completadas. */
  iluminar(focos: Foco[]) {
    for (const e of this.edificios) {
      let cerca = Infinity;
      let luz = 0;
      for (const f of focos) {
        const d = Math.hypot(f.punto[0] - e.x - e.ancho / 2, f.punto[1] - e.y - e.fondo / 2);
        if (d < cerca) {
          cerca = d;
          luz = f.luz * Math.max(0.35, 1 - d / 420);
        }
      }
      const t = 0.62 + luz * 0.62;
      e.colores = [...CARAS.map((c) => tono(t * c)), tono(t + e.altura * 2.2), tono(1.5 + luz * 1.3, 0.55), tono(1.4 + luz * 2, 0.8)];
    }
  }

  /** `mirada`: punto de vista, de -1 a 1. */
  dibujar(g: CanvasRenderingContext2D, v: Vista, s: number, mirada: number) {
    g.setTransform(v.escala, 0, 0, v.escala, -v.x * v.escala, -v.y * v.escala);
    g.fillStyle = tono(0.5);
    g.fillRect(v.x, v.y, v.ancho, v.alto);
    this.rio(g, v);
    this.trafico(g, v, s);
    const cx = PLANO.ancho / 2 - mirada * VAIVEN;
    const cy = PLANO.alto / 2 + 40;
    // Los tejados se inclinan hacia fuera: primero los edificios lejanos y encima los del centro.
    const lejania = (e: Edificio) => (e.x + e.ancho / 2 - cx) ** 2 + (e.y + e.fondo / 2 - cy) ** 2;
    const visibles = this.edificios
      .filter((e) => e.x + e.ancho > v.x - MANZANA && e.x < v.x + v.ancho + MANZANA && e.y + e.fondo > v.y - MANZANA && e.y < v.y + v.alto + MANZANA)
      .map((e) => ({ e, d: lejania(e) }))
      .sort((a, b) => b.d - a.d);
    for (const { e } of visibles) this.edificio(g, e, cx, cy);
  }

  private edificio(g: CanvasRenderingContext2D, e: Edificio, cx: number, cy: number) {
    const k = 1 + e.altura;
    const x0 = e.x;
    const y0 = e.y;
    const x1 = x0 + e.ancho;
    const y1 = y0 + e.fondo;
    const X0 = cx + (x0 - cx) * k;
    const X1 = cx + (x1 - cx) * k;
    const Y0 = cy + (y0 - cy) * k;
    const Y1 = cy + (y1 - cy) * k;
    const cara = (n: number, a: number, b: number, c: number, d: number, A: number, B: number, C: number, D: number) => {
      g.fillStyle = e.colores[n];
      g.beginPath();
      g.moveTo(a, b);
      g.lineTo(c, d);
      g.lineTo(C, D);
      g.lineTo(A, B);
      g.fill();
    };
    cara(0, x0, y0, x1, y0, X0, Y0, X1, Y0);
    cara(1, x1, y0, x1, y1, X1, Y0, X1, Y1);
    cara(2, x1, y1, x0, y1, X1, Y1, X0, Y1);
    cara(3, x0, y1, x0, y0, X0, Y1, X0, Y0);
    g.fillStyle = e.colores[4];
    g.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
    g.strokeStyle = e.colores[5];
    g.lineWidth = 1;
    g.strokeRect(X0, Y0, X1 - X0, Y1 - Y0);
    if (e.altura > 0.1) {
      g.fillStyle = e.colores[6];
      g.fillRect((X0 + X1) / 2 - 4.5, (Y0 + Y1) / 2 - 4.5, 9, 9);
    }
  }

  private rio(g: CanvasRenderingContext2D, v: Vista) {
    const abajo = Math.max(PLANO.alto, v.y + v.alto) + 40;
    const lado = Math.max(PLANO.ancho, v.x + v.ancho) + 40;
    g.beginPath();
    g.moveTo(620 - (abajo - PLANO.alto), abajo);
    g.lineTo(620, PLANO.alto);
    g.bezierCurveTo(820, 560, 1000, 560, PLANO.ancho, 262);
    g.lineTo(lado, 262 - (lado - PLANO.ancho) * 0.5);
    g.lineTo(lado, 360 - (lado - PLANO.ancho) * 0.5);
    g.lineTo(PLANO.ancho, 360);
    g.bezierCurveTo(1080, 640, 960, 640, 880, PLANO.alto);
    g.lineTo(880 - (abajo - PLANO.alto), abajo);
    g.closePath();
    g.fillStyle = 'rgb(3,30,27)';
    g.fill();
    g.strokeStyle = 'rgba(60,200,170,.35)';
    g.lineWidth = 2;
    g.stroke();
  }

  private trafico(g: CanvasRenderingContext2D, v: Vista, s: number) {
    g.fillStyle = tono(3.4, 0.5);
    for (let k = 0; k < 110; k++) {
      const horizontal = k % 2 === 0;
      const largo = (horizontal ? v.ancho : v.alto) + 40;
      const recorrido = (azar(k + 60) * largo + s * (7 + azar(k + 3) * 11)) % largo;
      const p = k % 4 < 2 ? recorrido : largo - recorrido;
      const calle = Math.floor(azar(k + 20) * 39 - 9) * MANZANA + 2;
      if (horizontal) g.fillRect(v.x - 20 + p, calle, 7, 2);
      else g.fillRect(calle, v.y - 20 + p, 2, 7);
    }
  }
}
