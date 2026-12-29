// Vigilancia: avisa al profesor de cuándo un alumno deja la ventana del juego. Aquí, lo que no depende
// del navegador ni de Firebase: ajustes, detector de salidas y resumen para el panel.
// El navegador solo dice que se ha ido, nunca qué ha abierto.

export const ZONAS = ['mision', 'extra', 'alerta', 'prueba'] as const;
export type Zona = (typeof ZONAS)[number];
export const NOMBRE_ZONA: Record<Zona, string> = { mision: 'Misiones', extra: 'Retos extra', alerta: 'Alerta roja', prueba: 'La Prueba' };

/** `oculta`: dejó de ver el juego (otra pestaña, minimizado o tapado). `foco`: lo ve, pero usa otra ventana. */
export type TipoSalida = 'oculta' | 'foco';

export interface ConfigVigilancia {
  activa: boolean;
  zonas: Zona[];
  /** Las salidas más cortas no cuentan. */
  segundos: number;
  /** Aviso emergente en el panel del profesor. */
  avisar: boolean;
}
export const OPCIONES_SEGUNDOS = [3, 5, 10] as const;
/** Apagada hasta que el profesor la encienda. */
export const VIGILANCIA_INICIAL: ConfigVigilancia = { activa: false, zonas: [...ZONAS], segundos: 3, avisar: true };

/** Salidas que se guardan por alumno y día, para no gastar el plan gratuito (lo aplican las reglas). */
export const TOPE_SALIDAS = 100;
/** Las salidas se borran pasados estos días. */
export const DIAS_GUARDADAS = 30;
const DIA_MS = 86_400_000;
/** Sin noticias tanto tiempo ya no es «fuera ahora»: cerró la pestaña o apagó el PC. */
const SIN_VUELTA_MS = 3_600_000;

export const vigila = (c: ConfigVigilancia | undefined, zona: Zona) => c?.activa === true && c.zonas.includes(zona);

export interface Lugar {
  zona: Zona;
  /** Dónde exactamente: «Misión 4». */
  detalle: string;
}

export interface NuevaSalida extends Lugar {
  tipo: TipoSalida;
  /** Milisegundos que llevaba fuera al apuntarla. */
  antes: number;
  /** Lo que duró, si al apuntarla ya había vuelto. */
  ms: number | null;
}

export interface Dependencias {
  ahora(): number;
  /** Llama a `fn` pasados `ms`; devuelve cómo cancelarlo. */
  programar(fn: () => void, ms: number): () => void;
  /** Apunta una salida y devuelve cómo cerrarla con su duración. */
  apuntar(s: NuevaSalida): (ms: number) => void;
  /** Ha vuelto de una salida que contaba. */
  alVolver(ms: number): void;
}

/** Decide qué salidas cuentan. Se le dice en cada cambio si el alumno está fuera o no. */
export class DetectorSalidas {
  private salida: { desde: number; tipo: TipoSalida; lugar: Lugar; umbral: number; cancelar: () => void; cerrar: ((ms: number) => void) | null } | null = null;
  private readonly d: Dependencias;
  constructor(d: Dependencias) {
    this.d = d;
  }

  /** `lugar`: dónde está jugando, o `null` si ahí no se vigila. */
  fuera(tipo: TipoSalida, lugar: Lugar | null, segundos: number): void {
    if (this.salida) {
      if (tipo === 'oculta') this.salida.tipo = tipo;
      return;
    }
    if (!lugar) return;
    const umbral = segundos * 1000;
    const s = { desde: this.d.ahora(), tipo, lugar, umbral, cancelar: () => {}, cerrar: null as ((ms: number) => void) | null };
    this.salida = s;
    s.cancelar = this.d.programar(() => {
      if (this.salida !== s) return;
      s.cerrar = this.d.apuntar({ ...s.lugar, tipo: s.tipo, antes: this.lleva(s.desde), ms: null });
    }, umbral);
  }

  dentro(): void {
    const s = this.salida;
    if (!s) return;
    this.salida = null;
    s.cancelar();
    const ms = this.lleva(s.desde);
    if (s.cerrar) s.cerrar(ms);
    // El navegador puede dormir la pestaña y no haber dejado que saltara el temporizador.
    else if (ms >= s.umbral) this.d.apuntar({ ...s.lugar, tipo: s.tipo, antes: ms, ms });
    else return;
    this.d.alVolver(ms);
  }

  parar(): void {
    this.salida?.cancelar();
    this.salida = null;
  }

  private lleva(desde: number): number {
    return Math.min(DIA_MS, Math.max(0, Math.round(this.d.ahora() - desde)));
  }
}

export interface Salida extends Lugar {
  uid: string;
  id: string;
  tipo: TipoSalida;
  /** Hora del servidor. */
  ini: number;
  /** `null`: no ha vuelto. */
  ms: number | null;
}

/** `ms: null` y `fuera: false`: no consta cuándo volvió. */
export interface SalidaVista extends Salida {
  fuera: boolean;
}

export interface ResumenPersona {
  uid: string;
  veces: number;
  total: number;
  larga: number;
  /** De la más reciente a la más antigua. */
  salidas: SalidaVista[];
}

/** Agrupa por persona, de más a menos salidas. Solo la última de cada una puede seguir abierta. */
export function resumirSalidas(salidas: readonly Salida[], ahora: number): ResumenPersona[] {
  const grupos = new Map<string, Salida[]>();
  for (const s of salidas) {
    const g = grupos.get(s.uid);
    if (g) g.push(s);
    else grupos.set(s.uid, [s]);
  }
  return [...grupos]
    .map(([uid, lista]) => {
      const vistas = lista
        .sort((a, b) => b.ini - a.ini)
        .map((s, i) => ({ ...s, fuera: s.ms === null && i === 0 && ahora - s.ini < SIN_VUELTA_MS }));
      const duraciones = vistas.map((s) => duracionDe(s, ahora) ?? 0);
      return { uid, veces: vistas.length, total: duraciones.reduce((a, b) => a + b, 0), larga: Math.max(...duraciones), salidas: vistas };
    })
    .sort((a, b) => b.veces - a.veces || b.total - a.total);
}

export function duracionDe(s: SalidaVista, ahora: number): number | null {
  return s.fuera ? Math.max(0, ahora - s.ini) : s.ms;
}

/** «45 s», «2 min 05 s», «1 h 03 min». */
export function tiempoFuera(ms: number): string {
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s} s`;
  if (s < 3600) return `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')} s`;
  return `${Math.floor(s / 3600)} h ${String(Math.floor((s % 3600) / 60)).padStart(2, '0')} min`;
}
