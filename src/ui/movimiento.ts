// `prefers-reduced-motion`: si el sistema pide menos movimiento, los efectos no se animan.

export function movimientoReducido(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}
