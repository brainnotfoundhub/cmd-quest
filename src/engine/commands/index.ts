// Órdenes internas implementadas. La F2 y la F3 añaden el resto.

import type { ComandoInterno } from '../shell/tipos';
import { cd } from './cd';
import { cls } from './cls';
import { echo } from './echo';

export const COMANDOS_INTERNOS: ComandoInterno[] = [cd, cls, echo];
