/**
 * Estrellas de una misión (1 a 3), con texto para lectores de pantalla (GDD 19.5).
 * `extra`: la del reto extra, aparte y en azul; sin indicar, no se enseña.
 */
export function Estrellas({ n, extra }: { n: number; extra?: 'conseguida' | 'pendiente' }) {
  return (
    <span className="estrellas" aria-label={`${n} de 3 estrellas${extra ? `, estrella extra ${extra}` : ''}`} role="img">
      {[1, 2, 3].map((i) => (
        <span key={i} className={i <= n ? 'estrella estrella--llena' : 'estrella'} aria-hidden="true">
          {i <= n ? '★' : '☆'}
        </span>
      ))}
      {extra && (
        <span className="extra-color estrella--extra" aria-hidden="true">
          {extra === 'conseguida' ? '★' : '☆'}
        </span>
      )}
    </span>
  );
}
