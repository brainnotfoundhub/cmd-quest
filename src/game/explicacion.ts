// El Tutor adapta la explicación de un error a lo que el alumno ya ha visto: nunca
// nombra órdenes ni conceptos de misiones posteriores (p. ej. `if` en la misión 1).

import { MISION_DE_COMANDO, type CodigoError } from '../engine';
import { EXPLICACIONES, type Explicacion } from './tutor';

export interface ContextoError {
  /** Lo que escribió el alumno. */
  linea: string;
  /** Número de la misión en curso. */
  mision: number;
}

/** Misión en la que se enseña cada concepto que puede salir en una explicación. */
const MISION = { dir: 2, attrib: 6, redireccion: 8, variables: 10, if: 11, for: 12, call: 12 } as const;

const sabe = (ctx: ContextoError, concepto: keyof typeof MISION) => ctx.mision >= MISION[concepto];

/** Primera palabra de la línea, en minúsculas, sin `@` ni comillas. */
export function comandoDe(linea: string): string {
  const m = /^\s*@?\s*"?([^\s"<>|&]+)/.exec(linea);
  return m ? m[1].toLowerCase() : '';
}

/** `> < |` fuera de comillas. */
function tieneEspeciales(linea: string): boolean {
  return /[<>|]/.test(linea.replace(/"[^"]*"?/g, ''));
}

function sintaxis(ctx: ContextoError): string {
  const cmd = comandoDe(ctx.linea);
  if (tieneEspeciales(ctx.linea)) {
    if (cmd === 'prompt')
      return 'Los signos `>`, `<` y `|` tienen un uso especial en CMD y no se pueden escribir tal cual en el prompt. Se escriben con códigos que empiezan por `$`: los tienes en `prompt /?`.';
    if (!sabe(ctx, 'redireccion'))
      return 'Los signos `>`, `<` y `|` tienen un uso especial en CMD (lo verás más adelante) y no se pueden escribir tal cual en una orden. Quítalos y vuelve a probar.';
    return 'Detrás de `>`, `>>` o `<` tiene que ir el nombre de un fichero, y a cada lado de `|` una orden completa.';
  }
  if (cmd === 'if' && sabe(ctx, 'if'))
    return 'Revisa la forma del `if`. Si comparas variables, ponlas entre comillas: `if "%x%"=="1" orden`. Si una está vacía y no lleva comillas, CMD no entiende la orden.';
  if (cmd === 'for' && sabe(ctx, 'for'))
    return 'Revisa la forma del `for`: `for %i in (a b c) do orden`, con paréntesis y `do`. Dentro de un `.bat` la variable lleva dos `%`: `%%i`.';
  const conocido = /^[a-z]+$/.test(cmd) && (MISION_DE_COMANDO[cmd] ?? 1) <= ctx.mision;
  const ayuda = conocido ? `${cmd} /?` : 'orden /?';
  return `Falta algo o sobra algo. Mira cómo se usa con \`${ayuda}\`.`;
}

/** Explicación del Tutor para un error, ajustada a la misión en curso. */
export function explicarError(codigo: CodigoError, ctx: ContextoError): Explicacion {
  const base = EXPLICACIONES[codigo];
  switch (codigo) {
    case 'SINTAXIS':
      return { ...base, explicacion: sintaxis(ctx) };
    case 'RUTA_NO_ENCONTRADA':
      if (!sabe(ctx, 'dir'))
        return { ...base, explicacion: 'Windows no encuentra esa ruta. Revisa cómo has escrito los nombres, sobre todo las barras `\\`.' };
      break;
    case 'ARCHIVO_NO_ENCONTRADO':
      if (!sabe(ctx, 'dir')) return { ...base, explicacion: 'El fichero no está donde lo buscas. Revisa cómo has escrito su nombre.' };
      break;
    case 'DIRECTORIO_NO_VALIDO':
      if (!sabe(ctx, 'dir')) return { ...base, explicacion: 'Has usado el nombre de un fichero donde hacía falta una carpeta.' };
      break;
    case 'ACCESO_DENEGADO':
      if (!sabe(ctx, 'attrib'))
        return {
          ...base,
          explicacion: 'Windows no te deja hacer eso con ese fichero o carpeta. Puede estar protegido o ser una carpeta donde esperaba un fichero.',
        };
      break;
    case 'ETIQUETA_NO_ENCONTRADA':
      if (!sabe(ctx, 'call'))
        return {
          ...base,
          explicacion:
            'El `goto` apunta a una etiqueta que no está en el script. La etiqueta se escribe con dos puntos (`:fin`), y en `goto` sin ellos (`goto fin`).',
        };
      break;
    case 'VARIABLE_NO_DEFINIDA':
      if (!sabe(ctx, 'variables')) return { ...base, explicacion: 'Eso que va entre `%` no existe en este simulador. Revisa lo que has escrito.' };
      break;
  }
  return base;
}
