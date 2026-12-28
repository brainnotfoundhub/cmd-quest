import { describe, expect, it, vi } from 'vitest';
import { bloquearPortapapeles, bloquearSeleccion } from '../../src/ui/terminal/sinPortapapeles';

const lanzar = (el: EventTarget, tipo: string, extra: object = {}) => {
  const e = Object.assign(new Event(tipo, { cancelable: true }), extra);
  el.dispatchEvent(e);
  return e.defaultPrevented;
};

describe('sin copiar ni pegar en el terminal', () => {
  it.each(['copy', 'cut', 'paste', 'contextmenu', 'dragstart', 'dragover', 'drop'])('corta %s', (tipo) => {
    const el = new EventTarget();
    const quitar = bloquearPortapapeles(el);
    expect(lanzar(el, tipo)).toBe(true);
    quitar();
    expect(lanzar(el, tipo)).toBe(false);
  });
  it('deja escribir, pero no la entrada que viene de pegar o soltar', () => {
    const el = new EventTarget();
    bloquearPortapapeles(el);
    expect(lanzar(el, 'beforeinput', { inputType: 'insertText' })).toBe(false);
    expect(lanzar(el, 'beforeinput', { inputType: 'insertFromPaste' })).toBe(true);
    expect(lanzar(el, 'beforeinput', { inputType: 'insertFromDrop' })).toBe(true);
  });
  it('el clic no selecciona: solo lleva el foco al terminal', () => {
    const el = new EventTarget();
    const enfocar = vi.fn();
    bloquearSeleccion(el, enfocar);
    expect(lanzar(el, 'mousedown')).toBe(true);
    expect(enfocar).toHaveBeenCalledOnce();
  });
});
