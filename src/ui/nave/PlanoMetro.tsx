// Mapa de misiones como plano de metro. La ciudad del fondo va en un lienzo; las vías, en SVG, y las
// estaciones son botones normales, para poder recorrerlas con el teclado y el lector de pantalla.

import { type CSSProperties, useEffect, useRef } from 'react';
import { movimientoReducido } from '../movimiento';
import { Ciudad, vaivenEnReposo } from './ciudad';
import './PlanoMetro.css';
import { ESTACIONES, LINEAS, PLANO, type Punto, lineaDe, posicionTren, tramo, trazado } from './redMetro';

export interface Parada {
  numero: number;
  titulo: string;
  estado: 'completada' | 'bloqueada' | 'en-curso' | 'disponible';
  prueba: boolean;
  /** `null` si todavía no se enseña. */
  extra: { titulo: string; hecho: boolean } | null;
}

interface Props {
  paradas: Parada[];
  elegida: number;
  /** Está elegido el reto extra de la parada, no la misión. */
  enExtra: boolean;
  /** Siguiente misión que se puede jugar: allí llama la estación y hacia allí va el tren. */
  siguiente: number | null;
  /** Se está entrando en la parada elegida: el plano se acerca a ella. */
  entrando: boolean;
  alElegir: (numero: number, extra: boolean) => void;
}

const RADIO = 34;
/** Va tan despacio que no necesita más, y así no carga los ordenadores del aula. */
const FPS_CIUDAD = 12;
/** Segundos que tarda la ciudad en seguir al ratón. */
const INERCIA = 3;
const LUZ = { completada: 1, disponible: 0.8, 'en-curso': 0.8, bloqueada: 0.3 };

const en = ([x, y]: Punto): CSSProperties => ({ left: `${(x / PLANO.ancho) * 100}%`, top: `${(y / PLANO.alto) * 100}%` });
const dos = (n: number) => String(n).padStart(2, '0');

export function PlanoMetro({ paradas, elegida, enExtra, siguiente, entrando, alElegir }: Props) {
  const marco = useRef<HTMLDivElement>(null);
  const mapa = useRef<HTMLDivElement>(null);
  const lienzo = useRef<HTMLCanvasElement>(null);
  const estados = paradas.map((p) => p.estado).join();
  const ultima = paradas.reduce((n, p) => (p.estado === 'completada' ? p.numero : n), 0);
  const destino = siguiente ?? ultima;

  useCiudad(marco, mapa, lienzo, estados);

  // En pantallas estrechas el plano se desplaza a los lados: se empieza por la misión elegida.
  useEffect(() => {
    const caja = mapa.current?.parentElement;
    if (caja && caja.scrollWidth > caja.clientWidth) {
      caja.scrollTo({ left: (ESTACIONES[elegida - 1].punto[0] / PLANO.ancho) * caja.scrollWidth - caja.clientWidth / 2 });
    }
    // Solo al abrir el mapa.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const foco = ESTACIONES[elegida - 1].punto;
  return (
    <div ref={marco} className={`plano${entrando ? ' plano--entrando' : ''}`}>
      <div className="plano__zoom" style={{ transformOrigin: `${(foco[0] / PLANO.ancho) * 100}% ${(foco[1] / PLANO.alto) * 100}%` }}>
        <canvas ref={lienzo} className="plano__ciudad" aria-hidden="true" />
        <div className="plano__caja">
          <div ref={mapa} className="plano__mapa">
            <Vias paradas={paradas} destino={destino} />
            <ol className="plano__estaciones">
              {paradas.map((p) => {
                const e = ESTACIONES[p.numero - 1];
                const activa = p.numero === elegida;
                const clases = [
                  'estacion',
                  `estacion--${p.estado}`,
                  `estacion--${e.nombre}`,
                  p.prueba ? 'estacion--prueba' : '',
                  p.numero === siguiente ? 'estacion--llama' : '',
                  activa && !enExtra ? 'estacion--elegida' : '',
                ];
                return (
                  <li key={p.numero} className={clases.join(' ')} style={{ '--linea': lineaDe(p.numero).color } as CSSProperties}>
                    <button
                      type="button"
                      className="estacion__boton"
                      style={en(e.punto)}
                      onClick={() => alElegir(p.numero, false)}
                      aria-pressed={activa && !enExtra}
                      aria-label={`${p.prueba ? 'La Prueba' : `Misión ${p.numero}: ${p.titulo}`} (${p.estado.replace('-', ' ')})`}
                    >
                      <span className="estacion__marca" aria-hidden="true">
                        {dos(p.numero)}
                      </span>
                      <span className="estacion__nombre" aria-hidden="true">
                        {p.titulo}
                      </span>
                    </button>
                    {p.extra && e.ramal && (
                      <button
                        type="button"
                        className={`estacion__extra${p.extra.hecho ? ' estacion__extra--hecho' : ''}${activa && enExtra ? ' estacion__extra--elegido' : ''}`}
                        style={en(e.ramal)}
                        onClick={() => alElegir(p.numero, true)}
                        aria-pressed={activa && enExtra}
                        aria-label={`Reto extra de la misión ${p.numero}: ${p.extra.titulo} (${p.extra.hecho ? 'conseguido' : 'disponible'})`}
                        title="Reto extra"
                      >
                        <span aria-hidden="true">{p.extra.hecho ? '★' : '☆'}</span>
                      </button>
                    )}
                  </li>
                );
              })}
            </ol>
            <Leyenda paradas={paradas} />
          </div>
        </div>
      </div>
      {entrando && (
        <p className="plano__conexion" role="status">
          Conectando con {paradas[elegida - 1].prueba ? 'La Prueba' : `la misión ${dos(elegida)}`}...
        </p>
      )}
    </div>
  );
}

function Vias({ paradas, destino }: { paradas: Parada[]; destino: number }) {
  const tramos = paradas.slice(0, -1).map((p) => ({
    n: p.numero,
    d: trazado(tramo(p.numero), RADIO),
    hecho: p.estado === 'completada',
    color: lineaDe(p.numero + 1).color,
  }));
  return (
    <svg className="plano__vias" viewBox={`0 0 ${PLANO.ancho} ${PLANO.alto}`} aria-hidden="true">
      {/* Sombra sobre la ciudad y funda oscura: las vías van por encima de los tejados. */}
      <g className="via via--sombra" transform="translate(9 15)">
        {tramos.map((t) => (
          <path key={t.n} d={t.d} />
        ))}
      </g>
      <g className="via via--funda">
        {tramos.map((t) => (
          <path key={t.n} d={t.d} />
        ))}
      </g>
      {/* Primero las cerradas, para que en los cruces mande la vía encendida. */}
      {tramos
        .toSorted((a, b) => Number(a.hecho) - Number(b.hecho))
        .map((t) => (
          <g key={t.n} className={`via ${t.hecho ? 'via--abierta' : 'via--cerrada'}`} style={{ stroke: t.color }}>
            {t.hecho && <path className="via__brillo" d={t.d} />}
            <path className="via__color" d={t.d} />
            <path className="via__centro" d={t.d} />
          </g>
        ))}
      {paradas.map((p) => {
        const e = ESTACIONES[p.numero - 1];
        return p.extra && e.ramal ? <path key={p.numero} className="via__ramal" d={trazado([e.punto, e.ramal], 0)} /> : null;
      })}
      {destino > 1 && <Tren tramo={trazado(tramo(destino - 1), RADIO)} />}
    </svg>
  );
}

/** Tren de tres vagones que va y viene entre la última misión hecha y la siguiente. */
function Tren({ tramo: d }: { tramo: string }) {
  const via = useRef<SVGPathElement>(null);
  const tren = useRef<SVGGElement>(null);
  useEffect(() => {
    const camino = via.current;
    if (!camino || !tren.current) return;
    const vagones = [...tren.current.children] as SVGGElement[];
    const largo = camino.getTotalLength();
    const colocar = (u: number) => {
      vagones.forEach((v, i) => {
        const l = Math.min(largo, Math.max(0, u * largo + (i - 1) * 25));
        const a = camino.getPointAtLength(Math.max(0, l - 1));
        const b = camino.getPointAtLength(Math.min(largo, l + 1));
        const giro = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
        v.setAttribute('transform', `translate(${(a.x + b.x) / 2} ${(a.y + b.y) / 2}) rotate(${giro})`);
      });
    };
    colocar(0.5);
    if (movimientoReducido()) return;
    let id = requestAnimationFrame(function paso(t) {
      colocar(posicionTren(t / 1000));
      id = requestAnimationFrame(paso);
    });
    return () => cancelAnimationFrame(id);
  }, [d]);
  return (
    <>
      <path ref={via} d={d} fill="none" stroke="none" />
      <g ref={tren} className="tren">
        {[0, 1, 2].map((i) => (
          <g key={i}>
            <rect className="tren__halo" x={-14} y={-11} width={28} height={22} rx={7} />
            <rect className="tren__vagon" x={-11} y={-8} width={22} height={16} rx={4} />
            {[-7, -1, 5].map((x) => (
              <rect key={x} className="tren__ventana" x={x} y={-4} width={3.6} height={8} />
            ))}
          </g>
        ))}
      </g>
    </>
  );
}

function Leyenda({ paradas }: { paradas: Parada[] }) {
  return (
    <section className="lineas" aria-label="Líneas de la red">
      <h2 className="lineas__titulo">Red de metro</h2>
      <ul>
        {LINEAS.map((l, i) => {
          const suyas = paradas.filter((p) => p.numero >= l.desde && p.numero <= l.hasta);
          const hechas = suyas.filter((p) => p.estado === 'completada').length;
          return (
            <li key={l.nombre} style={{ '--linea': l.color } as CSSProperties}>
              <span className="lineas__numero" aria-hidden="true">
                {i + 1}
              </span>
              <span className="lineas__nombre">{l.nombre}</span>
              <span className="lineas__paradas" role="img" aria-label={`${hechas} de ${suyas.length} completadas`}>
                {suyas.map((p) => (
                  <span key={p.numero} className={p.estado === 'completada' ? 'lineas__parada lineas__parada--hecha' : 'lineas__parada'} />
                ))}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Dibuja la ciudad y la mueve despacio: sigue al ratón con mucha calma y, si no hay ratón, se mece. */
function useCiudad(
  marco: React.RefObject<HTMLDivElement | null>,
  mapa: React.RefObject<HTMLDivElement | null>,
  lienzo: React.RefObject<HTMLCanvasElement | null>,
  estados: string,
) {
  const ciudad = useRef<Ciudad | null>(null);
  const redibujar = useRef<() => void>(() => {});

  useEffect(() => {
    ciudad.current ??= new Ciudad();
    const lista = estados.split(',') as Parada['estado'][];
    ciudad.current.iluminar(lista.map((e, i) => ({ punto: ESTACIONES[i].punto, luz: LUZ[e] })));
    redibujar.current();
  }, [estados]);

  useEffect(() => {
    const caja = marco.current;
    const plano = mapa.current;
    const c = lienzo.current;
    const g = c?.getContext('2d', { alpha: false });
    if (!caja || !plano || !c || !g) return;
    const quieto = movimientoReducido();
    let raton: number | null = null;
    let mirada = 0;
    let antes = performance.now();
    let dibujado = 0;
    let id = 0;
    const pintar = (t: number) => {
      const escalaCss = plano.offsetWidth / PLANO.ancho;
      if (!escalaCss || !ciudad.current) return;
      const x = -(caja.clientWidth - Math.min(plano.offsetWidth, caja.clientWidth)) / 2 / escalaCss;
      const y = -(plano.offsetTop + (plano.parentElement?.offsetTop ?? 0)) / escalaCss;
      ciudad.current.dibujar(
        g,
        { x, y, ancho: caja.clientWidth / escalaCss, alto: caja.clientHeight / escalaCss, escala: (escalaCss * c.width) / caja.clientWidth },
        t / 1000,
        mirada,
      );
    };
    const medir = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
      c.width = Math.round(caja.clientWidth * dpr);
      c.height = Math.round(caja.clientHeight * dpr);
      pintar(performance.now());
    };
    redibujar.current = () => pintar(performance.now());
    const tamano = new ResizeObserver(medir);
    tamano.observe(caja);
    const mover = (e: PointerEvent) => {
      const r = caja.getBoundingClientRect();
      raton = ((e.clientX - r.left) / r.width) * 2 - 1;
    };
    const salir = () => {
      raton = null;
    };
    if (!quieto) {
      caja.addEventListener('pointermove', mover);
      caja.addEventListener('pointerleave', salir);
      id = requestAnimationFrame(function paso(t) {
        id = requestAnimationFrame(paso);
        if (t - dibujado < 1000 / FPS_CIUDAD) return;
        const dt = Math.min(0.2, (t - antes) / 1000);
        antes = dibujado = t;
        mirada += ((raton ?? vaivenEnReposo(t / 1000)) - mirada) * (1 - Math.exp(-dt / INERCIA));
        pintar(t);
      });
    }
    return () => {
      cancelAnimationFrame(id);
      tamano.disconnect();
      caja.removeEventListener('pointermove', mover);
      caja.removeEventListener('pointerleave', salir);
      redibujar.current = () => {};
    };
  }, [marco, mapa, lienzo]);
}
