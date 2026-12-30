// En el terminal no se copia ni se pega: los alumnos escriben las órdenes
// (decisión del profesor, 28/12/2026). SinCopiar.tsx usa lo mismo para el resto del juego.

/** Eventos del navegador que copian, cortan, pegan, arrastran texto o abren el menú con esas opciones. */
const EVENTOS = ['copy', 'cut', 'paste', 'contextmenu', 'dragstart', 'dragover', 'drop'] as const;

/** Pegar y soltar texto según el navegador (teclados de móvil incluidos). */
const ENTRADAS = ['insertFromPaste', 'insertFromPasteAsQuotation', 'insertFromDrop', 'insertFromYank'];

/**
 * Corta el portapapeles en `el` y en todo lo que contiene. Escucha en la fase de captura para
 * llegar antes que xterm.js. Devuelve la función que lo deshace.
 */
export function bloquearPortapapeles(el: EventTarget): () => void {
  const cortar = (e: Event) => {
    e.preventDefault();
    e.stopPropagation();
  };
  const entrada = (e: Event) => {
    if (ENTRADAS.includes((e as InputEvent).inputType)) cortar(e);
  };
  for (const t of EVENTOS) el.addEventListener(t, cortar, { capture: true });
  el.addEventListener('beforeinput', entrada, { capture: true });
  return () => {
    for (const t of EVENTOS) el.removeEventListener(t, cortar, { capture: true });
    el.removeEventListener('beforeinput', entrada, { capture: true });
  };
}

/**
 * Impide seleccionar texto de xterm.js con el ratón (arrastrar, doble clic, Mayús + clic). El clic
 * solo sirve para llevar el foco al terminal. La rueda y la barra de desplazamiento siguen igual.
 */
export function bloquearSeleccion(el: EventTarget, enfocar: () => void): () => void {
  const pulsar = (e: Event) => {
    e.preventDefault();
    e.stopPropagation();
    enfocar();
  };
  el.addEventListener('mousedown', pulsar, { capture: true });
  return () => el.removeEventListener('mousedown', pulsar, { capture: true });
}
