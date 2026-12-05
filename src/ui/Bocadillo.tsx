// Bocadillo del Tutor encima de la consola (como el diálogo de una misión de un juego).
// El texto aparece poco a poco; Espacio, Enter o un clic lo muestran entero. Al terminar sale el
// botón para seguir. Con `prefers-reduced-motion` el texto sale entero desde el principio.

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AVATAR_TUTOR, TUTOR_NAME } from '../config';
import { Avatar } from './avatar/Avatar';
import { movimientoReducido } from './movimiento';
import { caracteresEn, repartir } from './tecleo';
import { Texto } from './Texto';
import './Bocadillo.css';

interface Props {
  /** Cambia en cada paso (vuelve a empezar el tecleo). */
  id: string;
  etiqueta: string;
  texto: string;
  boton: string;
  alSeguir: () => void;
  /** Avisa de cuándo termina de hablar (para el texto del bloqueo de la consola). */
  alTerminarDeHablar?: (terminado: boolean) => void;
}

/** Nodos de texto del contenido, en orden de lectura. */
function nodosDeTexto(raiz: HTMLElement): Text[] {
  const nodos: Text[] = [];
  const it = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
  for (let n = it.nextNode(); n; n = it.nextNode()) nodos.push(n as Text);
  return nodos;
}

export function Bocadillo({ id, etiqueta, texto, boton, alSeguir, alTerminarDeHablar }: Props) {
  const contenido = useRef<HTMLDivElement>(null);
  const [terminado, setTerminado] = useState(() => movimientoReducido());
  const terminar = useRef<() => void>(() => setTerminado(true));
  const avisar = useRef(alTerminarDeHablar);
  useLayoutEffect(() => {
    avisar.current = alTerminarDeHablar;
  });

  useEffect(() => {
    avisar.current?.(terminado);
  }, [terminado]);

  // Tecleo: se guardan los textos completos, se vacían y se van rellenando.
  useLayoutEffect(() => {
    const raiz = contenido.current;
    if (!raiz || movimientoReducido()) return;
    const nodos = nodosDeTexto(raiz);
    const completos = nodos.map((n) => n.data);
    const bloques = Array.from(raiz.children) as HTMLElement[];
    const inicioBloque = bloques.map((b) => {
      let antes = 0;
      for (const [k, n] of nodos.entries()) {
        if (b.contains(n)) return antes;
        antes += completos[k].length;
      }
      return antes;
    });
    const total = completos.reduce((s, t) => s + t.length, 0);
    let id = 0;
    const mostrar = (n: number) => {
      const visibles = repartir(
        completos.map((t) => t.length),
        n,
      );
      nodos.forEach((nodo, k) => {
        const t = completos[k].slice(0, visibles[k]);
        if (nodo.data !== t) nodo.data = t;
      });
      // Un bloque (párrafo, código) no ocupa sitio hasta que empieza a escribirse.
      bloques.forEach((b, k) => (b.style.display = n > inicioBloque[k] || k === 0 ? '' : 'none'));
      // Y un código en línea vacío tampoco (se vería su recuadro).
      for (const c of raiz.querySelectorAll<HTMLElement>('code')) c.style.visibility = c.textContent ? '' : 'hidden';
    };
    const fin = () => {
      cancelAnimationFrame(id);
      mostrar(total);
      setTerminado(true);
    };
    terminar.current = fin;
    const t0 = performance.now();
    const paso = (t: number) => {
      const n = caracteresEn(t - t0);
      if (n >= total) return fin();
      mostrar(n);
      id = requestAnimationFrame(paso);
    };
    mostrar(0);
    id = requestAnimationFrame(paso);
    return () => {
      cancelAnimationFrame(id);
      mostrar(total);
    };
  }, [id]);

  // Espacio o Enter mientras habla: mostrar todo el texto.
  useEffect(() => {
    if (terminado) return;
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== ' ' && e.key !== 'Enter') return;
      e.preventDefault();
      e.stopPropagation();
      terminar.current();
    };
    window.addEventListener('keydown', tecla, true);
    return () => window.removeEventListener('keydown', tecla, true);
  }, [terminado]);

  return (
    <div
      className={`bocadillo${terminado ? '' : ' bocadillo--hablando'}`}
      role="dialog"
      aria-label={`Habla el ${TUTOR_NAME}`}
      onClick={() => {
        if (!terminado) terminar.current();
      }}
    >
      <div className="bocadillo__avatar">
        <Avatar variante={AVATAR_TUTOR} hablando={!terminado} ancho={180} />
      </div>
      <div className="bocadillo__cuerpo">
        <p className="bocadillo__nombre">
          {TUTOR_NAME} <small>{etiqueta}</small>
        </p>
        <div className="bocadillo__texto" ref={contenido} aria-hidden="true">
          <Texto key={id} md={texto} />
        </div>
        <div className="bocadillo__pie">
          {terminado ? (
            <button type="button" className="boton" onClick={alSeguir} autoFocus>
              {boton} ▸
            </button>
          ) : (
            <span>Pulsa Espacio o haz clic para verlo todo</span>
          )}
        </div>
      </div>
      {/* Para lectores de pantalla, el texto completo de una vez. */}
      <div className="visualmente-oculto">
        <Texto md={texto} />
      </div>
    </div>
  );
}
