import { ordenCuadros } from '../../game/alerta';

/** Un cuadro por alumno conectado. Se encienden en desorden: no dicen quién falta. */
export function Cuadros({ hechos, total }: { hechos: number; total: number }) {
  return (
    <div className="cuadros" role="img" aria-label={`${hechos} de ${total} lo han conseguido`}>
      {ordenCuadros(total).map((orden, i) => (
        <span key={i} className={orden < hechos ? 'cuadro cuadro--lleno' : 'cuadro'} />
      ))}
    </div>
  );
}
