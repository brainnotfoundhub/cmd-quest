import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ponerAlDia } from '../../src/game/cuentaNueva';

const datos = new Map<string, string>();
const con = async () => true;
const sin = async () => false;

beforeEach(() => {
  datos.clear();
  vi.stubGlobal('localStorage', {
    get length() {
      return datos.size;
    },
    key: (i: number) => [...datos.keys()][i] ?? null,
    getItem: (k: string) => datos.get(k) ?? null,
    setItem: (k: string, v: string) => datos.set(k, v),
    removeItem: (k: string) => datos.delete(k),
  });
  for (const k of ['cmdq:ana:contadores', 'cmdq:ana:laboratorio', 'cmdq:ana:alerta', 'cmdq:luis:contadores', 'cmdq:prefs']) datos.set(k, 'x');
});

const deAna = () => [...datos.keys()].filter((k) => k.startsWith('cmdq:ana:') && !k.endsWith(':creacion')).length;

describe('datos del navegador tras resetear una cuenta', () => {
  it('sin reseteo se conservan', async () => {
    await ponerAlDia('ana', 100, con);
    await ponerAlDia('ana', 100, sin);
    expect(deAna()).toBe(3);
  });

  it('con otra fecha de creación se borran solo los de esa cuenta', async () => {
    await ponerAlDia('ana', 100, con);
    await ponerAlDia('ana', 200, con);
    expect(deAna()).toBe(0);
    expect(datos.has('cmdq:luis:contadores') && datos.has('cmdq:prefs')).toBe(true);
  });

  it('un navegador sin fecha apuntada se vacía si la cuenta no tiene progreso', async () => {
    await ponerAlDia('ana', 200, sin);
    expect(deAna()).toBe(0);
  });
});
