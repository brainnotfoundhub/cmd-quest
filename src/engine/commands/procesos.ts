// Procesos y apagado (misión 13): tasklist, taskkill, shutdown.
// Formatos capturados en Windows 11 es-ES (tests/golden/windows/m13) salvo lo marcado [Sin captura].
// Los procesos son ficticios (src/engine/sistema/maquina.ts). shutdown nunca apaga nada.

import { MSG } from '../i18n/es-ES';
import type { ComandoInterno } from '../shell/tipos';
import type { Proceso } from '../sistema/maquina';
import { crearComodin } from '../vfs/nombres';
import { AYUDA_M13 } from './ayuda_m13';
import { miles } from './comun';

/** Opciones con valor (`/fi "x"`, `/im x`): separa `/clave valor` de los modificadores sueltos. */
function opciones(args: string[]): { clave: string; valor?: string }[] {
  const out: { clave: string; valor?: string }[] = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (/^[-/]/.test(a)) {
      const clave = a.slice(1).toLowerCase();
      const conValor = ['fi', 'fo', 'im', 'pid', 't', 'c', 'm', 'd', 's', 'u', 'p'].includes(clave);
      const siguiente = args[i + 1];
      out.push({ clave, valor: conValor && siguiente !== undefined && !/^[-/]/.test(siguiente) ? args[++i] : undefined });
    } else out.push({ clave: '', valor: a });
  }
  return out;
}

const SIN_TAREAS = 'INFORMACIÓN: no hay tareas ejecutándose que coincidan con los\ncriterios especificados.';

// ------------------------------------------------------------------ tasklist

function filtro(texto: string): ((p: Proceso) => boolean) | null {
  const m = /^\s*(imagename|pid)\s+(eq|ne)\s+(.+?)\s*$/i.exec(texto);
  if (!m) return null;
  const [, campo, op, valor] = m;
  let cumple: (p: Proceso) => boolean;
  if (campo.toLowerCase() === 'pid') cumple = (p) => String(p.pid) === valor;
  else {
    const patron = crearComodin(valor);
    cumple = (p) => patron(p.imagen);
  }
  return op.toLowerCase() === 'eq' ? cumple : (p) => !cumple(p);
}

export const tasklist: ComandoInterno = {
  nombres: ['tasklist'],
  ejecutar(ctx) {
    let lista = ctx.maquina.procesos;
    let formato = 'table';
    let cabecera = true;
    for (const o of opciones(ctx.args)) {
      if (o.clave === 'fi') {
        const f = o.valor ? filtro(o.valor) : null;
        if (!f) {
          return ctx.aviso('NO_SOPORTADO', MSG.noSoportado('Ese filtro de tasklist (usa "imagename eq nombre" o "pid eq número")'));
        }
        lista = lista.filter(f);
      } else if (o.clave === 'fo') {
        formato = (o.valor ?? '').toLowerCase();
        if (!['table', 'list', 'csv'].includes(formato)) {
          ctx.stderr.linea(`ERROR: valor no válido para la opción "/fo".`); // [Sin captura]
          return ctx.codigoSalida(1);
        }
      } else if (o.clave === 'nh') cabecera = false;
      else return ctx.aviso('NO_SOPORTADO', MSG.noSoportado(`La opción /${o.clave || o.valor} de tasklist`));
    }

    if (lista.length === 0) {
      ctx.stdout.linea(SIN_TAREAS);
      return;
    }
    const kb = (p: Proceso) => `${miles(p.memoria)} KB`;
    if (formato === 'csv') {
      if (cabecera) ctx.stdout.linea('"Nombre de imagen","PID","Nombre de sesión","Núm. de sesión","Uso de memoria"');
      for (const p of lista) ctx.stdout.linea(`"${p.imagen}","${p.pid}","${p.sesion}","${p.numSesion}","${kb(p)}"`);
      return;
    }
    if (formato === 'list') {
      for (const p of lista) {
        ctx.stdout.linea();
        ctx.stdout.linea(`Nombre de imagen: ${p.imagen}`);
        ctx.stdout.linea(`PID:              ${p.pid}`);
        ctx.stdout.linea(`Nombre de sesión: ${p.sesion}`);
        ctx.stdout.linea(`Núm. de sesión:   ${p.numSesion}`);
        ctx.stdout.linea(`Uso de memoria:   ${kb(p)}`);
      }
      return;
    }
    ctx.stdout.linea(); // también con /nh (capturado)
    if (cabecera) {
      ctx.stdout.linea('Nombre de imagen               PID Nombre de sesión Núm. de ses Uso de memor');
      ctx.stdout.linea('========================= ======== ================ =========== ============');
    }
    for (const p of lista) {
      ctx.stdout.linea(
        p.imagen.slice(0, 25).padEnd(25) +
          ' ' + String(p.pid).padStart(8) +
          ' ' + p.sesion.padEnd(16) +
          ' ' + String(p.numSesion).padStart(11) +
          ' ' + kb(p).padStart(12),
      );
    }
  },
};

// ------------------------------------------------------------------ taskkill

export const taskkill: ComandoInterno = {
  nombres: ['taskkill'],
  ejecutar(ctx) {
    const ops = opciones(ctx.args);
    const forzar = ops.some((o) => o.clave === 'f');
    const imagenes = ops.filter((o) => o.clave === 'im').map((o) => o.valor ?? '');
    const pids = ops.filter((o) => o.clave === 'pid').map((o) => o.valor ?? '');
    const otra = ops.find((o) => !['f', 'im', 'pid', 't'].includes(o.clave));
    if (otra) {
      // [Sin captura]
      ctx.error('SINTAXIS', `ERROR: argumento u opción no válido: "${otra.clave ? '/' + otra.clave : otra.valor}".\nEscriba "TASKKILL /?" para obtener más información de uso.`);
      return ctx.codigoSalida(1);
    }
    if (imagenes.length + pids.length === 0 || [...imagenes, ...pids].includes('')) {
      ctx.error('SINTAXIS', 'Error: Sintaxis incorrecta. No se han especificado los parámetros /FI ni /PID ni /IM.\nEscriba "TASKKILL /?" para obtener más información de uso.');
      return ctx.codigoSalida(1);
    }

    const m = ctx.maquina;
    let codigo = 0;
    // Por PID, los mensajes no llevan el nombre (capturado: `se envió la señal de término al proceso con PID 2056`).
    const objetivos: { escrito: string; porPid: boolean; procesos: Proceso[] }[] = [
      ...pids.map((p) => ({ escrito: p, porPid: true, procesos: m.procesos.filter((x) => String(x.pid) === p) })),
      ...imagenes.map((i) => {
        const patron = crearComodin(i);
        return { escrito: i, porPid: false, procesos: m.procesos.filter((x) => patron(x.imagen)) };
      }),
    ];
    for (const { escrito, porPid, procesos } of objetivos) {
      if (procesos.length === 0) {
        ctx.error('PROCESO_NO_ENCONTRADO', `ERROR: no se encontró el proceso "${escrito}".`);
        codigo = 128;
        continue;
      }
      for (const p of procesos) {
        const quien = porPid ? `con PID ${p.pid}` : `"${p.imagen}" con PID ${p.pid}`;
        if (p.propio) {
          ctx.nota(
            `[Aula] ${p.imagen} (PID ${p.pid}) es esta misma consola. En Windows se cerraría la ventana; aquí no se cierra.`,
          );
          codigo = codigo || 1;
          continue;
        }
        if (p.protegido) {
          // [Sin captura]
          ctx.error('PROCESO_NO_TERMINADO', `ERROR: no se puede terminar el proceso ${quien}.\nMotivo: Acceso denegado.`);
          codigo = codigo || 1;
          continue;
        }
        if (p.soloForzado && !forzar) {
          ctx.error(
            'PROCESO_NO_TERMINADO',
            `ERROR: no se puede terminar el proceso ${quien}.\nMotivo: este proceso solo se puede terminar de forma forzada (con la opción /F).`, // [Sin captura]
          );
          codigo = codigo || 1;
          continue;
        }
        m.quitar(p.pid);
        ctx.anotar({ t: 'proceso', imagen: p.imagen });
        ctx.stdout.linea(
          forzar
            ? `Correcto: se terminó el proceso ${quien}.` // [Sin captura]
            : `Correcto: se envío la señal de término al proceso ${quien}.`, // "envío" con tilde: así sale en Windows
        );
      }
    }
    ctx.codigoSalida(codigo);
  },
};

// ------------------------------------------------------------------ shutdown

export const shutdown: ComandoInterno = {
  nombres: ['shutdown'],
  ejecutar(ctx) {
    const ops = opciones(ctx.args);
    const m = ctx.maquina;
    const tiene = (c: string) => ops.some((o) => o.clave === c);
    if (ops.length === 0) {
      ctx.stdout.escribir(AYUDA_M13.shutdown);
      return ctx.codigoSalida(0);
    }
    if (tiene('a')) {
      if (!m.apagado) {
        ctx.stderr.linea('No se puede anular el apagado del sistema porque no se estaba apagando.(1116)');
        return ctx.codigoSalida(1116);
      }
      m.apagado = null;
      ctx.nota('[Aula] Apagado anulado. Windows lo avisa con una notificación, no en la consola.');
      ctx.codigoSalida(0);
      return;
    }
    const tipo = tiene('s') ? 's' : tiene('r') ? 'r' : null;
    if (!tipo) {
      if (tiene('l') || tiene('h') || tiene('p') || tiene('g')) {
        return ctx.aviso('FUERA_DE_AULA', '[Aula] Cerrar sesión, hibernar o apagar al momento están desactivados en el aula.');
      }
      ctx.stdout.escribir(AYUDA_M13.shutdown); // capturado con /xyz
      return ctx.codigoSalida(1);
    }
    const t = ops.find((o) => o.clave === 't');
    let segundos = 30;
    if (t) {
      if (t.valor === undefined || !/^\d+$/.test(t.valor) || +t.valor > 315_360_000) {
        ctx.stdout.escribir(AYUDA_M13.shutdown);
        return ctx.codigoSalida(87);
      }
      segundos = +t.valor;
    }
    if (m.apagado) {
      ctx.stderr.linea('Ya hay programado un apagado del sistema.(1190)'); // [Sin captura]
      return ctx.codigoSalida(1190);
    }
    m.apagado = { tipo, segundos };
    const que = tipo === 's' ? 'se apagaría' : 'se reiniciaría';
    const cuando = segundos === 0 ? 'ahora mismo' : `dentro de ${segundos} segundos`;
    ctx.nota(
      `[Aula] Simulación: el equipo ${que} ${cuando}. Windows lo avisa con una notificación. Para anularlo: shutdown /a`,
    );
    ctx.codigoSalida(0);
  },
};

