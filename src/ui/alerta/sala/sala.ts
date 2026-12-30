// La sala redonda de Zion en 3D, con las máquinas entrando por la bóveda. Fondo del proyector.
//
// Todo sale del estado que recibe `pinta`, sin memoria entre fotogramas: al recargar la página, o en
// dos proyectores a la vez, se ve lo mismo. Las piezas van muy juntas a propósito: son medidas de dibujo.

import * as T from 'three';
import { TAU, azar, mezcla, suave } from './azar';
import { Malla, type V2, type V3, maquina } from './malla';
import { FRAG, VERT } from './sombreado';

export interface EstadoSala {
  /** Segundos, para el movimiento. */
  t: number;
  /** Parte del tiempo gastada, de 0 a 1: abre la brecha y trae máquinas. */
  p: number;
  /** Segundos que dura la cuenta entera. */
  seg: number;
  fin: 'gana' | 'pierde' | null;
  /** Segundos desde el final. */
  f: number;
}
export type Sala = NonNullable<ReturnType<typeof creaSala>>;

/** Radio y alto de la sala, centro de la brecha, generador y cámara. */
const R = 30, ALTO = 25, BRE = new T.Vector3(0, 33, -8), ORI = new T.Vector3(0, 10.5, 0), CAM = new T.Vector3(0, 8.5, 27);

/** `null` si el navegador no puede con el 3D. */
export function creaSala(lienzo: HTMLCanvasElement) {
  let ren: T.WebGLRenderer;
  try {
    ren = new T.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' });
  } catch {
    return null;
  }
  ren.outputColorSpace = T.LinearSRGBColorSpace;
  let parte = 1;
  const esc = new T.Scene(), cam = new T.PerspectiveCamera(66, 16 / 9, 0.3, 160);
  esc.background = new T.Color(0x080304);
  const U = { uT: { value: 0 }, uBreI: { value: 1 }, uOnda: { value: -99 }, uOndaA: { value: 0 }, uVerde: { value: 0 }, uOsc: { value: 1 }, uApaga: { value: -9 }, uHueco: { value: 2 }, uBre: { value: BRE.clone().setY(27) }, uOri: { value: ORI }, uCam: { value: CAM.clone() } };
  const mat = (def?: 'BICHO' | 'BOVEDA' | 'VENTANA') => new T.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: FRAG, defines: def ? { [def]: 1 } : {}, side: T.DoubleSide });
  const pon = (m: Malla, def?: 'BOVEDA' | 'VENTANA') => { const o = new T.Mesh(m.geo(), mat(def)); o.frustumCulled = false; esc.add(o); };

  /* Sala redonda */
  const s = new Malla(), v = new Malla(), hierro: V3 = [0.3, 0.2, 0.19], roca: V3 = [0.24, 0.16, 0.155], claro: V3 = [0.5, 0.33, 0.29], techo: V3 = [0.2, 0.13, 0.125];
  const NIV = 7, PASO = 3.45;
  s.torno([[R + 3.4, -1], [R + 3.4, ALTO + 1]], 96, roca);
  for (let j = 0; j < NIV; j++) {
    const y = 1.2 + j * PASO;
    s.torno([[R + 3.4, y - 0.42], [R + 0.3, y - 0.42], [R - 0.2, y - 0.1], [R - 0.2, y + 0.16], [R + 3.4, y + 0.16]], 96, (k) => (k === 2 ? claro : hierro));
    s.torno([[R - 0.1, y + 0.98], [R - 0.1, y + 1.1], [R + 0.06, y + 1.1]], 96, claro);
    for (let i = 0; i < 96; i++) { const a = i / 96 * TAU; s.caja([Math.cos(a) * (R - 0.05), y + 0.58, Math.sin(a) * (R - 0.05)], [0.07, 0.85, 0.07], hierro, -a); }
    for (let i = 0; i < 84; i++) { if (azar(i, j + 3) < 0.24) continue; const a = (i + 0.5) / 84 * TAU, x = Math.cos(a) * (R + 3.3), z = Math.sin(a) * (R + 3.3); const am: V3 = azar(i, j + 60) > 0.86 ? [1, 0.36, 0.22] : [1, 0.68, 0.34]; v.caja([x, y + 1.45, z], [0.12, azar(i, j) > 0.5 ? 1.5 : 1.05, azar(i, j + 20) > 0.6 ? 1.35 : 0.8], am, -a, 0.42 + azar(i, j + 9) * 0.45, [j, azar(i, j + 31)]); }
  }
  for (let i = 0; i < 16; i++) { const a = (i + 0.5) / 16 * TAU; s.caja([Math.cos(a) * (R + 0.7), ALTO / 2, Math.sin(a) * (R + 0.7)], [1.1, ALTO + 2, 1.5], hierro, -a); }
  // Suelo y muelles
  s.torno([[0, 0], [7, 0], [7, -0.6], [12, -0.6], [12, -0.2], [19, -0.2], [19, -0.8], [R + 3.4, -0.8]], 72, (k) => (k === 1 || k === 3 || k === 5 ? claro : k % 4 === 0 ? hierro : roca));
  for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; v.caja([Math.cos(a) * 11.4, -0.42, Math.sin(a) * 11.4], [0.5, 0.12, 0.16], [1, 0.5, 0.25], -a, 0.8, [0, azar(i, 77)]); }
  // Generador central con sus pasarelas
  s.torno([[4.6, 0], [4.2, 1.2], [2.6, 1.9], [1.8, 7.6], [2.8, 8.4], [2.8, 9.0], [1.5, 9.3]], 20, (k) => (k % 2 ? claro : hierro)); s.torno([[1.5, 11.7], [2.4, 11.9], [2.4, 12.5], [1.7, 12.9], [1.7, 13.6], [0.6, 13.9], [0.45, 17.5], [0, 17.5]], 20, (k) => (k % 2 ? claro : hierro));
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; s.caja([Math.cos(a) * 1.85, 10.5, Math.sin(a) * 1.85], [0.2, 2.8, 0.2], hierro, -a); }
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.62; for (const o of [-0.75, 0.75]) s.caja([Math.cos(a) * 16 - Math.sin(a) * o, 9.05, Math.sin(a) * 16 + Math.cos(a) * o], [27.5, 0.1, 0.1], claro, -a); s.caja([Math.cos(a) * 16, 8.4, Math.sin(a) * 16], [27.5, 0.25, 1.6], hierro, -a); }
  pon(s); pon(v, 'VENTANA');
  const nucleo = new T.Mesh(new T.CylinderGeometry(1.15, 1.15, 2.6, 18), new T.MeshBasicMaterial()); nucleo.position.y = 10.5; esc.add(nucleo);
  // Bóveda
  const b = new Malla(); { const pf: V2[] = []; for (let i = 0; i <= 22; i++) { const u = i / 22; pf.push([(R + 3.4) * Math.cos(u * Math.PI / 2), ALTO + Math.sin(u * Math.PI / 2) * 9]); } b.torno(pf, 110, (j) => (j % 4 === 3 ? claro : j % 2 ? roca : techo), { ruido: 0.006 }); } pon(b, 'BOVEDA');
  // Cielo tras la brecha
  const cielo = new T.Mesh(new T.CircleGeometry(24, 40), new T.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec2 q; void main(){ q=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform float uBreI,uT; varying vec2 q; void main(){ float r=length(q); vec3 c=mix(vec3(1.,.8,.58),vec3(.75,.2,.1),smoothstep(0.,17.,r+sin(q.x*.7+uT*.4)*1.2)); gl_FragColor=vec4(c*uBreI+vec3(.03,.012,.012),1.); }', side: T.DoubleSide })); cielo.rotation.x = Math.PI / 2; cielo.position.set(BRE.x, 40, BRE.z - 3); esc.add(cielo);
  // Haces de luz
  const suma = (fs: string) => new T.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, vertexShader: 'varying vec2 q; varying vec3 vW,vN; void main(){ q=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: fs });
  const haz = new T.Mesh(new T.CylinderGeometry(1, 2.5, 30, 64, 1, true), suma('uniform float uBreI,uT; uniform vec3 uCam; varying vec2 q; varying vec3 vW,vN; void main(){ float f=abs(dot(normalize(vN),normalize(uCam-vW))); float r=.55+.45*sin(q.x*75.+uT*.35)*sin(q.x*31.-uT*.22); gl_FragColor=vec4(vec3(1.,.4,.22)*pow(q.y,1.6)*f*r*.5*uBreI,1.); }')); haz.position.set(BRE.x, 18, BRE.z); esc.add(haz);
  // Onda del generador
  const bola = new T.Mesh(new T.SphereGeometry(1, 64, 40), suma('uniform float uOndaA; uniform vec3 uCam; varying vec3 vW,vN; void main(){ float f=1.-abs(dot(normalize(vN),normalize(uCam-vW))); gl_FragColor=vec4((vec3(.2,1.,.45)*(.035+pow(f,3.)*.75)+vec3(1.)*pow(f,10.)*.8)*uOndaA,1.); }')); bola.position.copy(ORI); esc.add(bola);

  /* Enjambre */
  const N = 280, datos = (n: number) => new T.InstancedBufferAttribute(new Float32Array(n * 3), 3);
  const g1 = maquina(false), d1 = datos(N); g1.setAttribute('aDat', d1); const enj = new T.InstancedMesh(g1, mat('BICHO'), N); enj.frustumCulled = false; esc.add(enj);
  const g2 = maquina(true), d2 = datos(1); g2.setAttribute('aDat', d2); const jefe = new T.InstancedMesh(g2, mat('BICHO'), 1); jefe.frustumCulled = false; esc.add(jefe);
  // Halos: ojos, disparos y chispas
  const NH = N + 60, hp = new Float32Array(NH * 3), hc = new Float32Array(NH * 4), hg = new T.BufferGeometry(); hg.setAttribute('position', new T.BufferAttribute(hp, 3)); hg.setAttribute('c', new T.BufferAttribute(hc, 4));
  const matHalo = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { k: { value: 720 } }, vertexShader: 'attribute vec4 c; uniform float k; varying vec3 v; void main(){ v=c.rgb; vec4 m=modelViewMatrix*vec4(position,1.); gl_PointSize=min(c.a*k/max(.5,-m.z),k*.9); gl_Position=projectionMatrix*m; }', fragmentShader: 'varying vec3 v; void main(){ float r=length(gl_PointCoord-.5)*2.; float a=max(0.,1.-r); gl_FragColor=vec4(v*(a*a*a*1.4),1.); }' }), hal = new T.Points(hg, matHalo); hal.frustumCulled = false; esc.add(hal);
  // Trazadoras, cascotes y torretas
  const barra = (n: number, mm: T.Material) => { const o = new T.InstancedMesh<T.BufferGeometry>(new T.BoxGeometry(1, 1, 1), mm, n); o.frustumCulled = false; esc.add(o); return o; };
  const NT = 48, traz = barra(NT, new T.MeshBasicMaterial({ color: 0xffd27a, transparent: true, blending: T.AdditiveBlending, depthWrite: false })), NC = 60, casc = barra(NC, new T.MeshBasicMaterial({ color: 0x2a1512 }));
  const TOR = [0.9, 1.75, 2.5, 3.9, 4.55, 5.5].map((a): V3 => [Math.cos(a) * (R - 1.1), 1.2 + PASO + 0.2, Math.sin(a) * (R - 1.1)]);
  const tm = new Malla(); for (const en of TOR) tm.torno([[0.9, 0], [0.7, 0.5], [0.5, 0.9], [0, 1.1]], 10, claro, { en }); pon(tm);
  const can = barra(12, mat()); can.geometry.dispose(); can.geometry = (() => { const m = new Malla(); m.caja([0, 0, 0.9], [0.16, 0.16, 1.9], claro); return m.geo(); })();

  const O = new T.Object3D(), A = new T.Vector3(), B = new T.Vector3(), V = new T.Vector3(), desde = (i: number) => (i < 5 ? -1 : Math.pow(i / N, 0.56) * 0.97);
  // Dónde está la máquina i: sale por la brecha y se queda dando vueltas a la sala
  function sitio(i: number, E: EstadoSala, df: number, out: T.Vector3) {
    const t = E.t + df, f = E.f + (E.fin ? df : 0), gana = E.fin === 'gana', pierde = E.fin === 'pierde';
    const dir = azar(i, 1) < 0.62 ? 1 : -1, w = dir * (0.2 + azar(i, 2) * 0.24), rr = 7 + 14.5 * Math.sqrt(azar(i, 3)), y0 = 5.5 + azar(i, 4) * 18.5;
    const edad = (E.p - desde(i)) * E.seg + (E.fin ? f : df); let u = i < 5 ? 1 : suave(0, 5.5 + azar(i, 6) * 2, edad), a = azar(i, 5) * TAU + w * t, muerto = 0, y = y0 + Math.sin(t * 0.8 + i) * 1.1, vis = edad > 0 || i < 5;
    if (pierde) { a += w * 0.9 * f; y = mezcla(y, 4 + azar(i, 8) * 15, suave(0, 4, f)); }
    const r = rr * (1 + 0.1 * Math.sin(t * 0.6 + i * 2));
    if (gana) {
      const hit = 0.35 + rr / 26, q = f - hit; if (q > 0) {
        if (azar(i, 9) < 0.16 && u > 0.9) { muerto = 1; a -= w * q * 0.7; y = Math.max(0.3 + azar(i, 11), y - q * q * 8); }
        else { a += w * 2.4 * q * q * 0.5; u *= 1 - suave(azar(i, 10) * 0.8, 2.4 + azar(i, 10) * 1.8, q); if (u < 0.003) vis = false; }
      }
    }
    const e = u * u * (3 - 2 * u), dz = pierde ? 7 * suave(1.5, 4, f) : 0, g = Math.pow(1 - e, 1.4);
    out.set(mezcla(Math.cos(a) * r, BRE.x + (azar(i, 12) - 0.5) * 3, g), mezcla(y, 41, Math.pow(1 - e, 1.7)), mezcla(Math.sin(a) * r * (Math.sin(a) > 0 ? 0.84 : 1.1) - dz, BRE.z + (azar(i, 13) - 0.5) * 3, g));
    return vis ? 1 + muerto : 0;
  }
  function pinta(E: EstadoSala) {
    const gana = E.fin === 'gana' ? E.f : 0, pierde = E.fin === 'pierde' ? E.f : 0, verde = suave(0.5, 2.6, gana), dese = suave(2.6, 6, gana);
    U.uT.value = E.t; U.uVerde.value = verde; U.uHueco.value = 1.3 + 5.9 * Math.pow(E.p, 0.75) * (1 - 0.35 * dese) + 2 * suave(0, 3, pierde);
    U.uBreI.value = (0.75 + 0.45 * E.p + 0.06 * Math.sin(E.t * 7)) * (1 - 0.94 * dese) * (1 - 0.45 * suave(2, 5, pierde)); U.uOsc.value = (1 - 0.5 * suave(0.5, 4.5, pierde)) * (E.fin ? 1 : 0.92 + 0.14 * Math.sin(E.t * (2 + E.p * 3.5)));
    U.uApaga.value = pierde || -9; U.uOnda.value = gana ? (gana - 0.25) * 21 : -99; U.uOndaA.value = gana ? suave(0.2, 0.35, gana) * (1 - suave(1.5, 2.3, gana)) : 0;
    bola.visible = U.uOndaA.value > 0.001 && U.uOnda.value > 0; bola.scale.setScalar(Math.max(0.01, U.uOnda.value));
    const hh = U.uHueco.value; haz.scale.set(hh, 1, hh);
    const pul = 0.75 + 0.25 * Math.sin(E.t * 5), nv = pierde ? 1 - suave(1.6, 2.4, pierde) : 1; nucleo.material.color.setRGB((0.25 + 0.6 * verde) * pul * nv, (0.95) * pul * nv, (0.5 + 0.3 * verde) * pul * nv);
    const tem = E.fin ? (pierde && pierde < 5 ? 0.09 : gana > 0.2 && gana < 1.4 ? 0.12 : 0) : Math.max(0, E.p - 0.55) * 0.09;
    cam.position.set(CAM.x + Math.sin(E.t * 0.21) * 2.2 + Math.sin(E.t * 43) * tem, CAM.y + Math.sin(E.t * 0.17) * 0.7 + Math.cos(E.t * 39) * tem, CAM.z); cam.lookAt(Math.sin(E.t * 0.13) * 1.2, 14.4, 0); U.uCam.value.copy(cam.position);
    let nh = 0; const halo = (p: T.Vector3, rr: number, gg: number, bb: number, z: number) => { if (nh >= NH) return; hp.set([p.x, p.y, p.z], nh * 3); hc.set([rr, gg, bb, z], nh * 4); nh++; };
    // Solo se dibujan las que están en la sala (y menos si el equipo va justo).
    let nb = 0;
    for (let i = 0; i < N; i++) {
      if (azar(i, 21) > parte) continue;
      const e = sitio(i, E, 0, A);
      if (!e) continue;
      sitio(i, E, 0.06, B);
      if (B.distanceToSquared(A) < 1e-7) B.z += 0.1;
      O.position.copy(A);
      O.up.set(0, 1, 0);
      O.scale.setScalar(0.62 + azar(i, 14) * 0.42);
      O.lookAt(B);
      if (e === 2) O.rotation.x += 0.9 + i;
      else {
        O.rotateZ(Math.sin(E.t * 0.9 + i) * 0.35);
        // Los ojos brillan cuando miran a la clase.
        V.subVectors(B, A).normalize();
        const k = suave(-0.15, 0.7, V.dot(B.copy(cam.position).sub(A).normalize()));
        A.addScaledVector(V, 1.05 * O.scale.x);
        if (k > 0) halo(A, k, 0.16 * k, 0.09 * k, 1.7);
      }
      O.updateMatrix();
      enj.setMatrixAt(nb, O.matrix);
      d1.setXYZ(nb++, i * 1.7, 0, e === 2 ? 0 : 1);
    }
    enj.count = nb;
    enj.instanceMatrix.needsUpdate = true;
    d1.needsUpdate = true;
    // La que se planta delante
    const q = suave(2.1, 4.6, pierde); jefe.visible = q > 0; if (q > 0) { V.set(mezcla(6, 0.5, q) + Math.sin(E.t * 0.8) * 0.18, mezcla(30, 9.7, Math.sqrt(q)) + Math.sin(E.t * 1.2) * 0.15, mezcla(-8, 21.2, q)); O.position.copy(V); O.scale.setScalar(1.5); B.copy(cam.position); B.y -= 2.6; O.lookAt(B); O.rotateZ(Math.sin(E.t * 0.7) * 0.08); O.updateMatrix(); jefe.setMatrixAt(0, O.matrix); jefe.instanceMatrix.needsUpdate = true; d2.setXYZ(0, 0, suave(3, 4.8, pierde), 1); d2.needsUpdate = true; A.copy(B).sub(V).normalize().multiplyScalar(1.7).add(V); halo(A, 0.5, 0.06, 0.04, 2.2); }
    // Defensas
    const def = !gana && !(pierde > 1.8);
    for (let i = 0; i < NT; i++) {
      const [x, y, z] = TOR[i % 6], fr = E.t * 1.5 + azar(i, 1), k = Math.floor(fr), u = fr - k; const ok = def && azar(k, i + 5) < 0.35 + E.p * 0.65;
      if (!ok) O.scale.setScalar(0.0001); else { A.set(x, y + 1, z); B.set((azar(k, i) - 0.5) * 22, 14 + azar(k, i + 1) * 14, (azar(k, i + 2) - 0.5) * 22 - 3); if (u < 0.12) halo(A, 1, 0.7, 0.3, 2.2); O.position.lerpVectors(A, B, u * 1.25); O.up.set(0, 1, 0); O.lookAt(B); O.scale.set(0.06, 0.06, 1.7); if (u > 0.82 && nh < NH) { halo(B, 1, 0.5, 0.2, 3.4 * (1 - u) * 5); } }
      O.updateMatrix(); traz.setMatrixAt(i, O.matrix);
    }
    traz.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < 12; i++) { const [x, y, z] = TOR[i >> 1]; A.set(Math.sin(E.t * 0.7 + (i >> 1) * 2) * 9, 20, Math.cos(E.t * 0.5 + (i >> 1)) * 7); O.position.set(x, y + 0.95, z); O.scale.setScalar(1); O.lookAt(A); O.translateX(i % 2 ? 0.2 : -0.2); O.updateMatrix(); can.setMatrixAt(i, O.matrix); } can.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < NC; i++) { const u = (E.t * (0.28 + azar(i, 1) * 0.12) + azar(i, 2)) % 1, a = azar(i, 3) * TAU, on = azar(i, 7) < 0.15 + E.p && !(gana > 3); O.position.set(BRE.x + Math.cos(a) * hh * (0.8 + u * 0.5), 32 - u * u * 34, BRE.z + Math.sin(a) * hh * (0.8 + u * 0.5)); O.rotation.set(E.t * 2 + i, E.t * 1.4, i); O.scale.setScalar(on ? 0.12 + azar(i, 5) * 0.5 : 0.0001); O.updateMatrix(); casc.setMatrixAt(i, O.matrix); } casc.instanceMatrix.needsUpdate = true;
    A.set(0, 10.5, 0); halo(A, 0.12 * nv, (0.5 + 0.5 * verde) * nv, 0.22 * nv, 9 + 8 * verde); A.set(BRE.x, 32, BRE.z); halo(A, 0.55 * U.uBreI.value, 0.2 * U.uBreI.value, 0.1 * U.uBreI.value, 9 + hh * 4.5);
    hg.setDrawRange(0, nh); hg.attributes.position.needsUpdate = true; hg.attributes.c.needsUpdate = true;
    ren.render(esc, cam);
  }
  /** `nitidez`: píxeles por píxel CSS. `cuantas`: qué parte del enjambre se dibuja. */
  function mide(w: number, h: number, nitidez: number, cuantas: number) {
    ren.setPixelRatio(nitidez);
    ren.setSize(w, h, false);
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
    matHalo.uniforms.k.value = h * nitidez;
    parte = cuantas;
  }
  function tira() {
    esc.traverse((o) => {
      if (!(o instanceof T.Mesh || o instanceof T.Points)) return;
      o.geometry.dispose();
      (o.material as T.Material).dispose();
    });
    ren.dispose();
    ren.forceContextLoss();
  }
  return { pinta, mide, tira };
}
