// Avatar del Tutor: silueta hecha de columnas de código que caen, interior oscuro y un borde
// que brilla con un halo suave. Habla (mueve la boca) mientras `hablando` es true y parpadea.
// Con `prefers-reduced-motion` se dibuja quieto.

import { useEffect, useRef } from 'react';
import { movimientoReducido } from '../movimiento';
import { ALTO_AVATAR, ANCHO_AVATAR, AVATARES, CUELLO, type IdAvatar, type VarianteAvatar, bordeInterior, desenfocar } from './variantes';

const GLIFOS = 'ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓ0123456789Z:.=*+<>$#';
const FPS = 9;

function hash(a: number, b: number): number {
  const h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return h - Math.floor(h);
}

interface Region {
  dentro: Float32Array;
  borde: Float32Array;
  pelo: boolean;
  claro: boolean;
}

/** Máscaras de cada región (de atrás hacia delante) al tamaño en píxeles del lienzo. */
function regiones(v: VarianteAvatar, ancho: number, alto: number): Region[] {
  const lista: [string, boolean][] = [
    ...v.detras.map((p): [string, boolean] => [p, true]),
    [CUELLO, false],
    ...(v.ropa ?? []).map((p): [string, boolean] => [p, false]),
    [v.cara, false],
    ...v.pelo.map((p): [string, boolean] => [p, true]),
  ];
  const lienzo = document.createElement('canvas');
  lienzo.width = ancho;
  lienzo.height = alto;
  const ctx = lienzo.getContext('2d', { willReadFrequently: true });
  if (!ctx) return [];
  const esc = ancho / ANCHO_AVATAR;
  return lista.map(([d, pelo]) => {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, ancho, alto);
    ctx.setTransform(esc, 0, 0, esc, 0, 0);
    ctx.fillStyle = '#fff';
    ctx.fill(new Path2D(d));
    const a = ctx.getImageData(0, 0, ancho, alto).data;
    const dentro = new Float32Array(ancho * alto);
    for (let i = 0; i < dentro.length; i++) dentro[i] = a[i * 4 + 3] / 255;
    const borde = dentro.slice();
    desenfocar(borde, ancho, alto, 3.2 * esc);
    return { dentro, borde, pelo, claro: pelo && !!v.claro };
  });
}

/** Gafas de sol: cristales oscuros con el borde y un reflejo que brillan. */
function gafas(c: CanvasRenderingContext2D, tipo: 'redondas' | 'finas', ey: number, rellenar: boolean) {
  c.lineWidth = 1.6;
  for (const cx of [52, 80]) {
    c.beginPath();
    if (tipo === 'redondas') c.ellipse(cx, ey, 8.5, 8, 0, 0, Math.PI * 2);
    else c.roundRect(cx - 12, ey - 5, 23, 10, [2, 2, 6, 6]);
    if (rellenar) {
      c.fillStyle = '#000000';
      c.fill();
    }
    c.stroke();
    c.globalAlpha = 0.8;
    c.lineWidth = 1;
    c.beginPath();
    if (tipo === 'redondas') c.arc(cx - 2, ey - 2, 3.5, Math.PI * 1.05, Math.PI * 1.5);
    else {
      c.moveTo(cx - 6, ey - 1);
      c.lineTo(cx - 2, ey - 1);
    }
    c.stroke();
    c.globalAlpha = 1;
    c.lineWidth = 1.6;
  }
  const media = tipo === 'redondas' ? 8.5 : 12;
  c.beginPath();
  c.moveTo(52 + media, ey - 1);
  c.quadraticCurveTo(66, ey - 4, 80 - media, ey - 1);
  c.moveTo(52 - media, ey - 1);
  c.lineTo(36, ey - 3);
  c.moveTo(80 + media, ey - 1);
  c.lineTo(96, ey - 3);
  c.stroke();
}

/** Cascos de operador con micrófono. */
function cascos(c: CanvasRenderingContext2D, rellenar: boolean) {
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(32, 58);
  c.bezierCurveTo(28, 2, 104, 2, 100, 58);
  c.stroke();
  for (const cx of [32, 100]) {
    c.beginPath();
    c.roundRect(cx - 5, 52, 10, 18, 4);
    if (rellenar) {
      c.fillStyle = '#020403';
      c.fill();
    }
    c.lineWidth = 1.8;
    c.stroke();
  }
  c.lineWidth = 1.6;
  c.beginPath();
  c.moveTo(32, 68);
  c.quadraticCurveTo(36, 88, 54, 88);
  c.stroke();
  c.beginPath();
  c.ellipse(56, 88, 3, 2.2, 0, 0, Math.PI * 2);
  c.stroke();
}

function dibujar(ctx: CanvasRenderingContext2D, halo: CanvasRenderingContext2D, v: VarianteAvatar, rs: Region[], f: number, boca: number, parpado: boolean) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const esc = W / ANCHO_AVATAR;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  halo.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#030604';
  ctx.fillRect(0, 0, W, H);
  halo.clearRect(0, 0, W, H);
  const CW = 2.2 * esc;
  const CH = 2.7 * esc;
  ctx.font = `bold ${(2.8 * esc).toFixed(2)}px "Courier New", monospace`;
  ctx.textBaseline = 'top';
  for (let i = 0; i < W / CW; i++) {
    const cae = f * (0.6 + hash(i, 5) * 1.4);
    for (let j = 0; j < H / CH; j++) {
      const x = Math.min(W - 1, Math.floor(i * CW + CW / 2));
      const y = Math.min(H - 1, Math.floor(j * CH + CH / 2));
      const o = y * W + x;
      let val = -1;
      let pelo = false;
      let claro = false;
      for (let k = rs.length - 1; k >= 0; k--) {
        const b = bordeInterior(rs[k].dentro[o], rs[k].borde[o]);
        if (b >= 0) {
          val = b;
          pelo = rs[k].pelo;
          claro = rs[k].claro;
          break;
        }
      }
      const jj = Math.floor(j - cae);
      const g = GLIFOS[Math.floor(hash(i, jj) * GLIFOS.length)];
      if (val < 0) {
        if (hash(i * 3, jj) < 0.05) {
          ctx.fillStyle = 'rgba(60,170,90,.18)';
          ctx.fillText(g, i * CW, j * CH);
        }
        continue;
      }
      // La cabeza de cada gota que cae es algo más clara; el pelo tiene mechones.
      const fase = (((j - cae) % 17) + 17) % 17;
      const gota = fase < 1 ? 1 : Math.max(0, 1 - fase / 9);
      const interior = claro ? 0.72 + 0.2 * (hash(i * 7, j) > 0.5 ? 1 : 0.5) : pelo ? 0.26 + 0.2 * (hash(i * 7, j) > 0.5 ? 1 : 0.5) : 0.3;
      const n = Math.min(1, interior + 0.2 * gota + 0.75 * Math.pow(val, 1.3));
      ctx.fillStyle = claro ? `rgba(225,255,230,${(0.5 + 0.5 * n).toFixed(2)})` : `rgba(${Math.round(10 + 200 * n ** 3)},${Math.round(70 + 185 * n)},${Math.round(40 + 150 * n ** 3)},${(0.35 + 0.65 * n).toFixed(2)})`;
      ctx.fillText(g, i * CW, j * CH);
      if (val > 0.45) {
        halo.fillStyle = `rgba(90,255,140,${((val - 0.45) * 1.4).toFixed(2)})`;
        halo.fillRect(i * CW, j * CH, CW, CH);
      }
    }
  }
  // Rasgos: ojos, cejas, nariz y boca que brillan.
  for (const c of [ctx, halo]) {
    c.setTransform(esc, 0, 0, esc, 0, 0);
    c.strokeStyle = '#62e88a';
    c.lineCap = 'round';
    const ey = v.ojos;
    const ew = v.fina ? 5.5 : 6;
    if (v.gafas) gafas(c, v.gafas, ey, c === ctx);
    if (v.cascos) cascos(c, c === ctx);
    for (const cx of v.gafas ? [] : [52, 80]) {
      const fuera = cx < 66 ? -1 : 1;
      c.lineWidth = parpado ? 1.2 : 2.6;
      c.beginPath();
      if (parpado) {
        c.moveTo(cx - ew, ey);
        c.lineTo(cx + ew, ey);
      } else {
        c.moveTo(cx - ew, ey);
        c.quadraticCurveTo(cx, ey - 3.4, cx + ew, ey);
        c.quadraticCurveTo(cx, ey + 2.6, cx - ew, ey);
      }
      c.stroke();
      if (v.fina && !parpado) {
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(cx + ew * fuera, ey);
        c.lineTo(cx + (ew + 2) * fuera, ey - 1.6);
        c.stroke();
      }
      c.lineWidth = 1.1;
      c.globalAlpha = 0.7;
      const alta = v.fina ? -1 : 0;
      c.beginPath();
      c.moveTo(cx - 7, ey - 7 + alta);
      c.quadraticCurveTo(cx, ey - (v.fina ? 10 : 9.5), cx + 7, ey - 7 + alta);
      c.stroke();
      c.globalAlpha = 1;
    }
    c.lineWidth = 1.1;
    c.globalAlpha = 0.45;
    c.beginPath();
    c.moveTo(63, ey + 15);
    c.quadraticCurveTo(66, ey + 17.5, 69, ey + 15);
    c.stroke();
    c.globalAlpha = 1;
    const my = v.boca;
    const mw = v.fina ? 8 : 9;
    if (boca > 0.12) {
      c.fillStyle = '#030604';
      c.lineWidth = 1.3;
      c.beginPath();
      c.ellipse(66, my, mw, 1.5 + 4 * boca, 0, 0, Math.PI * 2);
      if (c === ctx) c.fill();
      c.stroke();
    } else {
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(66 - mw - 1, my);
      c.quadraticCurveTo(66, my + 3.5, 66 + mw + 1, my);
      c.stroke();
    }
  }
  // Halo contenido: el borde desenfocado se suma con poca intensidad.
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if ('filter' in ctx) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.45;
    ctx.filter = `blur(${(1.5 * esc).toFixed(1)}px)`;
    ctx.drawImage(halo.canvas, 0, 0);
    ctx.globalAlpha = 0.3;
    ctx.filter = `blur(${(4.5 * esc).toFixed(1)}px)`;
    ctx.drawImage(halo.canvas, 0, 0);
    ctx.restore();
  }
}

export function Avatar({ variante, hablando, ancho = ANCHO_AVATAR }: { variante: IdAvatar; hablando: boolean; ancho?: number }) {
  const lienzo = useRef<HTMLCanvasElement>(null);
  const hablandoRef = useRef(hablando);
  useEffect(() => {
    hablandoRef.current = hablando;
  }, [hablando]);
  const alto = Math.round((ancho * ALTO_AVATAR) / ANCHO_AVATAR);

  useEffect(() => {
    const cv = lienzo.current;
    const ctx = cv?.getContext('2d');
    if (!cv || !ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(ancho * dpr);
    cv.height = Math.round(alto * dpr);
    const capa = document.createElement('canvas');
    capa.width = cv.width;
    capa.height = cv.height;
    const halo = capa.getContext('2d');
    if (!halo) return;
    const v = AVATARES[variante];
    const rs = regiones(v, cv.width, cv.height);
    if (movimientoReducido()) {
      dibujar(ctx, halo, v, rs, 0, 0, false);
      return;
    }
    let f = 0;
    let ultimo = 0;
    let id = 0;
    const paso = (t: number) => {
      id = requestAnimationFrame(paso);
      if (t - ultimo < 1000 / FPS) return;
      ultimo = t;
      f++;
      const boca = hablandoRef.current ? Math.max(0, Math.sin(f * 1.25)) * (0.45 + 0.55 * hash(f, 3)) : 0;
      dibujar(ctx, halo, v, rs, f, boca, f % 27 === 7);
    };
    dibujar(ctx, halo, v, rs, 0, 0, false);
    id = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(id);
  }, [variante, ancho, alto]);

  return <canvas ref={lienzo} className="avatar" style={{ width: ancho, height: alto }} role="img" aria-label="Avatar del Tutor" />;
}
