// Ayuda `orden /?` con los textos reales de Windows 11 es-ES.

import { AYUDA as CAPTURADA } from './ayuda_textos';
import { AYUDA_M13 } from './ayuda_m13';

export { HELP_WINDOWS } from './ayuda_textos';

export const AYUDA: Readonly<Record<string, string>> = { ...AYUDA_M13, ...CAPTURADA };
