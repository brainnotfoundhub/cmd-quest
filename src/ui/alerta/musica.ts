// Música de la Alerta roja, compuesta para el juego y tocada aquí mismo: no hay ficheros de sonido.
// Tensión que crece con el tiempo gastado, sirena de alarma, tictac en los últimos segundos y dos finales.

import type { Guion } from '../../game/alerta';
import { azar } from './sala/azar';

const nota = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
/** Bajo obstinado en re menor, con el semitono que no deja descansar. */
const BAJO = [38, 38, 38, 39, 38, 38, 41, 39, 38, 38, 38, 39, 38, 44, 43, 39];
const ARPEGIO = [62, 65, 68, 69, 74, 69, 68, 65];
/** Se programa este rato por delante. */
const ADELANTO = 0.4;
const SIRENA_CADA = 30;
export const ULTIMOS_MS = 10_000;

export class Musica {
  private readonly bus: GainNode;
  private readonly todo: GainNode;
  private readonly ruido: AudioBuffer;
  /** Hora de audio del próximo dieciseisavo y cuántos van. */
  private proximo = 0;
  private paso = 0;
  private sirena = -Infinity;
  private segundo = -1;
  private fin: Guion['fin'] = null;
  private fondo: { notas: OscillatorNode[]; filtro: BiquadFilterNode } | null = null;
  private readonly ctx: BaseAudioContext;

  constructor(ctx: BaseAudioContext) {
    this.ctx = ctx;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.ratio.value = 5;
    this.todo = ctx.createGain();
    this.todo.gain.value = 0.6;
    this.todo.connect(comp).connect(ctx.destination);
    this.bus = ctx.createGain();
    this.bus.connect(this.todo);
    this.ruido = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = this.ruido.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = azar(i, 1) * 2 - 1;
  }

  /** Se llama varias veces por segundo con la hora de audio y cómo va la alerta. */
  sigue(ahora: number, g: Guion): void {
    if (g.fin) {
      if (this.fin !== g.fin) this.termina(ahora, g);
      this.fin = g.fin;
      return;
    }
    if (this.fin) {
      // Otra alerta: vuelve a empezar.
      this.fin = null;
      this.bus.gain.cancelScheduledValues(ahora);
    }
    this.zumbido(ahora, g);
    // Empieza contenida y va subiendo.
    this.bus.gain.setTargetAtTime(0.45 + 0.55 * g.p, ahora, 0.3);
    // Tras una pausa (pestaña oculta) sigue desde ahora, sin recuperar lo que no sonó.
    if (this.proximo < ahora) this.proximo = ahora + 0.05;
    const ultimos = g.quedaMs <= ULTIMOS_MS;
    if (ahora - this.sirena > (ultimos ? 5 : SIRENA_CADA)) {
      this.sirena = ahora;
      this.alarma(ahora + 0.05, g.p === 0 || !ultimos ? 3 : 2, ultimos ? 0.1 : 0.17);
    }
    const s = Math.ceil(g.quedaMs / 1000);
    if (ultimos && s > 0 && s !== this.segundo) {
      this.tono(ahora + 0.01, 1760, 0.07, 0.16, 'square', 5000);
      if (s <= 5) this.tono(ahora + 0.13, 1760, 0.07, 0.12, 'square', 5000);
    }
    this.segundo = s;
    while (this.proximo < ahora + ADELANTO) {
      this.compas(this.proximo, this.paso++, g.p, ultimos);
      this.proximo += 60 / (ultimos ? 152 : 92 + 46 * g.p) / 4;
    }
  }

  calla(ahora: number): void {
    this.todo.gain.setTargetAtTime(0, ahora, 0.05);
  }

  /** Se queda en silencio del todo: ya no se vuelve a usar. */
  para(ahora: number): void {
    this.calla(ahora);
    this.paraFondo(ahora + 0.5);
  }

  suena(ahora: number): void {
    this.todo.gain.setTargetAtTime(0.6, ahora, 0.05);
  }

  private compas(t: number, n: number, p: number, ultimos: boolean): void {
    const i = n % 16;
    if (i % 2 === 0) this.tono(t, nota(BAJO[(n >> 1) % 16]), 0.17, 0.3, 'sawtooth', 260 + 900 * p);
    if (i % 8 === 0 || (p > 0.6 && i % 4 === 0)) this.bombo(t, 0.75);
    if (p > 0.3 && (i === 6 || i === 14)) this.bombo(t, 0.35, 95);
    if (p > 0.45 && i % 2 === 1) this.golpe(t, 0.035, 0.04 + 0.05 * p, 7000);
    if (p > 0.2 && i % 8 === 4) this.golpe(t, 0.13, 0.1 + 0.1 * p, 1900);
    if (p > 0.5 || ultimos) this.tono(t, nota(ARPEGIO[n % 8] + (ultimos ? 12 : 0)), 0.09, 0.05 + 0.05 * p, 'square', 1500 + 1800 * p);
    // Cuerdas en semitono, cada cuatro compases
    if (n % 64 === 32) for (const m of [62, 63, 69]) this.crece(t, nota(m), 3.2, 0.05 + 0.04 * p);
  }

  /** Fondo grave continuo que se va abriendo. */
  private zumbido(t: number, g: Guion): void {
    if (!this.fondo) {
      const filtro = this.ctx.createBiquadFilter();
      filtro.type = 'lowpass';
      const vol = this.ctx.createGain();
      vol.gain.setValueAtTime(0, t);
      vol.gain.linearRampToValueAtTime(0.16, t + 1.5);
      const notas = [[26, -6], [26, 7], [38, 4]].map(([m, c]) => {
        const o = this.ctx.createOscillator();
        o.type = 'sawtooth';
        o.frequency.value = nota(m);
        o.detune.value = c;
        o.connect(filtro);
        o.start(t);
        return o;
      });
      filtro.connect(vol).connect(this.bus);
      this.fondo = { notas, filtro };
    }
    this.fondo.filtro.frequency.setTargetAtTime(140 + 520 * g.p, t, 0.5);
  }

  private paraFondo(t: number): void {
    this.fondo?.notas.forEach((o) => o.stop(t));
    this.fondo = null;
  }

  /** Sirena de dos tonos que se deslizan. */
  private alarma(t: number, veces: number, vol: number): void {
    const o = this.ctx.createOscillator();
    const f = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    o.type = 'sawtooth';
    f.type = 'bandpass';
    f.frequency.value = 900;
    f.Q.value = 0.8;
    g.gain.setValueAtTime(0, t);
    for (let i = 0; i < veces; i++) {
      const a = t + i * 1.15;
      o.frequency.setValueAtTime(390, a);
      o.frequency.linearRampToValueAtTime(780, a + 0.75);
      g.gain.linearRampToValueAtTime(vol, a + 0.06);
      g.gain.setValueAtTime(vol, a + 0.8);
      g.gain.linearRampToValueAtTime(0, a + 1);
    }
    o.connect(f).connect(g).connect(this.bus);
    o.start(t);
    o.stop(t + veces * 1.15);
  }

  private termina(t: number, g: Guion): void {
    this.bus.gain.cancelScheduledValues(t);
    this.bus.gain.setTargetAtTime(0, t, g.fin === 'gana' ? 0.12 : 0.3);
    this.paraFondo(t + 3);
    this.proximo = 0;
    this.paso = 0;
    this.sirena = -Infinity;
    // Al abrir la página con todo acabado no suena nada.
    if (g.f > 3) return;
    const a = t + 0.25;
    this.bombo(a, 1, 60, this.todo);
    if (g.fin === 'gana') {
      // La onda verde y, con las máquinas huyendo, un acorde mayor que se abre.
      this.barrido(a, 1.8, 300, 6000, 0.3);
      [38, 50, 57, 62, 66, 69, 74].forEach((m, i) => this.crece(a + 0.5 + i * 0.16, nota(m), 9 - i * 0.16, 0.16, this.todo));
      [74, 78, 81, 86].forEach((m, i) => this.tono(a + 2.2 + i * 0.22, nota(m), 1.6, 0.2, 'triangle', 6000, this.todo));
    } else {
      // Zion se apaga: caída, acorde roto y un gruñido grave cuando la máquina se planta delante.
      this.barrido(a, 2.4, 3000, 90, 0.35);
      for (const m of [38, 39, 44, 50, 51]) this.crece(a + 0.2, nota(m), 6, 0.08, this.todo);
      this.bombo(a + 2.2, 0.9, 50, this.todo);
      this.bombo(a + 4.3, 1, 45, this.todo);
      this.crece(a + 4.3, nota(26), 3.5, 0.22, this.todo);
      this.crece(a + 4.3, nota(27), 3.5, 0.18, this.todo);
    }
  }

  private envolvente(t: number, ataque: number, dura: number, vol: number, sale: AudioNode): GainNode {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + ataque);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dura);
    g.connect(sale);
    return g;
  }

  private tono(t: number, hz: number, dura: number, vol: number, tipo: OscillatorType, corte: number, sale: AudioNode = this.bus): void {
    const o = this.ctx.createOscillator();
    const f = this.ctx.createBiquadFilter();
    o.type = tipo;
    o.frequency.value = hz;
    f.type = 'lowpass';
    f.frequency.value = corte;
    f.Q.value = 3;
    o.connect(f).connect(this.envolvente(t, 0.006, dura, vol, sale));
    o.start(t);
    o.stop(t + dura + 0.02);
  }

  /** Nota larga que entra poco a poco. */
  private crece(t: number, hz: number, dura: number, vol: number, sale: AudioNode = this.bus): void {
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(500, t);
    f.frequency.linearRampToValueAtTime(2400, t + dura * 0.5);
    f.connect(this.envolvente(t, dura * 0.35, dura, vol, sale));
    for (const c of [-7, 7]) {
      const o = this.ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = hz;
      o.detune.value = c;
      o.connect(f);
      o.start(t);
      o.stop(t + dura + 0.02);
    }
  }

  private bombo(t: number, vol: number, hz = 48, sale: AudioNode = this.bus): void {
    const o = this.ctx.createOscillator();
    o.frequency.setValueAtTime(hz * 3.2, t);
    o.frequency.exponentialRampToValueAtTime(hz, t + 0.09);
    o.connect(this.envolvente(t, 0.004, sale === this.bus ? 0.32 : 1.4, vol, sale));
    o.start(t);
    o.stop(t + 1.5);
  }

  private golpe(t: number, dura: number, vol: number, hz: number): void {
    const s = this.ctx.createBufferSource();
    const f = this.ctx.createBiquadFilter();
    s.buffer = this.ruido;
    f.type = hz > 4000 ? 'highpass' : 'bandpass';
    f.frequency.value = hz;
    s.connect(f).connect(this.envolvente(t, 0.002, dura, vol, this.bus));
    s.start(t, 0.1);
    s.stop(t + dura + 0.02);
  }

  private barrido(t: number, dura: number, de: number, a: number, vol: number): void {
    const s = this.ctx.createBufferSource();
    const f = this.ctx.createBiquadFilter();
    s.buffer = this.ruido;
    s.loop = true;
    f.type = 'bandpass';
    f.Q.value = 1.2;
    f.frequency.setValueAtTime(de, t);
    f.frequency.exponentialRampToValueAtTime(a, t + dura);
    s.connect(f).connect(this.envolvente(t, 0.08, dura, vol, this.todo));
    s.start(t);
    s.stop(t + dura + 0.02);
  }
}
