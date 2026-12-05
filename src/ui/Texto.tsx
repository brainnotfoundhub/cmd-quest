// Markdown mínimo de los textos de misión: párrafos, `código`, **negrita** y bloques ```.

import type { ReactNode } from 'react';

function enLinea(texto: string, clave: string): ReactNode[] {
  const partes: ReactNode[] = [];
  const re = /`([^`]+)`|\*\*([^*]+)\*\*/g;
  let ultimo = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(texto))) {
    if (m.index > ultimo) partes.push(texto.slice(ultimo, m.index));
    partes.push(m[1] !== undefined ? <Codigo key={`${clave}-${i++}`} texto={m[1]} /> : <strong key={`${clave}-${i++}`}>{m[2]}</strong>);
    ultimo = re.lastIndex;
  }
  if (ultimo < texto.length) partes.push(texto.slice(ultimo));
  return partes;
}

/**
 * Código en línea: no se parte por dentro (antes salía `C:` en una línea y `\Users` en otra).
 * En móvil, una ruta larga puede pasar a la línea siguiente justo tras una `\` (ver global.css).
 */
function Codigo({ texto }: { texto: string }) {
  const trozos = texto.split(/(?<=\\)/);
  if (trozos.length < 3) return <code className="codigo">{texto}</code>;
  return (
    <code className="codigo">
      {trozos.map((t, i) => (
        <span key={i} className="codigo__trozo">
          {t}
        </span>
      ))}
    </code>
  );
}

export function Texto({ md }: { md: string }) {
  const bloques: ReactNode[] = [];
  const trozos = md.split(/```\n?/);
  trozos.forEach((trozo, i) => {
    if (i % 2 === 1) {
      bloques.push(<pre key={`pre-${i}`}>{trozo.replace(/\n$/, '')}</pre>);
      return;
    }
    trozo
      .split(/\n{2,}/)
      .filter((p) => p.trim() !== '')
      .forEach((p, j) => {
        const lineas = p.trim().split('\n');
        bloques.push(
          <p key={`p-${i}-${j}`}>
            {lineas.flatMap((l, k) => (k === 0 ? enLinea(l, `${i}-${j}-${k}`) : [<br key={`br-${i}-${j}-${k}`} />, ...enLinea(l, `${i}-${j}-${k}`)]))}
          </p>,
        );
      });
  });
  return <>{bloques}</>;
}
