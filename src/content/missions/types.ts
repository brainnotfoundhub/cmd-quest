// Tipos de contenido de misiones (GDD 7.3, 10.1 y 11.1).
// Los campos marcados con [Ampliación] no estaban en el GDD v1.0. Rodrigo los
// aceptó el 04/12/2026 (ver NOTAS_misiones.md).

export type SeedNode =
  | string
  | { contenido?: string; attrs?: string; mtime?: string; exe?: string }
  | { [nombre: string]: SeedNode };

export type VfsSeed = { [unidad in 'C' | 'D' | 'E']?: { [nombre: string]: SeedNode } };

export type FsAssert =
  | { existe: string }
  | { noExiste: string }
  | { esCarpeta: string }
  | { esFichero: string }
  | {
      contenido: string;
      igual?: string;
      contiene?: string;
      lineas?: string[];
      regex?: string;               // [Ampliación] el contenido completo cumple la expresión (flag 'i', sin 'm': ^ es el inicio del fichero)
      todasContienen?: string;      // [Ampliación] todas las líneas no vacías contienen el texto
    }
  | { attrs: string; r?: boolean; h?: boolean; a?: boolean; s?: boolean }
  | { arbolIgual: string; esperado: SeedNode };

export type Validator =
  | { t: 'ran'; patron: string; flags?: string; en?: string; salida?: string }   // [Ampliación] `en`: carpeta en la que se está tras la orden; `salida`: expresión que cumple lo que mostró esa orden
  | { t: 'reloj'; fecha?: string; hora?: string }   // [Ampliación] el reloj del equipo marca eso tras alguna orden (`dd/mm/aaaa`, `hh:mm`)
  | { t: 'cwd'; ruta: string; ambito?: 'ultimo' }   // [Ampliación] 'ultimo': hay que estar ahí ahora; si no, basta con haber pasado
  | { t: 'prompt'; igual: string }
  | { t: 'fs'; asserts: FsAssert[] }
  | {
      t: 'out';
      contiene?: string;
      regex?: string;
      flags?: string;               // [Ampliación] flags extra de `regex` ('i'); 'm' va siempre
      noContiene?: string;          // [Ampliación] la salida NO contiene el texto
      ambito: 'ultimo' | 'cualquiera';
    }
  | { t: 'all'; items: ItemValidador[] }
  | { t: 'seq'; items: ItemValidador[] }
  | { t: 'nunca'; patron: string; flags?: string }   // [Ampliación] ninguna orden escrita cumple la expresión (retos extra)
  | { t: 'script'; ruta: string; casos: CasoScript[] };

/**
 * [Ampliación] Parte de un `all` o `seq`. En el primer nivel de un paso, reto, extra o alerta cada parte
 * es un objetivo que ve el alumno y lleva `nombre`. El nombre dice qué se pide, nunca cómo: en los extras
 * y en la alerta roja no hay ayudas, así que solo repite lo que ya dice el enunciado.
 */
export type ItemValidador = Validator & { nombre?: string };

export interface CasoScript {
  args?: string[];
  stdin?: string[];
  fsAdicional?: VfsSeed;
  salidaEsperada: string[];
  modo: 'igual' | 'contiene';
  noContiene?: string[];            // [Ampliación] textos que NO deben aparecer en la salida
  efectosFs?: FsAssert[];
}

/** [Ampliación] Solución de referencia. Sirve al profesor y a los tests automáticos
 *  (cada reto debe superarse ejecutando exactamente esto sobre su escenario). */
export interface Solucion {
  comandos?: string[];                   // órdenes en la consola, en orden
  ficheros?: { [ruta: string]: string }; // ficheros .bat que el alumno escribe con notepad o copy con
  respuestas?: string[];                 // respuestas a preguntas (S/N, F/D, Yes/No/All); '^C' = pulsar Ctrl+C
}

export interface TutorialStep {
  id: string;
  titulo?: string;                       // [Ampliación] nombre corto en la lista de pasos (si falta: comandoSugerido)
  texto: string;
  informativo?: boolean;
  /** [Ampliación] El paso empieza en una consola nueva abierta como administrador (y ya sigue así). */
  administrador?: boolean;
  /** [Ampliación] Qué acaba de ver el alumno: se muestra al completar el paso, antes del siguiente. */
  explicacion?: string;
  comandoSugerido?: string;
  validador?: Validator;
  solucion?: Solucion;                   // [Ampliación] órdenes del paso cuando no basta con comandoSugerido (pruebas)
}

export interface ChallengeDef {
  id: string;
  titulo: string;
  enunciado: string;
  jefe?: boolean;
  /** [Ampliación] Primero hay que investigar: se permiten más órdenes sin avance antes de contar un fallo. */
  explorar?: boolean;
  cwd?: string;
  setup?: VfsSeed;
  promptInicial?: string;                // [Ampliación] formato del prompt al empezar el reto (m02-r8 empieza en `Neo$G`)
  administrador?: boolean;                // [Ampliación] consola abierta como administrador
  reloj?: string;                        // [Ampliación] fecha y hora del equipo al empezar (`dd/mm/aaaa hh:mm`); si falta, la real
  validador: Validator;
  pista1: string;
  pista2: string;
  solucion: Solucion;                    // [Ampliación]
}

/** [Ampliación] Reto extra opcional de una misión: sin pistas ni jefe. Ver `extras.ts`. */
export type ExtraDef = Omit<ChallengeDef, 'jefe' | 'pista1' | 'pista2'>;

export interface MissionDef {
  id: string;
  numero: number;
  titulo: string;
  introduccion: string;
  comandosNuevos: string[];
  baseFs: VfsSeed;
  cwdInicial: string;
  tutorialFs?: VfsSeed;                  // [Ampliación] parche sobre baseFs solo para el tutorial
  tutorial: TutorialStep[];
  retos: ChallengeDef[];
}

export const r = String.raw;

/** [Ampliación] Tarea de La Prueba (GDD 12.3). Sin pistas ni tutorial. */
export interface TareaPrueba {
  id: string;                            // '1.1' … '5.5'
  nivel: 1 | 2 | 3 | 4 | 5;
  enunciado: string;
  cwd: string;
  setup?: VfsSeed;
  promptInicial?: string;
  validador: Validator;
  solucion: Solucion;
}
