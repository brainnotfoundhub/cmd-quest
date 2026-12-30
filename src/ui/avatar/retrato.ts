// Dibuja un retrato por capas en un lienzo, con letras cayendo por detrás, por dentro y por delante.
// Las capas y las columnas de letras se dibujan una sola vez; en cada fotograma solo se colocan,
// para que vaya fluido también en los ordenadores del aula.

import { AVATARES, type Capa, type IdAvatar } from './personajes';

/** Lado del dibujo en unidades. */
const ANCHO = 400;
const ALTO = 424;
/** Desplazamiento máximo (en unidades) de una capa con z = 1. */
const VAIVEN = 12;
const GLIFOS = 'ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓ0123456789:.=*+<>$#';
/** Del tono 0 al 5. */
const PALETA = [
  [2, 15, 11],
  [4, 42, 29],
  [10, 92, 63],
  [30, 172, 117],
  [112, 246, 182],
  [224, 255, 242],
];
const CENTRO_OJOS = 187;
const CENTRO_BOCA = 264;

type Lienzo = [HTMLCanvasElement, CanvasRenderingContext2D];

export interface Encuadre {
  x: number;
  y: number;
  /** Unidades del dibujo que caben a lo ancho. */
  ancho: number;
}

/** En los retratos pequeños se acerca la cara para que se reconozca. */
export function encuadre(anchoCss: number): Encuadre {
  if (anchoCss <= 64) return { x: 70, y: 18, ancho: 260 };
  if (anchoCss <= 160) return { x: 44, y: 22, ancho: 312 };
  return { x: 0, y: 0, ancho: ANCHO };
}

/** Color CSS de un tono de la paleta (admite decimales). */
export function tono(t: number, opacidad = 1): string {
  const v = Math.min(5, Math.max(0, t));
  const i = Math.min(4, Math.floor(v));
  const c = PALETA[i].map((a, k) => Math.round(a + (PALETA[i + 1][k] - a) * (v - i)));
  return `rgba(${c.join(', ')}, ${opacidad})`;
}

/** Apertura de los ojos (1 abiertos): un parpadeo rápido cada 5,2 s. */
export function parpadeo(s: number): number {
  const t = s % 5.2;
  return t > 4.95 ? Math.max(0.08, Math.abs((t - 5.075) / 0.125)) : 1;
}

/** Números pseudoaleatorios repetibles: cada personaje tiene siempre la misma lluvia. */
function azar(semilla: number): () => number {
  let s = semilla;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

interface CapaLista {
  z: number;
  parte?: Capa['parte'];
  fondo?: HTMLCanvasElement;
  mascara?: HTMLCanvasElement;
  contorno?: HTMLCanvasElement;
  rasgos?: HTMLCanvasElement;
}

/**
 * Prepara el retrato en `lienzo` (con su tamaño ya puesto) y devuelve la función que pinta un
 * instante `s` (en segundos). Devuelve null si el navegador no da un contexto 2D.
 */
export function crearRetrato(lienzo: HTMLCanvasElement, id: IdAvatar, anchoCss: number): ((s: number, hablando: boolean) => void) | null {
  const ctx = lienzo.getContext('2d');
  if (!ctx) return null;
  const W = lienzo.width;
  const H = lienzo.height;
  const enc = encuadre(anchoCss);
  const esc = W / enc.ancho;
  const pequeno = anchoCss <= 64;
  const rnd = azar(7 + id.length * 31 + id.charCodeAt(1));

  const hoja = (): Lienzo => {
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d') as CanvasRenderingContext2D;
    g.setTransform(esc, 0, 0, esc, -enc.x * esc, -enc.y * esc);
    return [c, g];
  };
  /** Hoja para componer en píxeles, sin escala. */
  const hojaPlana = (): Lienzo => {
    const h = hoja();
    h[1].setTransform(1, 0, 0, 1, 0, 0);
    return h;
  };

  const preparar = (c: Capa): CapaLista => {
    const lista: CapaLista = { z: c.z, parte: c.parte };
    if (c.bases) {
      const [fondo, g] = hoja();
      const silueta = new Path2D(c.bases.map(([d]) => d).join(' '));
      // Sombra que proyecta sobre las capas de atrás.
      const lejos = Math.max(c.z, 0) * 3;
      g.save();
      g.translate(7 + lejos, 9 + lejos);
      g.fillStyle = 'rgba(0, 11, 6, 0.5)';
      g.fill(silueta, 'evenodd');
      g.restore();
      // Las capas con letras van algo más oscuras para que las letras destaquen.
      const luz = (c.z < 0 ? 1 + 0.07 * c.z : 1) * (pequeno ? 0.98 : 0.92);
      for (const [d, t] of c.bases) {
        g.fillStyle = tono(t * luz);
        g.fill(new Path2D(d), 'evenodd');
      }
      g.save();
      g.clip(silueta, 'evenodd');
      for (const [d, t, o] of c.sombras ?? []) {
        g.fillStyle = tono(t, o * 0.85);
        g.fill(new Path2D(d), 'evenodd');
      }
      g.strokeStyle = 'rgba(109, 255, 186, 0.14)';
      g.lineWidth = 9;
      g.stroke(silueta);
      g.restore();
      lista.fondo = fondo;

      const [contorno, gc] = hoja();
      const brillo = gc.createLinearGradient(0, 0, ANCHO, 0);
      brillo.addColorStop(0, '#d6fff0');
      brillo.addColorStop(0.28, 'rgba(79, 227, 156, 0.6)');
      brillo.addColorStop(0.62, 'rgba(28, 154, 104, 0.35)');
      brillo.addColorStop(1, '#b4ffe0');
      gc.strokeStyle = brillo;
      gc.lineWidth = pequeno ? 3.4 : 2.1;
      gc.stroke(silueta);
      lista.contorno = contorno;

      if (c.letras) {
        const [mascara, gm] = hoja();
        for (const [d] of c.bases) gm.fill(new Path2D(d), 'evenodd');
        lista.mascara = mascara;
      }
    }
    if (c.rasgos || c.lineas) {
      const [rasgos, g] = hoja();
      // Un velo oscuro bajo los ojos y la boca los mantiene legibles sobre las letras.
      const velo = (x: number, y: number, rx: number, ry: number) => {
        const v = g.createRadialGradient(0, 0, 0, 0, 0, 1);
        v.addColorStop(0.35, 'rgba(6, 50, 32, 0.85)');
        v.addColorStop(1, 'rgba(6, 50, 32, 0)');
        g.save();
        g.translate(x, y);
        g.scale(rx, ry);
        g.fillStyle = v;
        g.fillRect(-1, -1, 2, 2);
        g.restore();
      };
      if (c.parte === 'ojos') {
        velo(166, 186, 44, 28);
        velo(234, 186, 44, 28);
      } else if (c.parte === 'boca') velo(200, 268, 48, 26);
      for (const [d, t, o] of c.rasgos ?? []) {
        g.fillStyle = tono(t, o);
        g.fill(new Path2D(d), 'evenodd');
      }
      g.lineCap = 'round';
      g.lineJoin = 'round';
      for (const [d, grosor, t] of c.lineas ?? []) {
        g.strokeStyle = tono(t);
        g.lineWidth = grosor;
        g.stroke(new Path2D(d));
      }
      lista.rasgos = rasgos;
    }
    return lista;
  };
  const capas = AVATARES[id].capas.map(preparar);

  /** Tira de letras: la de abajo es la cabeza, clara, y la cola se apaga hacia arriba. */
  const tira = (tam: number, letras: number, brillo: number): HTMLCanvasElement => {
    const alto = Math.max(4, Math.round(tam * esc));
    const c = document.createElement('canvas');
    c.width = Math.ceil(alto * 1.1);
    c.height = alto * letras;
    const g = c.getContext('2d') as CanvasRenderingContext2D;
    g.font = `bold ${alto}px "Share Tech Mono", "Courier New", monospace`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.globalAlpha = brillo;
    const cola = Math.floor(letras * (0.55 + rnd() * 0.35));
    for (let d = 0; d <= cola; d++) {
      const o = 0.95 * Math.pow(1 - d / cola, 1.1);
      g.fillStyle = d === 0 ? '#f2fff9' : d < 3 ? `rgba(150, 255, 206, ${o})` : `rgba(62, 236, 148, ${o})`;
      g.fillText(GLIFOS[Math.floor(rnd() * GLIFOS.length)], c.width / 2, alto * (letras - d - 0.5));
    }
    return c;
  };
  /** Cortina de columnas; `velocidad` en unidades por segundo. */
  const lluvia = (tam: number, paso: number, velocidad: number, densidad: number, brillo: number) => {
    const tiras = Array.from({ length: 9 }, (_, i) => tira(tam, 13 + (i % 3) * 5, brillo));
    const columnas: { x: number; t: HTMLCanvasElement; v: number; inicio: number }[] = [];
    for (let x = enc.x - 6; x < enc.x + enc.ancho + 6; x += paso) {
      if (rnd() < densidad) columnas.push({ x, t: tiras[Math.floor(rnd() * 9)], v: velocidad * (0.7 + rnd() * 0.7), inicio: rnd() });
    }
    return (g: CanvasRenderingContext2D, s: number, dx: number) => {
      for (const c of columnas) {
        const p = c.t.height;
        for (let y = ((c.inicio * p + s * c.v * esc) % p) - p; y < H; y += p) g.drawImage(c.t, Math.round((c.x - enc.x) * esc) + dx, Math.round(y));
      }
    };
  };
  // Las letras no bajan de unos 6 píxeles: en los retratos pequeños hay menos y más suaves.
  const letra = Math.max(12.5, 6 / (anchoCss / enc.ancho));
  const detras = lluvia(letra * 1.1, letra * 1.35, letra * 3.4, 0.85, pequeno ? 0.3 : 0.42);
  const dentro = lluvia(letra, letra * (pequeno ? 1.3 : 0.95), letra * 5, 1, pequeno ? 0.32 : anchoCss <= 160 ? 0.8 : 1);
  const delante = anchoCss > 100 ? lluvia(letra * 2, letra * 4.6, letra * 11, 0.6, 0.26) : null;

  const [fondo, gf] = hoja();
  gf.fillStyle = '#03100b';
  gf.fillRect(0, 0, ANCHO, ALTO);
  const resplandor = gf.createRadialGradient(200, 195, 0, 200, 195, 260);
  resplandor.addColorStop(0, 'rgba(23, 165, 108, 0.55)');
  resplandor.addColorStop(0.5, 'rgba(11, 90, 60, 0.32)');
  resplandor.addColorStop(1, 'rgba(4, 21, 15, 0)');
  gf.fillStyle = resplandor;
  gf.fillRect(0, 0, ANCHO, ALTO);

  const [anillos, ga] = hoja();
  if (!pequeno) {
    for (const [r, o, grosor, trazos] of [
      [178, 0.34, 1.4, []],
      [160, 0.3, 5, [2, 9]],
      [196, 0.22, 1.2, [60, 26]],
    ] as [number, number, number, number[]][]) {
      ga.strokeStyle = `rgba(53, 201, 136, ${o})`;
      ga.lineWidth = grosor;
      ga.setLineDash(trazos);
      ga.beginPath();
      ga.arc(200, 200, r, 0, Math.PI * 2);
      ga.stroke();
    }
  }

  const [barrido, gb] = hojaPlana();
  if (!pequeno) {
    const paso = Math.max(3, 4 * esc);
    gb.fillStyle = 'rgba(0, 17, 10, 0.36)';
    for (let y = 0; y < H; y += paso) gb.fillRect(0, y, W, paso * 0.4);
  }

  const [figura, F] = hojaPlana();
  const [recorte, R] = hojaPlana();
  const [cortina, C] = hojaPlana();
  const desvanecer = F.createLinearGradient(0, H * 0.66, 0, H);
  desvanecer.addColorStop(0, '#fff');
  desvanecer.addColorStop(1, `rgba(255, 255, 255, ${pequeno ? 0.6 : 0.12})`);

  return (s, hablando) => {
    const giro = Math.sin(s * 1.15);
    const dx = (z: number) => Math.round(z * VAIVEN * giro * esc);
    const dy = (z: number) => Math.round(z * 2.4 * giro * esc);
    const ojos = parpadeo(s);
    const boca = hablando ? 1 + 0.5 * Math.max(0, Math.sin(s * 11) * Math.sin(s * 3.7 + 1)) : 1;

    ctx.drawImage(fondo, 0, 0);
    detras(ctx, s, dx(-2.4));
    ctx.drawImage(anillos, dx(-3), dy(-3));

    C.clearRect(0, 0, W, H);
    dentro(C, s, 0);
    F.globalCompositeOperation = 'source-over';
    F.clearRect(0, 0, W, H);
    for (const c of capas) {
      const x = dx(c.z);
      const y = dy(c.z);
      if (c.fondo) F.drawImage(c.fondo, x, y);
      if (c.mascara) {
        R.globalCompositeOperation = 'copy';
        R.drawImage(cortina, 0, 0);
        R.globalCompositeOperation = 'destination-in';
        R.drawImage(c.mascara, 0, 0);
        F.globalAlpha = c.z >= 0 ? 0.95 : 0.6;
        F.drawImage(recorte, x, y);
        F.globalAlpha = 1;
      }
      if (c.contorno) F.drawImage(c.contorno, x, y);
      if (c.rasgos) {
        const k = c.parte === 'ojos' ? ojos : c.parte === 'boca' ? boca : 1;
        const centro = ((c.parte === 'ojos' ? CENTRO_OJOS : CENTRO_BOCA) - enc.y) * esc;
        F.drawImage(c.rasgos, x, y + centro * (1 - k), W, H * k);
      }
    }
    F.globalCompositeOperation = 'destination-in';
    F.fillStyle = desvanecer;
    F.fillRect(0, 0, W, H);

    ctx.drawImage(figura, 0, 0);
    delante?.(ctx, s, dx(2.6));
    ctx.drawImage(barrido, 0, 0);
  };
}
