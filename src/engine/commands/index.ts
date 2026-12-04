// Órdenes internas implementadas. La F3 añade las de Batch (set, if, goto, for, call, pause, rem),
// copy con y notepad.

import type { ComandoInterno } from '../shell/tipos';
import { attrib } from './attrib';
import { md, rd, tree } from './carpetas';
import { cd } from './cd';
import { cls } from './cls';
import { dir } from './dir';
import { echo } from './echo';
import { copy, del, move, ren, type } from './ficheros';
import { find, more, sort } from './filtros';
import { date, exit, help, prompt, systeminfo, time, ver } from './sistema';
import { xcopy } from './xcopy';

export const COMANDOS_INTERNOS: ComandoInterno[] = [
  help, ver, prompt, date, time, systeminfo, exit, cls,
  dir, cd, md, rd, tree,
  type, copy, ren, move, del, attrib, xcopy,
  echo, more, sort, find,
];
