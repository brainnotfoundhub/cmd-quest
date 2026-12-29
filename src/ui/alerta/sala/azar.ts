export const TAU = Math.PI * 2;
/** Azar fijo: el mismo número para el mismo par. */
export const azar = (i: number, k: number) => {
  const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
export const mezcla = (a: number, b: number, x: number) => a + (b - a) * x;
/** De 0 a 1 entre `a` y `b`, sin tirones. */
export const suave = (a: number, b: number, x: number) => {
  const u = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
};
