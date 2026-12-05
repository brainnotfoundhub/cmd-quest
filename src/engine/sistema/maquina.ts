// Equipo simulado de la misión 13: red, procesos y apagado (GDD 11.14).
// Todo es ficticio y no toca el equipo real. Los formatos de salida están en las órdenes.

export interface Proceso {
  imagen: string;
  pid: number;
  sesion: 'Services' | 'Console';
  numSesion: number;
  /** KB */
  memoria: number;
  /** Solo se cierra con /f (programa de consola, sin ventana). */
  soloForzado?: boolean;
  /** Proceso del sistema: taskkill da "Acceso denegado". */
  protegido?: boolean;
  /** La propia consola del alumno: [Aula] no se cierra. */
  propio?: boolean;
}

export interface Host {
  ip: string;
  /** Milisegundos de respuesta. `null`: no responde (tiempo de espera agotado). */
  ms: number | null;
}

export interface Adaptador {
  nombre: string;
  descripcion: string;
  mac: string;
  ipv4: string;
  mascara: string;
  puerta: string;
  ipv6: string;
}

/** Procesos al arrancar. `centinela.exe` y los `agente_*.exe` son los intrusos de la misión 13. */
function procesosIniciales(): Proceso[] {
  return [
    { imagen: 'System Idle Process', pid: 0, sesion: 'Services', numSesion: 0, memoria: 8, protegido: true },
    { imagen: 'System', pid: 4, sesion: 'Services', numSesion: 0, memoria: 1_236, protegido: true },
    { imagen: 'Registry', pid: 132, sesion: 'Services', numSesion: 0, memoria: 54_312, protegido: true },
    { imagen: 'smss.exe', pid: 468, sesion: 'Services', numSesion: 0, memoria: 1_104, protegido: true },
    { imagen: 'csrss.exe', pid: 704, sesion: 'Services', numSesion: 0, memoria: 5_820, protegido: true },
    { imagen: 'wininit.exe', pid: 788, sesion: 'Services', numSesion: 0, memoria: 6_904, protegido: true },
    { imagen: 'services.exe', pid: 860, sesion: 'Services', numSesion: 0, memoria: 10_512, protegido: true },
    { imagen: 'lsass.exe', pid: 884, sesion: 'Services', numSesion: 0, memoria: 21_736, protegido: true },
    { imagen: 'svchost.exe', pid: 1012, sesion: 'Services', numSesion: 0, memoria: 31_460, protegido: true },
    { imagen: 'svchost.exe', pid: 1096, sesion: 'Services', numSesion: 0, memoria: 15_288, protegido: true },
    { imagen: 'csrss.exe', pid: 1188, sesion: 'Console', numSesion: 1, memoria: 6_120, protegido: true },
    { imagen: 'winlogon.exe', pid: 1260, sesion: 'Console', numSesion: 1, memoria: 11_032, protegido: true },
    { imagen: 'dwm.exe', pid: 1372, sesion: 'Console', numSesion: 1, memoria: 98_644, protegido: true },
    { imagen: 'explorer.exe', pid: 4820, sesion: 'Console', numSesion: 1, memoria: 162_388 },
    { imagen: 'SearchHost.exe', pid: 5236, sesion: 'Console', numSesion: 1, memoria: 141_904 },
    { imagen: 'msedge.exe', pid: 6104, sesion: 'Console', numSesion: 1, memoria: 186_220 },
    { imagen: 'msedge.exe', pid: 6188, sesion: 'Console', numSesion: 1, memoria: 41_576 },
    { imagen: 'notepad.exe', pid: 7340, sesion: 'Console', numSesion: 1, memoria: 18_452 },
    { imagen: 'cmd.exe', pid: 7716, sesion: 'Console', numSesion: 1, memoria: 5_248, propio: true },
    { imagen: 'conhost.exe', pid: 7724, sesion: 'Console', numSesion: 1, memoria: 14_896, propio: true },
    { imagen: 'centinela.exe', pid: 8086, sesion: 'Console', numSesion: 1, memoria: 66_600, soloForzado: true },
    { imagen: 'agente_smith.exe', pid: 6660, sesion: 'Console', numSesion: 1, memoria: 99_999, soloForzado: true },
    { imagen: 'agente_brown.exe', pid: 6661, sesion: 'Console', numSesion: 1, memoria: 88_888, soloForzado: true },
    { imagen: 'agente_jones.exe', pid: 6662, sesion: 'Console', numSesion: 1, memoria: 77_777, soloForzado: true },
  ];
}

export class Maquina {
  readonly equipo: string;
  readonly usuario: string;
  /** Dominio DNS de la red del aula. */
  readonly dominio = 'zion.local';
  readonly adaptador: Adaptador = {
    nombre: 'Ethernet',
    descripcion: 'Intel(R) Ethernet Connection (17) I219-LM',
    mac: '3C-7C-3F-1A-2B-3C',
    ipv4: '192.168.10.25',
    mascara: '255.255.255.0',
    puerta: '192.168.10.1',
    ipv6: 'fe80::5d2a:9c41:7b3e:1f08%12',
  };
  procesos: Proceso[];
  /** Apagado o reinicio programado con `shutdown /s /t`. */
  apagado: { tipo: 's' | 'r'; segundos: number } | null = null;
  private hosts: Record<string, Host>;

  constructor(o: { equipo: string; usuario: string }) {
    this.equipo = o.equipo;
    this.usuario = o.usuario;
    this.procesos = procesosIniciales();
    this.hosts = {
      [o.equipo.toLowerCase()]: { ip: '192.168.10.25', ms: 0 },
      router: { ip: '192.168.10.1', ms: 1 },
      zion: { ip: '192.168.10.2', ms: 2 },
      nabucodonosor: { ip: '192.168.10.7', ms: 3 },
      logos: { ip: '192.168.10.8', ms: 4 },
      oraculo: { ip: '192.168.10.66', ms: null },
      'www.google.es': { ip: '142.250.184.3', ms: 14 },
      'www.google.com': { ip: '142.250.200.68', ms: 14 },
      'www.boe.es': { ip: '23.62.226.31', ms: 18 },
    };
  }

  /** Busca un host por nombre (`zion`, `zion.zion.local`, `www.google.es`). `null`: no existe. */
  resolver(nombre: string): Host | null {
    const n = nombre.toLowerCase().replace(new RegExp(`\\.${this.dominio.replace('.', '\\.')}$`), '');
    return this.hosts[n] ?? null;
  }

  /** Respuesta de una IP: las de la tabla con su tiempo; 127.x al instante; el resto no responde. */
  respuestaIp(ip: string): number | null {
    if (ip.startsWith('127.')) return 0;
    const h = Object.values(this.hosts).find((x) => x.ip === ip);
    if (h) return h.ms;
    if (ip === '8.8.8.8' || ip === '1.1.1.1') return 12;
    return null;
  }

  /** Termina un proceso. */
  quitar(pid: number): void {
    this.procesos = this.procesos.filter((p) => p.pid !== pid);
  }
}
