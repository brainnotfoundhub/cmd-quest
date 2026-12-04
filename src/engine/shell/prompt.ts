// Formato del prompt (GDD 7.5, `prompt`). Por defecto `$P$G`.

import { formatoFecha, formatoHoraLarga, VERSION_WINDOWS } from './entorno';

export const PROMPT_POR_DEFECTO = '$P$G';

export interface DatosPrompt {
  ruta: string;
  unidad: string;
  ahora: Date;
}

export function renderizarPrompt(formato: string, d: DatosPrompt): string {
  let out = '';
  for (let i = 0; i < formato.length; i++) {
    const c = formato[i];
    if (c !== '$' || i + 1 >= formato.length) {
      out += c;
      continue;
    }
    const codigo = formato[++i].toUpperCase();
    switch (codigo) {
      case 'P': out += d.ruta; break;
      case 'G': out += '>'; break;
      case 'L': out += '<'; break;
      case 'N': out += d.unidad; break;
      case 'D': out += formatoFecha(d.ahora); break;
      case 'T': out += formatoHoraLarga(d.ahora); break;
      case 'V': out += VERSION_WINDOWS; break;
      case '_': out += '\n'; break;
      case 'S': out += ' '; break;
      case '$': out += '$'; break;
      case 'B': out += '|'; break;
      case 'Q': out += '='; break;
      case 'A': out += '&'; break;
      case 'C': out += '('; break;
      case 'F': out += ')'; break;
      default: break; // códigos desconocidos se ignoran, como en CMD
    }
  }
  return out;
}
