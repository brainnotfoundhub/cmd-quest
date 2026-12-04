// Órdenes internas implementadas (todas las del temario).

import type { ComandoInterno } from '../shell/tipos';
import { attrib } from './attrib';
import { call, goto, para, pause, rem, set, si } from './batch';
import { md, rd, tree } from './carpetas';
import { cd } from './cd';
import { cls } from './cls';
import { dir } from './dir';
import { echo } from './echo';
import { notepad } from './editor';
import { copy, del, move, ren, type } from './ficheros';
import { find, more, sort } from './filtros';
import { date, exit, help, prompt, systeminfo, time, ver } from './sistema';
import { xcopy } from './xcopy';

export const COMANDOS_INTERNOS: ComandoInterno[] = [
  help, ver, prompt, date, time, systeminfo, exit, cls,
  dir, cd, md, rd, tree,
  type, copy, ren, move, del, attrib, xcopy,
  echo, more, sort, find,
  notepad, rem, pause, set, si, goto, para, call,
];
