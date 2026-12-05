// Escenarios de misión (GDD 4.5): cada reto parte de `baseFs` + su `setup`, y el tutorial
// de `baseFs` + `tutorialFs`. Nada depende de lo que se hizo antes.

import type { ChallengeDef, MissionDef } from '../content/missions/types';
import { Shell, Vfs, politicaDeMision, rutaAbsoluta } from '../engine';

/** `esperar`: los tests pasan una espera instantánea (`ping`, `systeminfo`). */
export function crearEscenario(m: MissionDef, reto: ChallengeDef | null, esperar?: (ms: number) => Promise<void>): Shell {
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
