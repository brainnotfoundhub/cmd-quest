// Pestaña Chuleta: los comandos aprendidos hasta la misión en curso, con sus opciones y un buscador.
// (La «Chuleta de teclado» del terminal es otra cosa: el modal de Chuleta.tsx.)

import { useEffect, useMemo, useRef, useState } from 'react';
import { COMANDOS, type FichaComando } from '../content/comandos';
import { MISIONES } from '../content/missions';
import { TECLAS } from '../content/teclado';
import { buscarComandos, nivelChuleta } from '../game/chuleta';
import { useDatos } from './contexto';
import { movimientoReducido } from './movimiento';
import { useTitulo } from './titulo';
import { useTodasAbiertas } from './todasAbiertas';
import './ChuletaComandos.css';

const dosCifras = (n: number) => String(n).padStart(2, '0');

export function ChuletaComandos() {
  const { sesion, progreso, config } = useDatos();
  useTitulo('Chuleta');
  const local = sesion.t === 'local';
  const profesor = sesion.t === 'dentro' && sesion.usuario.rol === 'profesor';
  const todas = useTodasAbiertas(local);
  const nivel = nivelChuleta(progreso, local ? 13 : (config?.desbloqueadoHasta ?? 0), todas || profesor);

  const [consulta, setConsulta] = useState('');
  const buscador = useRef<HTMLInputElement>(null);
  const fichas = useMemo(() => buscarComandos(consulta, nivel), [consulta, nivel]);
  const grupos = MISIONES.filter((m) => m.numero <= nivel)
    .map((m) => ({ m, fichas: fichas.filter((f) => f.mision === m.numero) }))
    .filter((g) => g.fichas.length > 0);
  const pendientes = COMANDOS.filter((f) => f.mision > nivel).length;

  // «/» lleva al buscador, como en muchas webs.
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.key === '/' && !(t && /^(INPUT|TEXTAREA)$/.test(t.tagName))) {
        e.preventDefault();
        buscador.current?.focus();
      }
    };
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, []);

  const ir = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ behavior: movimientoReducido() ? 'auto' : 'smooth', block: 'start' });
    if (el.tagName === 'ARTICLE') {
      el.classList.remove('ficha-cmd--resaltada');
      void el.offsetWidth; // reinicia la animación
      el.classList.add('ficha-cmd--resaltada');
    }
  };

  return (
    <main className="pagina chuleta-cmd">
      <h1>Chuleta de comandos</h1>
      <p className="chuleta-cmd__intro">
        {todas || profesor
          ? 'Todos los comandos del curso, con sus opciones.'
          : nivel === 0
            ? 'Aquí aparecerán los comandos cuando el profesor abra la misión 1.'
            : `Los comandos que has visto hasta la misión ${nivel}, con sus opciones. Se amplía con cada misión.`}
      </p>

      {nivel > 0 && (
        <>
          <div className="chuleta-cmd__buscador">
            <span aria-hidden="true">&gt;</span>
            <input
              ref={buscador}
              type="search"
              value={consulta}
              onChange={(e) => setConsulta(e.target.value)}
              onKeyDown={(e) => e.key === 'Escape' && setConsulta('')}
              placeholder="Busca un comando o lo que quieres hacer: copy, /s, oculto…"
              aria-label="Buscar comando"
              autoComplete="off"
              spellCheck={false}
            />
            <kbd title="Pulsa / para buscar">/</kbd>
          </div>
          <p className="chuleta-cmd__cuenta" role="status">
            {fichas.length === 0
              ? `Ningún comando coincide con «${consulta.trim()}».`
              : consulta.trim()
                ? `${fichas.length} ${fichas.length === 1 ? 'comando coincide' : 'comandos coinciden'}.`
                : `${fichas.length} comandos.`}
          </p>

          <div className="chuleta-cmd__cuerpo">
            {grupos.length > 0 && (
              <nav className="chuleta-cmd__indice" aria-label="Índice de comandos">
                {grupos.map(({ m, fichas }) => (
                  <div key={m.id}>
                    <button type="button" className="chuleta-cmd__mision" onClick={() => ir(`chuleta-${m.id}`)}>
                      <span>{dosCifras(m.numero)}</span> {m.titulo}
                    </button>
                    <ul>
                      {fichas.map((f) => (
                        <li key={f.id}>
                          <button type="button" onClick={() => ir(`cmd-${f.id}`)}>
                            {f.nombre}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </nav>
            )}

            <div className="chuleta-cmd__lista">
              {grupos.map(({ m, fichas }) => (
                <section key={m.id} id={`chuleta-${m.id}`} aria-labelledby={`t-chuleta-${m.id}`}>
                  <h2 id={`t-chuleta-${m.id}`}>
                    <span className="chuleta-cmd__num">Misión {dosCifras(m.numero)}</span> {m.titulo}
                  </h2>
                  <div className="chuleta-cmd__fichas">
                    {fichas.map((f) => (
                      <Ficha key={f.id} f={f} />
                    ))}
                  </div>
                </section>
              ))}
              {pendientes > 0 && !consulta.trim() && (
                <p className="chuleta-cmd__pendientes">
                  <span aria-hidden="true">🔒 </span>
                  {pendientes} comandos más por descubrir en las misiones {nivel + 1} a {MISIONES.length}.
                </p>
              )}
            </div>
          </div>
        </>
      )}

      <section className="chuleta-cmd__teclado" aria-labelledby="t-teclado">
        <h2 id="t-teclado">Teclado español</h2>
        <table className="chuleta">
          <thead>
            <tr>
              <th>Carácter</th>
              <th>Cómo se escribe</th>
            </tr>
          </thead>
          <tbody>
            {TECLAS.map(([c, t]) => (
              <tr key={c}>
                <td>
                  <code>{c}</code>
                </td>
                <td>{t}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </main>
  );
}

function Ficha({ f }: { f: FichaComando }) {
  return (
    <article id={`cmd-${f.id}`} className="ficha-cmd" aria-labelledby={`t-cmd-${f.id}`}>
      <h3 id={`t-cmd-${f.id}`}>
        <code>{f.nombre}</code>
        {f.alias && <span className="ficha-cmd__alias">también {f.alias.join(', ')}</span>}
      </h3>
      <p>{f.resumen}</p>
      <pre className="ficha-cmd__sintaxis">{f.sintaxis.join('\n')}</pre>
      {f.opciones && f.opciones.length > 0 && (
        <dl className="ficha-cmd__opciones">
          {f.opciones.map((o) => (
            <div key={o.o}>
              <dt>
                <code>{o.o}</code>
              </dt>
              <dd>{o.d}</dd>
            </div>
          ))}
        </dl>
      )}
      {f.ejemplos && (
        <ul className="ficha-cmd__ejemplos" aria-label="Ejemplos">
          {f.ejemplos.map(([orden, exp]) => (
            <li key={orden}>
              <code>{orden}</code>
              <span>{exp}</span>
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}
