// Sonido del proyector. El navegador no deja sonar nada hasta que se pulsa algo en la página, así que
// hay un botón: activa el sonido si está bloqueado y, después, sirve para silenciarlo.

import { useCallback, useEffect, useRef, useState } from 'react';
import type { Guion } from '../../game/alerta';
import { Musica } from './musica';

const CLAVE = 'cmdq:proyector:silencio';
const leeSilencio = () => {
  try {
    return localStorage.getItem(CLAVE) === '1';
  } catch {
    return false;
  }
};

export interface Sonido {
  estado: 'bloqueado' | 'suena' | 'silencio';
  pulsa: () => void;
  /** Lo que va pasando en la alerta; sin alerta no se llama. */
  sigue: (g: Guion) => void;
  /** La alerta ya no está en pantalla. */
  para: () => void;
}

/** `null` si el navegador no tiene audio. */
export function useSonido(): Sonido | null {
  const [silencio, setSilencio] = useState(leeSilencio);
  const [listo, setListo] = useState(false);
  const ctx = useRef<AudioContext | null>(null);
  const musica = useRef<Musica | null>(null);
  const callado = useRef(silencio);
  /** Si estaba bloqueado al empezar la pulsación, que es la que lo abre: el botón no debe silenciarlo. */
  const abriendo = useRef(false);

  useEffect(() => {
    if (typeof AudioContext === 'undefined') return;
    const c = new AudioContext();
    ctx.current = c;
    const mira = () => setListo(c.state === 'running');
    c.addEventListener('statechange', mira);
    mira();
    // Cualquier pulsación en la página vale para desbloquearlo.
    const abre = () => {
      abriendo.current = c.state !== 'running';
      if (abriendo.current) void c.resume().catch(() => {});
    };
    window.addEventListener('pointerdown', abre);
    window.addEventListener('keydown', abre);
    return () => {
      window.removeEventListener('pointerdown', abre);
      window.removeEventListener('keydown', abre);
      c.removeEventListener('statechange', mira);
      ctx.current = null;
      musica.current = null;
      void c.close().catch(() => {});
    };
  }, []);

  const sigue = useCallback((g: Guion) => {
    const c = ctx.current;
    if (!c || c.state !== 'running') return;
    if (!musica.current) {
      musica.current = new Musica(c);
      if (callado.current) musica.current.calla(c.currentTime);
    }
    musica.current.sigue(c.currentTime, g);
  }, []);

  const para = useCallback(() => {
    if (ctx.current) musica.current?.para(ctx.current.currentTime);
    musica.current = null;
  }, []);

  if (typeof AudioContext === 'undefined') return null;
  const pulsa = () => {
    const c = ctx.current;
    if (!c) return;
    const nuevo = !abriendo.current && !silencio;
    if (c.state !== 'running') void c.resume().catch(() => {});
    callado.current = nuevo;
    setSilencio(nuevo);
    if (nuevo) musica.current?.calla(c.currentTime);
    else musica.current?.suena(c.currentTime);
    try {
      localStorage.setItem(CLAVE, nuevo ? '1' : '0');
    } catch {
      // Sin almacenamiento: solo dura esta visita.
    }
  };
  return { estado: silencio ? 'silencio' : listo ? 'suena' : 'bloqueado', pulsa, sigue, para };
}
