// Red y equipo (misión 13): ipconfig, ping, hostname, whoami.
// Formatos capturados en Windows 11 es-ES (tests/golden/windows/m13). Los datos (IP, MAC,
// equipos) son ficticios. [Sin captura]: el adaptador Wi-Fi desconectado y `ping -t` con Ctrl+C.

import { MSG } from '../i18n/es-ES';
import { AYUDA_M13 } from './ayuda_m13';
import type { ComandoInterno, ContextoOrden } from '../shell/tipos';

const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MESES = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre',
  'diciembre',
];

/** `sábado, 5 de diciembre de 2026 8:00:00` (fecha larga es-ES). */
export function fechaLarga(d: Date): string {
  const dos = (n: number) => String(n).padStart(2, '0');
  return `${DIAS[d.getDay()]}, ${d.getDate()} de ${MESES[d.getMonth()]} de ${d.getFullYear()} ${d.getHours()}:${dos(d.getMinutes())}:${dos(d.getSeconds())}`;
}

/** Espera `ms` en trozos para atender Ctrl+C. Devuelve `true` si se pulsó. */
async function esperarInterrumpible(ctx: ContextoOrden, ms: number): Promise<boolean> {
  for (let t = 0; t < ms; t += 100) {
    if (ctx.interrupcion?.pendiente || ctx.senal?.aborted) return true;
    await ctx.esperar(Math.min(100, ms - t));
  }
  return Boolean(ctx.interrupcion?.pendiente || ctx.senal?.aborted);
}

// ------------------------------------------------------------------ ipconfig

/** `   Dirección IPv4. . . . : 192.168.10.25`. La lista de sufijos va pegada a los dos puntos. */
function campo(etiqueta: string, valor: string): string {
  return `   ${etiqueta}${etiqueta.endsWith('DNS') ? '' : ' '}: ${valor}`;
}

export const ipconfig: ComandoInterno = {
  nombres: ['ipconfig'],
  ejecutar(ctx) {
    const m = ctx.maquina;
    const a = m.adaptador;
    const op = ctx.args[0]?.toLowerCase();
    const out = (l = '') => ctx.stdout.linea(l);

    if (op === '/flushdns') {
      out();
      out('Configuración IP de Windows');
      out();
      out('Se vació correctamente la caché de resolución de DNS.');
      return;
    }
    if (op === '/release' || op === '/renew' || op === '/release6' || op === '/renew6') {
      return ctx.aviso('FUERA_DE_AULA', `[Aula] ipconfig ${op} está desactivado: en el aula dejaría el equipo sin red.`);
    }
    if (op === '/displaydns' || op === '/registerdns' || op?.startsWith('/showclassid') || op?.startsWith('/setclassid') || op === '/allcompartments') {
      return ctx.aviso('NO_SOPORTADO', MSG.noSoportado(`ipconfig ${op}`));
    }
    if (op !== undefined && op !== '/all') {
      // Capturado: línea en blanco, el error y la ayuda.
      ctx.stdout.linea();
      ctx.stdout.linea('Error: línea de comandos desconocida o incompleta.');
      ctx.stdout.escribir(AYUDA_M13.ipconfig);
      ctx.codigoSalida(1);
      return;
    }

    const todo = op === '/all';
    out();
    out('Configuración IP de Windows');
    out();
    if (todo) {
      out(campo('Nombre de host. . . . . . . . .', m.equipo));
      out(campo('Sufijo DNS principal  . . . . .', ''));
      out(campo('Tipo de nodo. . . . . . . . . .', 'híbrido'));
      out(campo('Enrutamiento IP habilitado. . .', 'no'));
      out(campo('Proxy WINS habilitado . . . . .', 'no'));
      out(campo('Lista de búsqueda de sufijos DNS', m.dominio));
    }

    out();
    out(`Adaptador de Ethernet ${a.nombre}:`);
    out();
    out(campo('Sufijo DNS específico para la conexión. .', m.dominio));
    if (todo) {
      const hoy = ctx.reloj.ahora();
      const obtenida = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate(), 8, 0, 0);
      const expira = new Date(obtenida.getTime() + 24 * 3600_000);
      out(campo('Descripción . . . . . . . . . . . . . . .', a.descripcion));
      out(campo('Dirección física. . . . . . . . . . . . .', a.mac));
      out(campo('DHCP habilitado . . . . . . . . . . . . .', 'sí'));
      out(campo('Configuración automática habilitada . . .', 'sí'));
      out(campo('Vínculo: dirección IPv6 local. . .', `${a.ipv6}(Preferido) `));
      out(campo('Dirección IPv4. . . . . . . . . . . . . .', `${a.ipv4}(Preferido) `));
      out(campo('Máscara de subred . . . . . . . . . . . .', a.mascara));
      out(campo('Concesión obtenida. . . . . . . . . . . .', fechaLarga(obtenida)));
      out(campo('La concesión expira . . . . . . . . . . .', fechaLarga(expira)));
      out(campo('Puerta de enlace predeterminada . . . . .', a.puerta));
      out(campo('Servidor DHCP . . . . . . . . . . . . . .', a.puerta));
      out(campo('IAID DHCPv6 . . . . . . . . . . . . . . .', '104627263'));
      out(campo('DUID de cliente DHCPv6. . . . . . . . . .', `00-01-00-01-2E-4F-11-22-${a.mac}`));
      out(campo('Servidores DNS. . . . . . . . . . . . . .', '192.168.10.2'));
      out(campo('NetBIOS sobre TCP/IP. . . . . . . . . . .', 'habilitado'));
    } else {
      out(campo('Vínculo: dirección IPv6 local. . .', a.ipv6));
      out(campo('Dirección IPv4. . . . . . . . . . . . . .', a.ipv4));
      out(campo('Máscara de subred . . . . . . . . . . . .', a.mascara));
      out(campo('Puerta de enlace predeterminada . . . . .', a.puerta));
    }

    out();
    out('Adaptador de LAN inalámbrica Wi-Fi:');
    out();
    out(campo('Estado de los medios. . . . . . . . . . .', 'medios desconectados'));
    out(campo('Sufijo DNS específico para la conexión. .', ''));
    if (todo) {
      out(campo('Descripción . . . . . . . . . . . . . . .', 'Intel(R) Wi-Fi 6E AX211 160MHz'));
      out(campo('Dirección física. . . . . . . . . . . . .', '3C-7C-3F-4D-5E-6F'));
      out(campo('DHCP habilitado . . . . . . . . . . . . .', 'sí'));
      out(campo('Configuración automática habilitada . . .', 'sí'));
    }
  },
};

// ------------------------------------------------------------------ ping

const IPV4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;

function esIpv4(t: string): boolean {
  const m = IPV4.exec(t);
  return m !== null && m.slice(1).every((x) => +x <= 255);
}

export const ping: ComandoInterno = {
  nombres: ['ping'],
  async ejecutar(ctx) {
    let n = 4;
    let siempre = false;
    let bytes = 32;
    let espera = 4000;
    let solo4 = false;
    let destino: string | undefined;
    const args = ctx.args;
    for (let i = 0; i < args.length; i++) {
      const a = args[i];
      const op = /^[-/]([a-z0-9]+)$/i.exec(a)?.[1].toLowerCase();
      if (op === undefined) {
        destino = a;
        continue;
      }
      const numero = () => {
        const v = args[++i];
        return v !== undefined && /^\d+$/.test(v) ? parseInt(v, 10) : null;
      };
      if (op === 't') siempre = true;
      else if (op === '4') solo4 = true;
      else if (op === 'a' || op === '6') continue;
      else if (op === 'n' || op === 'l' || op === 'w') {
        const v = numero();
        if (v === null) {
          ctx.stderr.linea(`Debe especificarse un valor para la opción -${op}.`);
          return ctx.codigoSalida(1);
        }
        if (op === 'n') n = Math.max(1, v);
        else if (op === 'l') bytes = Math.min(v, 65500);
        else espera = v;
      } else {
        ctx.stderr.linea(`Opción -${op} incorrecta.`);
        return ctx.codigoSalida(1);
      }
    }
    if (destino === undefined) {
      ctx.stdout.escribir(AYUDA_M13.ping);
      return ctx.codigoSalida(1);
    }

    // ¿A qué dirección? Por nombre, `localhost` y el propio equipo van por IPv6 (como Windows).
    const m = ctx.maquina;
    const nombre = destino;
    let ip: string;
    let ms: number | null;
    let cabecera: string;
    let ipv6 = false;
    if (esIpv4(nombre)) {
      ip = nombre;
      ms = m.respuestaIp(ip);
      cabecera = ip;
    } else if (nombre.toLowerCase() === 'localhost' || nombre.toLowerCase() === m.equipo.toLowerCase()) {
      ipv6 = !solo4;
      const local = nombre.toLowerCase() === 'localhost';
      ip = solo4 ? (local ? '127.0.0.1' : m.adaptador.ipv4) : local ? '::1' : m.adaptador.ipv6;
      ms = 0;
      cabecera = `${m.equipo} [${ip}]`;
    } else {
      const h = m.resolver(nombre);
      if (!h) {
        ctx.error('HOST_NO_ENCONTRADO', `La solicitud de ping no pudo encontrar el host ${nombre}. Compruebe el nombre y\nvuelva a intentarlo.`);
        return ctx.codigoSalida(1);
      }
      ip = h.ip;
      ms = h.ms;
      cabecera = `${nombre} [${ip}]`;
    }
    const ttl = ip.startsWith('192.168.') || ip.startsWith('127.') ? 128 : 116;

    ctx.stdout.linea();
    ctx.stdout.linea(`Haciendo ping a ${cabecera} con ${bytes} bytes de datos:`);
    const tiempos: number[] = [];
    let enviados = 0;
    let interrumpido = false;
    const limite = siempre ? 10_000 : n;
    for (let k = 0; k < limite; k++) {
      enviados++;
      if (ms === null) {
        interrumpido = await esperarInterrumpible(ctx, Math.min(espera, 4000));
        if (interrumpido) {
          enviados--;
          break;
        }
        ctx.stdout.linea('Tiempo de espera agotado para esta solicitud.');
      } else {
        const t = ms === 0 ? 0 : ms + [0, 1, 0, 2][k % 4];
        tiempos.push(t);
        const tiempo = t === 0 ? 'tiempo<1m' : `tiempo=${t}ms`;
        ctx.stdout.linea(ipv6 ? `Respuesta desde ${ip}: ${tiempo} ` : `Respuesta desde ${ip}: bytes=${bytes} ${tiempo} TTL=${ttl}`);
      }
      if (k < limite - 1 && ms !== null) {
        interrumpido = await esperarInterrumpible(ctx, 1000);
        if (interrumpido) break;
      }
    }

    const recibidos = tiempos.length;
    const perdidos = enviados - recibidos;
    ctx.stdout.linea();
    ctx.stdout.linea(`Estadísticas de ping para ${ip}:`);
    ctx.stdout.linea(`    Paquetes: enviados = ${enviados}, recibidos = ${recibidos}, perdidos = ${perdidos}`);
    ctx.stdout.linea(`    (${enviados === 0 ? 0 : Math.round((perdidos * 100) / enviados)}% perdidos),`);
    if (recibidos > 0) {
      const media = Math.round(tiempos.reduce((a, b) => a + b, 0) / recibidos);
      ctx.stdout.linea('Tiempos aproximados de ida y vuelta en milisegundos:');
      ctx.stdout.linea(`    Mínimo = ${Math.min(...tiempos)}ms, Máximo = ${Math.max(...tiempos)}ms, Media = ${media}ms`);
    }
    if (interrumpido) {
      ctx.stdout.linea('Control-C');
      ctx.stdout.linea('^C');
      if (!ctx.lote) ctx.interrupcion?.atender();
    }
    ctx.codigoSalida(recibidos > 0 ? 0 : 1);
  },
};

// ------------------------------------------------------------------ hostname y whoami

export const hostname: ComandoInterno = {
  nombres: ['hostname'],
  ejecutar(ctx) {
    if (ctx.args.length > 0) {
      // Windows lo dice en inglés.
      ctx.stderr.linea('sethostname: Use the System Control Panel to set the hostname.');
      return ctx.codigoSalida(1);
    }
    ctx.stdout.linea(ctx.maquina.equipo);
  },
};

export const whoami: ComandoInterno = {
  nombres: ['whoami'],
  ejecutar(ctx) {
    if (ctx.args.length > 0) return ctx.aviso('NO_SOPORTADO', MSG.noSoportado(`whoami ${ctx.args[0]}`));
    ctx.stdout.linea(`${ctx.maquina.equipo}\\${ctx.maquina.usuario}`.toLowerCase());
  },
};

