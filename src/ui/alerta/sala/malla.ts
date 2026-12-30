// Las piezas de la sala, hechas a mano: triángulos con su color, su brillo y dos datos sueltos
// (en los tentáculos, cuánto se mueve cada punto; en las ventanas, su planta y su azar).

import { BufferGeometry, Float32BufferAttribute } from 'three';
import { TAU, azar } from './azar';

export type V3 = [number, number, number];
export type V2 = [number, number];

const CEROS: V2[] = [[0, 0], [0, 0], [0, 0]];
const CARAS: V3[][] = [
  [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]],
  [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]],
  [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]],
  [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]],
  [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]],
  [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]],
];

export class Malla {
  private p: number[] = [];
  private c: number[] = [];
  private e: number[] = [];
  private k: number[] = [];
  tri(a: V3, b: V3, c: V3, col: V3, em = 0, k: V2[] = CEROS) { [a, b, c].forEach((v, i) => { this.p.push(...v); this.c.push(...col); this.e.push(em); this.k.push(...k[i]); }); }
  quad(a: V3, b: V3, c: V3, d: V3, col: V3, em = 0, k?: V2[]) { this.tri(a, b, c, col, em, k && [k[0], k[1], k[2]]); this.tri(a, c, d, col, em, k && [k[0], k[2], k[3]]); }
  // Perfil girado alrededor de Y
  torno(perfil: V2[], n: number, col: V3 | ((tramo: number) => V3), { ruido = 0, en = [0, 0, 0] as V3 } = {}) {
    const P = (q: V2, a: number, j: number): V3 => { const m = 1 + ruido * (Math.sin(a * 5 + j * 1.3) + 0.6 * Math.sin(a * 11 + j * 2.7)); return [en[0] + Math.cos(a) * q[0] * m, en[1] + q[1] + ruido * 6 * Math.sin(a * 7 + j * 1.9), en[2] + Math.sin(a) * q[0] * m]; };
    for (let j = 0; j < perfil.length - 1; j++) for (let i = 0; i < n; i++) {
      const a = i / n * TAU, b = (i + 1) / n * TAU, c = typeof col === 'function' ? col(j) : col;
      this.quad(P(perfil[j], a, j), P(perfil[j], b, j), P(perfil[j + 1], b, j + 1), P(perfil[j + 1], a, j + 1), c);
    }
  }
  caja([x, y, z]: V3, [w, h, d]: V3, col: V3, ry = 0, em = 0, k?: V2) {
    const c = Math.cos(ry), s = Math.sin(ry), v = ([a, b, e]: V3): V3 => { const X = a * w / 2, Z = e * d / 2; return [x + X * c + Z * s, y + b * h / 2, z - X * s + Z * c]; }, kk = k && [k, k, k, k];
    for (const [p, q, r, t] of CARAS) this.quad(v(p), v(q), v(r), v(t), col, em, kk);
  }
  bola([x, y, z]: V3, r: number, col: V3, em: number, n: number) { const P = (i: number, j: number): V3 => { const a = i / n * TAU, b = j / (n / 2) * Math.PI; return [x + Math.sin(b) * Math.cos(a) * r, y + Math.cos(b) * r, z + Math.sin(b) * Math.sin(a) * r]; }; for (let j = 0; j < n / 2; j++) for (let i = 0; i < n; i++) this.quad(P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1), col, em); }
  geo() { const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(this.p, 3)); g.setAttribute('aCol', new Float32BufferAttribute(this.c, 3)); g.setAttribute('aEm', new Float32BufferAttribute(this.e, 1)); g.setAttribute('aK', new Float32BufferAttribute(this.k, 2)); return g; }
}

// La máquina mira a +Z. Cuerpo de unas 2 unidades y tentáculos de 4.
export function maquina(fino: boolean) {
  const m = new Malla(), n = fino ? 32 : 14, ac: V3 = [0.34, 0.29, 0.31], os: V3 = [0.11, 0.085, 0.095], cl2: V3 = [0.52, 0.45, 0.45];
  // Caparazón por anillos: [z, radio, tono]
  const A: [number, number, V3][] = [[-1.05, 0.12, os], [-1.0, 0.3, os], [-0.62, 0.5, ac], [-0.6, 0.57, cl2], [-0.16, 0.7, ac], [-0.14, 0.62, os], [-0.02, 0.78, cl2], [0.36, 0.77, ac], [0.4, 0.66, os], [0.5, 0.72, cl2], [0.8, 0.58, ac], [0.86, 0.46, [0.03, 0.015, 0.018]], [1.0, 0.3, [0.03, 0.015, 0.018]], [1.04, 0, [0.03, 0.015, 0.018]]];
  const P = (j: number, i: number): V3 => { const a = i / n * TAU + 0.13, [z, r] = A[j]; return [Math.cos(a) * r * 1.08, Math.sin(a) * r * (Math.sin(a) > 0 ? 0.9 : 0.7), z]; };
  for (let j = 0; j < A.length - 1; j++) for (let i = 0; i < n; i++) m.quad(P(j, i), P(j, i + 1), P(j + 1, i + 1), P(j + 1, i), A[j + 1][2], 0);
  // Aletas y mandíbulas
  for (const s of [-1, 1]) {
    m.tri([s * 0.3, 0.62, 0.2], [s * 0.42, 0.55, -0.6], [s * 0.72, 1.15, -1.15], cl2); m.tri([s * 0.42, 0.55, -0.6], [s * 0.3, 0.62, 0.2], [s * 0.72, 1.15, -1.15], os);
    m.tri([s * 0.8, 0.0, 0.1], [s * 0.78, -0.1, -0.6], [s * 1.35, -0.1, -1.0], ac); m.tri([s * 0.78, -0.1, -0.6], [s * 0.8, 0, 0.1], [s * 1.35, -0.1, -1.0], os);
    const g: V3[] = [[s * 0.44, -0.34, 0.72], [s * 0.2, -0.44, 0.8], [s * 0.2, -0.86, 1.22], [s * 0.34, -0.55, 0.5]];
    m.tri(g[0], g[1], g[2], cl2); m.tri(g[1], g[0], g[2], cl2); m.tri(g[0], g[3], g[2], ac); m.tri(g[3], g[1], g[2], os); m.tri(g[2], g[3], g[0], ac);
  }
  const rojo: V3 = [1, 0.17, 0.1], q = fino ? 14 : 6;
  m.bola([0, 0.02, 0.98], 0.15, rojo, 1, q); if (fino) m.bola([-0.03, 0.05, 1.09], 0.055, [1, 0.85, 0.75], 1.3, 8);
  for (const [x, y, r] of [[-0.27, 0.12, 0.06], [0.27, 0.12, 0.06], [-0.32, -0.04, 0.05], [0.32, -0.04, 0.05], [-0.17, -0.17, 0.05], [0.17, -0.17, 0.05]]) m.bola([x, y, 1.0 - Math.abs(x) * 0.1], r * 1.15, rojo, 1, fino ? 10 : 4);
  // Tentáculos
  const nt = fino ? 14 : 9, ns = fino ? 26 : 10, nr = fino ? 8 : 3;
  for (let h = 0; h < nt; h++) {
    const a = h / nt * TAU + 0.2, L = 3.3 + azar(h, 2) * 1.6, x0 = Math.cos(a) * 0.4, y0 = Math.sin(a) * 0.34, f = azar(h, 5) * TAU + a * 0.001;
    const Q = (j: number, i: number): V3 => { const s = j / ns, r = 0.1 * (1 - s * 0.72) * (j % 2 ? 0.8 : 1.12), b = i / nr * TAU; const ab = 1 + s * (0.9 + azar(h, 7)); return [x0 * ab + Math.cos(b) * r, y0 * ab + Math.sin(b) * r, -0.85 - s * L]; };
    for (let j = 0; j < ns; j++) for (let i = 0; i < nr; i++) m.quad(Q(j, i), Q(j, i + 1), Q(j + 1, i + 1), Q(j + 1, i), j % 2 ? (fino ? [0.13, 0.1, 0.11] : os) : (fino ? [0.23, 0.19, 0.2] : ac), 0, [[j / ns, f], [j / ns, f], [(j + 1) / ns, f], [(j + 1) / ns, f]]);
    for (const o of [-1, 1]) { const e = Q(ns, 0), k: V2[] = [[1, f], [1, f], [1, f]]; const t1: V3 = [e[0] + o * 0.2, e[1] + 0.05, e[2] - 0.32]; m.tri([e[0] - 0.04, e[1], e[2]], [e[0] + 0.04, e[1], e[2]], t1, cl2, 0, k); m.tri([e[0] + 0.04, e[1], e[2]], [e[0] - 0.04, e[1], e[2]], t1, cl2, 0, k); }
  }
  return m.geo();
}
