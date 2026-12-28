// Escenarios de misión (GDD 4.5): cada reto parte de `baseFs` + su `setup`, y el tutorial
// de `baseFs` + `tutorialFs`. Nada depende de lo que se hizo antes.

import type { ChallengeDef, MissionDef } from '../content/missions/types';
import { type Carpeta, LETRAS, type Letra, type RutaAbs, Shell, Vfs, deserializarVfs, formatearRuta, politicaDeMision, rutaAbsoluta, serializarVfs } from '../engine';

/** Lo que un reto (normal o extra) cambia del escenario de su misión. */
export type RetoEscenario = Pick<ChallengeDef, 'cwd' | 'setup' | 'promptInicial'>;

/** `esperar`: los tests pasan una espera instantánea (`ping`, `systeminfo`). */
export function crearEscenario(m: MissionDef, reto: RetoEscenario | null, esperar?: (ms: number) => Promise<void>): Shell {
  const vfs = new Vfs(m.baseFs);
  const parche = reto ? reto.setup : m.tutorialFs;
  if (parche) vfs.aplicarSemilla(parche);
  const cwd = reto?.cwd ?? m.cwdInicial;
  // Si el reto parte de una carpeta que no está en el escenario, se crea (no debería pasar).
  if (!vfs.esCarpeta(rutaAbsoluta(cwd))) vfs.crearCarpeta(rutaAbsoluta(cwd), true);
  const shell = new Shell({ vfs, cwdInicial: cwd, politica: politicaDeMision(m.numero), esperar });
  if (reto?.promptInicial) shell.formatoPrompt = reto.promptInicial;
  return shell;
}

/** Un .bat es "propio" si no venía en el escenario o el alumno lo ha cambiado (logro Escritor). */
export function scriptPropio(m: MissionDef, reto: RetoEscenario | null, s: Shell, ruta: string): boolean {
  const original = crearEscenario(m, reto).vfs.leerFichero(rutaAbsoluta(ruta));
  const ahora = s.vfs.leerFichero(rutaAbsoluta(ruta));
  return !original.ok || !ahora.ok || original.valor !== ahora.valor;
}

/**
 * Escenario tras ser localizado por el rastreo: el reto empieza de nuevo, pero los scripts que ha
 * escrito el alumno siguen donde estaban (rehacerlos sería un castigo) y las flechas ↑ ↓ también.
 */
export function escenarioTrasLocalizar(m: MissionDef, reto: RetoEscenario | null, anterior: Shell, esperar?: (ms: number) => Promise<void>): Shell {
  const nuevo = crearEscenario(m, reto, esperar);
  const deSerie = new Set(scriptsDe(nuevo.vfs).map((x) => x.contenido));
  for (const { ruta, contenido } of scriptsDe(anterior.vfs)) {
    // Un .bat del escenario copiado o movido no es del alumno; y si su carpeta ya no está, no se crea.
    if (!deSerie.has(contenido) && nuevo.vfs.esCarpeta({ ...ruta, partes: ruta.partes.slice(0, -1) })) nuevo.vfs.escribirFichero(ruta, contenido);
  }
  for (const linea of anterior.historial.todas()) nuevo.historial.agregar(linea);
  return nuevo;
}

function scriptsDe(vfs: Vfs): { ruta: RutaAbs; contenido: string }[] {
  const lista: { ruta: RutaAbs; contenido: string }[] = [];
  const recorrer = (unidad: Letra, partes: string[], carpeta: Carpeta) => {
    for (const n of vfs.listar(carpeta)) {
      const ruta = { unidad, partes: [...partes, n.nombre] };
      if (n.tipo === 'carpeta') recorrer(unidad, ruta.partes, n);
      else if (/\.(bat|cmd)$/i.test(n.nombre)) lista.push({ ruta, contenido: n.contenido });
    }
  };
  for (const u of vfs.todasLasUnidades()) recorrer(u.letra, [], u.raiz);
  return lista;
}

/**
 * Foto del estado de un shell (ficheros, carpetas actuales, variables, prompt, eco, ERRORLEVEL y
 * procesos) para volver a él más tarde: al retroceder un paso del tutorial se recupera el escenario
 * tal y como estaba al empezar ese paso. Cada llamada a la función devuelta crea un shell nuevo.
 */
export function instantanea(shell: Shell, esperar?: (ms: number) => Promise<void>): () => Shell {
  const vfs = serializarVfs(shell.vfs);
  const cwds = LETRAS.map((l) => [l, shell.cwd(l)] as const);
  const unidad = shell.unidadActual;
  const variables = shell.entorno.lista().map((v) => ({ ...v }));
  const { eco, formatoPrompt, nivelError, politica } = shell;
  const procesos = structuredClone(shell.maquina.procesos);
  const apagado = shell.maquina.apagado ? { ...shell.maquina.apagado } : null;
  const cwdInicial = formatearRuta(shell.rutaActual());
  return () => {
    const nuevo = new Shell({ vfs: deserializarVfs(vfs, { reloj: shell.reloj }), cwdInicial, politica, esperar });
    for (const [l, partes] of cwds) nuevo.ponerCwd(l, partes);
    nuevo.unidadActual = unidad;
    for (const v of variables) nuevo.entorno.poner(v.nombre, v.valor);
    nuevo.eco = eco;
    nuevo.formatoPrompt = formatoPrompt;
    nuevo.nivelError = nivelError;
    nuevo.maquina.procesos = structuredClone(procesos);
    nuevo.maquina.apagado = apagado ? { ...apagado } : null;
    // El historial (flechas ↑ ↓) se conserva: las órdenes ya tecleadas siguen a mano.
    for (const linea of shell.historial.todas()) nuevo.historial.agregar(linea);
    return nuevo;
  };
}

/**
 * A qué paso del tutorial lleva «volver atrás», o `null` si no hay (primer paso). Practicando o
 * escuchando el paso k, al k-1; leyendo «Qué has visto» del paso k (ya hecho), a repetir el k;
 * con el tutorial completado, al último.
 */
export function pasoAnterior(paso: number, explicando: number | null): number | null {
  if (explicando !== null) return explicando;
  return paso > 0 ? paso - 1 : null;
}
