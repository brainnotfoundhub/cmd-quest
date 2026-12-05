// Misiones 9 a 12: las soluciones de referencia escriben sus .bat con notepad o copy con, y
// cada .bat supera los casos de su validador `script` (GDD 10.1). El motor de validadores
// completo llega en la F4; aquí se comprueba con una versión mínima de la comparación.

import { describe, expect, it } from 'vitest';
import { MISIONES_SIN_M01 } from '../../src/content/missions';
import type { CasoScript, FsAssert, Validator } from '../../src/content/missions/types';
import {
  type Editor,
  type Entrada,
  SalidaCapturada,
  Shell,
  Vfs,
  deserializarVfs,
  rutaAbsoluta,
  serializarVfs,
} from '../../src/engine';
import { relojFijo } from './ayudante';

const retos = MISIONES_SIN_M01.filter((m) => m.numero >= 9).flatMap((m) => m.retos.map((r) => [r.id, m, r] as const));

function scripts(v: Validator): { ruta: string; casos: CasoScript[] }[] {
  if (v.t === 'script') return [v];
  if (v.t === 'all' || v.t === 'seq') return v.items.flatMap(scripts);
  return [];
}

/** Normalización de GDD 10.3: sin espacios finales y sin líneas en blanco al final. */
function lineas(texto: string): string[] {
  const l = texto.replace(/\r/g, '').split('\n').map((x) => x.trimEnd());
  while (l.length && l[l.length - 1] === '') l.pop();
  return l;
}

function comprobarFs(vfs: Vfs, a: FsAssert): string | null {
  const nodo = (r: string) => vfs.buscar(rutaAbsoluta(r));
  if ('existe' in a) return nodo(a.existe) ? null : `no existe ${a.existe}`;
  if ('noExiste' in a) return nodo(a.noExiste) ? `existe ${a.noExiste}` : null;
  if ('esCarpeta' in a) return nodo(a.esCarpeta)?.tipo === 'carpeta' ? null : `no es carpeta ${a.esCarpeta}`;
  if ('esFichero' in a) return nodo(a.esFichero)?.tipo === 'fichero' ? null : `no es fichero ${a.esFichero}`;
  if ('contenido' in a) {
    const n = nodo(a.contenido);
    if (n?.tipo !== 'fichero') return `no es fichero ${a.contenido}`;
    const c = n.contenido;
    if (a.igual !== undefined && lineas(c).join('\n') !== lineas(a.igual).join('\n')) return `contenido distinto: ${c}`;
    if (a.contiene !== undefined && !c.includes(a.contiene)) return `no contiene ${a.contiene}: ${c}`;
    if (a.lineas && lineas(c).join('\n') !== a.lineas.join('\n')) return `líneas distintas: ${c}`;
    if (a.regex && !new RegExp(a.regex, 'i').test(c)) return `no cumple ${a.regex}: ${c}`;
    if (a.todasContienen && !lineas(c).filter((x) => x !== '').every((x) => x.includes(a.todasContienen!))) {
      return `no todas contienen ${a.todasContienen}: ${c}`;
    }
    return null;
  }
  return null; // attrs y arbolIgual no se usan en las misiones 9-12
}

/** Teclado de prueba: líneas en orden; `pause` también consume una. */
function teclado(lineasEntrada: string[]): Entrada {
  return { leerLinea: async () => lineasEntrada.shift() ?? null, leerTecla: async () => lineasEntrada.shift() ?? null };
}

describe('soluciones de referencia (misiones 9-12)', () => {
  it.each(retos)('%s', async (_id, m, r) => {
    const vfs = new Vfs(m.baseFs, { reloj: relojFijo() });
    if (r.setup) vfs.aplicarSemilla(r.setup);
    const cwd = r.cwd ?? m.cwdInicial;
    const guardados: string[] = [];
    const shell = new Shell({
      vfs,
      cwdInicial: cwd,
      esperar: async () => {},
      alGuardarFichero: (ruta) => guardados.push(ruta.partes.join('\\')),
    });
    const ficheros = Object.entries(r.solucion.ficheros ?? {});
    const contenidoDe = (ruta: string) => ficheros.find(([k]) => k.toLowerCase() === ruta.toLowerCase())?.[1];
    const editor: Editor = {
      async abrir(datos) {
        const texto = contenidoDe(datos.ruta);
        if (texto === undefined) throw new Error(`notepad abre ${datos.ruta}, que no está en la solución`);
        expect(datos.guardar(texto)).toBe('ok');
      },
    };

    for (const c of r.solucion.comandos ?? []) {
      const entrada = [...(r.solucion.respuestas ?? [])];
      const con = /^copy\s+con\s+(.+)$/i.exec(c);
      if (con) {
        const destino = shell.resolver(con[1].trim());
        const texto = destino.ok ? contenidoDe(['C:', ...destino.ruta.partes].join('\\')) : undefined;
        if (texto === undefined) throw new Error(`copy con escribe ${con[1]}, que no está en la solución`);
        entrada.unshift(...(texto + '\x1a').split('\n'));
      }
      const salida = new SalidaCapturada();
      const res = await shell.ejecutar(c, { salida, teclado: teclado(entrada), editor });
      // Algunas soluciones ejecutan a propósito un script roto antes de arreglarlo.
      if (!/^notepad|^copy con/i.test(c)) continue;
      expect(res.codigos, `${c}\n${salida.texto}`).toEqual([]);
    }
    if (ficheros.length > 0) expect(guardados.length, 'se guardó algún fichero').toBeGreaterThan(0);

    for (const { ruta, casos } of scripts(r.validador)) {
      for (const caso of casos) {
        // Copia aislada del VFS (GDD 10.2).
        const copia = deserializarVfs(serializarVfs(vfs), { reloj: relojFijo() });
        if (caso.fsAdicional) copia.aplicarSemilla(caso.fsAdicional);
        const aislado = new Shell({ vfs: copia, cwdInicial: cwd, esperar: async () => {} });
        const salida = new SalidaCapturada();
        const linea = [`"${ruta}"`, ...(caso.args ?? [])].join(' ');
        await aislado.ejecutar(linea, { salida, teclado: teclado([...(caso.stdin ?? [])]) });
        const obtenidas = lineas(salida.texto);
        const detalle = `${r.id} ${linea}\n${salida.texto}`;
        if (caso.modo === 'igual') {
          expect(obtenidas, detalle).toEqual(caso.salidaEsperada);
        } else {
          let i = 0;
          for (const l of obtenidas) if (i < caso.salidaEsperada.length && l.includes(caso.salidaEsperada[i])) i++;
          expect(i, detalle).toBe(caso.salidaEsperada.length);
        }
        for (const t of caso.noContiene ?? []) expect(salida.texto, detalle).not.toContain(t);
        for (const a of caso.efectosFs ?? []) expect(comprobarFs(copia, a), detalle).toBeNull();
      }
    }
  });
});
