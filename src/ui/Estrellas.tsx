/** Estrellas de una misión (1 a 3), con texto para lectores de pantalla (GDD 19.5). */
export function Estrellas({ n }: { n: number }) {
  return (
    <span className="estrellas" aria-label={`${n} de 3 estrellas`} role="img">
      {[1, 2, 3].map((i) => (
        <span key={i} className={i <= n ? 'estrella estrella--llena' : 'estrella'} aria-hidden="true">
          {i <= n ? '★' : '☆'}
        </span>
      ))}
    </span>
  );
}
