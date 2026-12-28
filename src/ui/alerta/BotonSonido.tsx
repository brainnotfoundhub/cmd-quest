import type { Sonido } from './useSonido';

export function BotonSonido({ sonido }: { sonido: Sonido | null }) {
  if (!sonido) return null;
  return (
    <button type="button" className={sonido.estado === 'bloqueado' ? 'proyector__sonido proyector__sonido--pide' : 'proyector__sonido'} onClick={sonido.pulsa}>
      {sonido.estado === 'suena' ? 'Silenciar' : 'Activar sonido'}
    </button>
  );
}
