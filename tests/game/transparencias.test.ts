// Transparencias de clase: cada misión explica todas sus órdenes, y lo que enseñan las consolas es lo
// que responde de verdad el motor en el escenario de esa misión.

import { describe, expect, it } from 'vitest';
import { MISIONES } from '../../src/content/missions';
import { type Bloque, TRANSPARENCIAS } from '../../src/content/transparencias';
import { type Entrada, Interrupcion, SalidaCapturada } from '../../src/engine';
import { crearEscenario } from '../../src/game/escenario';
import { ajustar, anterior, clicsVista, colorear, lineasConsola, presentacionDe, siguiente } from '../../src/game/transparencias';

const hojas = (b: Bloque): Bloque[] => (b.t === 'dos' ? [...hojas(b.izq), ...hojas(b.der)] : b.t === 'rotulo' ? hojas(b.bloque) : [b]);

/** Trozos que tienen que verse en alguna transparencia para dar por explicada una entrada de `comandosNuevos`. */
const EJEMPLO: Record<string, string> = {
  'if ==': 'if "%1"=="',
  ':etiqueta': ':final',
  '%variable%': '%jefe%',
  'date dd-mm-aaaa': 'date 15-03-2027',
  'time hh:mm': 'time 10:30',
};
const trozosDe = (c: string): string[] => (EJEMPLO[c] ? [EJEMPLO[c]] : c.split(' … '));

describe('cada presentación explica todas las órdenes de su misión', () => {
  it('hay una por misión, en orden', () => {
    expect(TRANSPARENCIAS.map((t) => t.mision)).toEqual(MISIONES.map((m) => m.numero));
  });
  it.each(MISIONES.map((m) => [m.id, m] as const))('%s', (_id, m) => {
    const t = TRANSPARENCIAS.find((x) => x.mision === m.numero)!;
    // Que no falte ninguno. Una frase de más no sale en pantalla: solo se pintan los de comandosNuevos.
    expect(m.comandosNuevos.filter((c) => !t.ordenes[c])).toEqual([]);
    const visible = [...textos(t.diapos.map((d) => [d.titulo, d.cuerpo]))].join('\n');
    for (const c of m.comandosNuevos) for (const x of trozosDe(c)) expect(visible, `${m.id}: ${c}`).toContain(x);
    expect(t.repaso.length).toBeLessThanOrEqual(6);
  });
});

function* textos(v: unknown): Generator<string> {
  if (typeof v === 'string') yield v;
  else if (v && typeof v === 'object') for (const x of Object.values(v)) yield* textos(x);
}

/** Fechas y espacios fuera: importa lo que dice, no cuándo ni cómo está alineado. */
const limpiar = (s: string) => s.replace(/\d\d\/\d\d\/\d{4}(\s+\d\d:\d\d)?/g, 'FECHA').replace(/\s+/g, ' ').trim();

describe('las consolas dicen lo que responde el motor', () => {
  const casos = TRANSPARENCIAS.flatMap((t) => t.diapos.map((d) => [`m${t.mision} · ${d.titulo}`, t.mision, d] as const));
  it.each(casos)('%s', async (_nombre, numero, d) => {
    const m = MISIONES.find((x) => x.numero === numero)!;
    const bloques = d.cuerpo.flatMap(hojas);
    const scripts = bloques.flatMap((b) => (b.t === 'script' ? [b] : []));
    const consolas = bloques.flatMap((b) => (b.t === 'consola' ? [b.lineas] : []));
    const shell = crearEscenario(m, null, async () => {});
    for (const b of scripts) {
      const destino = shell.resolver(b.nombre);
      if (!destino.ok) throw new Error(b.nombre);
      shell.vfs.escribirFichero(destino.ruta, b.lineas.join('\n') + '\n');
    }
    for (const c of d.antes ?? []) await shell.ejecutar(c, { salida: new SalidaCapturada() });
    for (const lineas of consolas) {
      const partes = lineasConsola(lineas);
      const primera = partes[0];
      // Cada consola empieza en la carpeta que dice su prompt.
      if ('orden' in primera && primera.prompt !== '>' && shell.textoPrompt() !== primera.prompt) {
        await shell.ejecutar(`cd /d "${primera.prompt.slice(0, -1)}"`, { salida: new SalidaCapturada() });
      }
      let real: string[] = [];
      let hasta = 0;
      for (const [i, l] of partes.entries()) {
        if ('orden' in l) {
          if (l.prompt !== '>') expect(shell.textoPrompt(), lineas[i]).toBe(l.prompt);
          if (!l.orden) continue;
          const fin = partes.findIndex((x, j) => j > i && 'orden' in x);
          const respuestas = partes.slice(i + 1, fin < 0 ? undefined : fin).flatMap((x) => ('salida' in x ? [...x.salida.matchAll(/«([^»]*)»/g)].map((y) => y[1]) : []));
          const interrupcion = new Interrupcion();
          const leer = async () => {
            const r = respuestas.shift() ?? null;
            if (r === '^C') {
              interrupcion.pedir();
              return null;
            }
            return r === '^Z' ? '\x1a' : r;
          };
          const teclado: Entrada = { leerLinea: leer, leerTecla: leer };
          const salida = new SalidaCapturada();
          await shell.ejecutar(l.orden, { salida, teclado, interrupcion });
          real = salida.texto.split('\n').map(limpiar);
          hasta = 0;
          const callada = partes[i + 1] === undefined || 'orden' in partes[i + 1];
          // Si no se enseña respuesta, es que no la hay (la última orden puede quedar sin responder).
          if (callada && partes[i + 1] !== undefined) expect(real.join(''), l.orden).toBe('');
          continue;
        }
        const visto = l.salida;
        if (visto === '…' || limpiar(visto) === '' || /^«[^»]*»$/.test(visto)) continue;
        const tecleado = visto.includes('«');
        const espero = limpiar(visto.split('«')[0]);
        const donde = real.findIndex((x, j) => j >= hasta && (tecleado ? x.startsWith(espero) : x === espero));
        expect(donde, `«${visto}» no sale en:\n${real.join('\n')}`).toBeGreaterThanOrEqual(0);
        // Tras una pregunta, la respuesta de la orden sigue en la misma línea de la salida.
        if (tecleado) real[donde] = real[donde].slice(espero.length).trim();
        hasta = tecleado ? donde : donde + 1;
      }
    }
  });
});

describe('avanzar y retroceder', () => {
  it('se recorre entera hacia delante y se vuelve por el mismo camino', () => {
    for (const { mision } of TRANSPARENCIAS) {
      const p = presentacionDe(mision)!;
      const total = p.vistas.reduce((n, v) => n + 1 + clicsVista(v, p.datos), 0);
      const camino = [{ mision, diapo: 0, paso: 0 }];
      for (;;) {
        const x = siguiente(camino.at(-1)!);
        if (x === camino.at(-1)) break;
        camino.push(x);
      }
      expect(camino).toHaveLength(total);
      let atras = camino.at(-1)!;
      for (const esperado of camino.toReversed().slice(1)) {
        atras = anterior(atras);
        expect(atras).toEqual(esperado);
      }
      expect(anterior(atras)).toBe(atras);
    }
  });
  it('una posición imposible se corrige', () => {
    expect(ajustar({ mision: 99, diapo: 0, paso: 0 })).toEqual({ mision: 1, diapo: 0, paso: 0 });
    expect(ajustar({ mision: NaN, diapo: NaN, paso: -3 })).toEqual({ mision: 1, diapo: 0, paso: 0 });
    expect(ajustar({ mision: 2, diapo: 500, paso: 500 }).diapo).toBe(presentacionDe(2)!.vistas.length - 1);
  });
});

describe('colores de una orden', () => {
  const tonos = (s: string) => colorear(s).filter(([t]) => t.trim()).map(([t, c]) => `${t}:${c}`);
  it.each([
    ['copy /y C:\\a.txt D:\\b', ['copy:orden', '/y:opcion', 'C:\\a.txt:ruta', 'D:\\b:ruta']],
    ['cd /d "C:\\Mis datos"', ['cd:orden', '/d:opcion', '"C:\\Mis datos":ruta']],
    ['echo Hola > saludo.txt', ['echo:orden', 'Hola:texto', '>:texto', 'saludo.txt:ruta']],
    ['if exist nada.txt echo Si', ['if:orden', 'exist:orden', 'nada.txt:ruta', 'echo:orden', 'Si:texto']],
    ['systeminfo | find "Windows"', ['systeminfo:orden', '|:texto', 'find:orden', '"Windows":texto']],
    ['attrib -h +r a.txt', ['attrib:orden', '-h:opcion', '+r:opcion', 'a.txt:ruta']],
  ])('%s', (linea, esperado) => {
    expect(tonos(linea)).toEqual(esperado);
  });
  it('no pierde ni cambia ningún carácter', () => {
    for (const t of TRANSPARENCIAS)
      for (const b of t.diapos.flatMap((d) => d.cuerpo.flatMap(hojas))) {
        const lineas = b.t === 'script' ? b.lineas : b.t === 'consola' ? lineasConsola(b.lineas).flatMap((l) => ('orden' in l ? [l.orden] : [])) : [];
        for (const l of lineas) expect(colorear(l).map(([x]) => x).join('')).toBe(l);
      }
  });
});

describe('notas del profesor', () => {
  it.each(MISIONES.map((m) => [m.id, m.numero] as const))('%s: todas llevan palabras resaltadas, y pocas', (_id, n) => {
    for (const v of presentacionDe(n)!.vistas) {
      const resaltado = [...v.notas.matchAll(/\*\*([^*]+)\*\*/g)].map((x) => x[1]).join('');
      expect(resaltado, v.notas).not.toBe('');
      expect(resaltado.length / v.notas.length, v.notas).toBeLessThan(0.4);
    }
  });
});
