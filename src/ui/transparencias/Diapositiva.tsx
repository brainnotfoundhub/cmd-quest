// Una transparencia de 1920 × 1080 que se adapta al hueco que tenga: la misma para la pantalla
// proyectada y para las miniaturas del panel. Todas las medidas van en `--u` (1/1920 del ancho).

import type { CSSProperties, ReactNode } from 'react';
import { APP_NAME } from '../../config';
import type { Bloque, Pieza } from '../../content/transparencias';
import { type Presentacion, clicsBloque, colorear, lineasConsola, tituloDe } from '../../game/transparencias';
import { Avatar } from '../avatar/Avatar';
import { HISTORIA, PERSONAJES } from '../nave/historia';
import { Texto } from '../Texto';
import './Transparencias.css';

const ANCHO = 1664;
const HUECO = 48;
/** Ancho de una letra de consola respecto a su tamaño. */
const LETRA = 0.55;
const px = (n: number) => `calc(${Math.round(n)} * var(--u))`;
const dosCifras = (n: number) => String(n).padStart(2, '0');

interface Props {
  p: Presentacion;
  diapo: number;
  paso: number;
  /** En el panel, lo que aún no ha salido se ve atenuado para saber qué viene. */
  fantasma?: boolean;
  /** Ancho del retrato en píxeles: menos en las miniaturas. */
  retrato?: number;
}

export function Diapositiva({ p, diapo, paso, fantasma = false, retrato = 720 }: Props) {
  const v = p.vistas[diapo];
  const n = dosCifras(p.mision.numero);
  const titulo = tituloDe(v, p);
  const clase = `diapositiva diapositiva--${v.t}${fantasma ? ' diapositiva--fantasma' : ''}`;

  if (v.t === 'portada') {
    return (
      <div className={clase}>
        <div className="diapositiva__lienzo">
          <div className="diapositiva__texto">
            <p className="diapositiva__ojo">
              {APP_NAME} · Misión {n}
            </p>
            <h1>{titulo}</h1>
            <p className="diapositiva__objetivo">{p.datos.objetivo}</p>
          </div>
          <Avatar variante={PERSONAJES[HISTORIA[p.mision.numero]?.inicio[0]?.quien ?? 'morfeo'].avatar} hablando={false} ancho={retrato} />
        </div>
      </div>
    );
  }
  if (v.t === 'final') {
    return (
      <div className={clase}>
        <div className="diapositiva__lienzo">
          <Avatar variante="tanque" hablando={false} ancho={retrato} />
          <div className="diapositiva__texto">
            <p className="diapositiva__ojo">
              Misión {n} · {p.mision.titulo}
            </p>
            <h1>{titulo}</h1>
            <p>
              Entrad en {APP_NAME}, elegid la <strong>misión {n}</strong> en el mapa y pulsad <strong>Conectar a la Matrix</strong>.
            </p>
            <div className="diapositiva__tarjetas">
              <div>
                <p className="diapositiva__cifra">{p.mision.tutorial.length}</p>
                <h3>pasos de tutorial</h3>
                <p>Con Tanque</p>
              </div>
              <div>
                <p className="diapositiva__cifra">{p.mision.retos.length}</p>
                <h3>retos</h3>
                <p>El último es el jefe</p>
              </div>
            </div>
            <p>
              Si os atascáis, probad primero con <code>help</code> o <code className="tono-opcion">/?</code>
            </p>
          </div>
        </div>
      </div>
    );
  }

  let cuerpo: ReactNode;
  if (v.t === 'ordenes') {
    cuerpo = (
      <dl className={`diapositiva__ordenes${p.mision.comandosNuevos.length > 10 ? ' diapositiva__ordenes--muchas' : ''}`}>
        {p.mision.comandosNuevos.map((c) => (
          <div key={c}>
            <dt>{c}</dt>
            <dd>{p.datos.ordenes[c]}</dd>
          </div>
        ))}
      </dl>
    );
  } else if (v.t === 'repaso') {
    cuerpo = (
      <div className="diapositiva__repaso">
        {p.datos.repaso.map(([situacion, orden], i) => (
          <div key={situacion}>
            <p>{situacion}</p>
            <p className={`diapositiva__respuesta ${sale(i + 1, paso)}`}>{orden}</p>
          </div>
        ))}
      </div>
    );
  } else {
    const bloques = v.diapo.cuerpo;
    cuerpo = bloques.map((b, i) => (
      <PintarBloque key={i} b={b} paso={paso - bloques.slice(0, i).reduce((n, x) => n + clicsBloque(x), 0)} ancho={ANCHO} />
    ));
  }
  return (
    <div className={clase}>
      <div className="diapositiva__lienzo">
        <h2>{titulo}</h2>
        <div className="diapositiva__cuerpo">{cuerpo}</div>
        <footer>
          <span>
            Misión {n} · {p.mision.titulo}
          </span>
          <span>{diapo + 1}</span>
        </footer>
      </div>
    </div>
  );
}

const sale = (en: number, paso: number) => (paso >= en ? 'clic clic--visto' : 'clic');

function PintarBloque({ b, paso, ancho }: { b: Bloque; paso: number; ancho: number }) {
  switch (b.t) {
    case 'consola':
      return <Consola lineas={b.lineas} paso={paso} ancho={ancho} />;
    case 'script':
      return (
        <div className="diapositiva__script">
          <p>{b.nombre}: Bloc de notas</p>
          <pre style={{ fontSize: px(letra(b.lineas, ancho)) }}>
            {b.lineas.map((l, i) => (
              <div key={i}>{l ? <Orden texto={l} /> : ' '}</div>
            ))}
          </pre>
        </div>
      );
    case 'piezas':
      return <Piezas piezas={b.piezas} paso={paso} />;
    case 'tarjetas':
      return (
        <div className="diapositiva__tarjetas">
          {b.tarjetas.map((t, i) => (
            <div key={i}>
              {t.orden && <p className="diapositiva__orden">{t.orden}</p>}
              <h3>{t.titulo}</h3>
              {t.texto && <Texto md={t.texto} />}
            </div>
          ))}
        </div>
      );
    case 'nota':
      return (
        <div className={`diapositiva__nota ${sale(1, paso)}`}>
          <Texto md={b.md} />
        </div>
      );
    case 'pregunta':
      return (
        <div className="diapositiva__nota diapositiva__pregunta">
          <h3>{b.pregunta}</h3>
          <div className={sale(1, paso)}>
            <Texto md={b.respuesta} />
          </div>
        </div>
      );
    case 'dos': {
      const izq = Math.round((ancho - HUECO) * (b.reparto ?? 0.5));
      const der = ancho - HUECO - izq;
      return (
        <div className="diapositiva__dos" style={{ gridTemplateColumns: `${px(izq)} ${px(der)}` }}>
          <PintarBloque b={b.izq} paso={paso} ancho={izq} />
          <PintarBloque b={b.der} paso={paso - clicsBloque(b.izq)} ancho={der} />
        </div>
      );
    }
    case 'rotulo':
      return (
        <div className="diapositiva__rotulo">
          <h3>{b.titulo}</h3>
          <PintarBloque b={b.bloque} paso={paso} ancho={ancho} />
        </div>
      );
  }
}

/** La letra más grande (hasta 42) con la que la línea más larga cabe sin partirse. */
function letra(lineas: readonly string[], ancho: number): number {
  const larga = Math.max(...lineas.map((l) => l.replace(/^\$|[«»]/g, '').length + 1));
  return Math.min(42, (ancho - 100) / (larga * LETRA));
}

function Consola({ lineas, paso, ancho }: { lineas: string[]; paso: number; ancho: number }) {
  return (
    <pre className="diapositiva__consola" style={{ fontSize: px(letra(lineas, ancho)) } as CSSProperties}>
      {lineasConsola(lineas).map((l, i) => (
        <div key={i} className={l.paso > 0 ? sale(l.paso, paso) : undefined}>
          {'orden' in l ? (
            <>
              <span className="tono-texto">{l.prompt}</span>
              {l.orden ? <Orden texto={l.orden} /> : <span className="diapositiva__cursor">_</span>}
            </>
          ) : (
            l.salida.split(/(«[^»]*»)/).map((t, j) => (t.startsWith('«') ? <b key={j}>{t.slice(1, -1)}</b> : t)) || ' '
          )}
          {'salida' in l && l.salida === '' && ' '}
        </div>
      ))}
    </pre>
  );
}

function Orden({ texto }: { texto: string }) {
  return (
    <>
      {colorear(texto).map(([t, tono], i) => (
        <span key={i} className={`tono-${tono}`}>
          {t}
        </span>
      ))}
    </>
  );
}

function Piezas({ piezas, paso }: { piezas: Pieza[]; paso: number }) {
  const hueco = 40;
  const total = (tam: number) =>
    piezas.reduce((s, x) => s + Math.max(x.texto.length * LETRA * tam, x.nombre.length * 23, (x.nota?.length ?? 0) * 17.5), 0) + hueco * (piezas.length - 1);
  let tam = 112;
  while (tam > 44 && total(tam) > ANCHO) tam -= 4;
  return (
    <div className="diapositiva__piezas" style={{ gap: px(hueco) }}>
      {piezas.map((x, i) => (
        <div key={i}>
          <p className={`tono-${x.color}`} style={{ fontSize: px(tam) }}>
            {x.texto}
          </p>
          <div className={sale(i + 1, paso)}>
            <h3>{x.nombre}</h3>
            {x.nota && <p>{x.nota}</p>}
          </div>
        </div>
      ))}
    </div>
  );
}
