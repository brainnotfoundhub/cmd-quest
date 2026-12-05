// choice (misión 13): pregunta y deja la opción elegida en ERRORLEVEL (1, 2, 3…).
// Capturado en Windows 11 es-ES (tests/golden/windows/m13): `Pregunta [S,N]?S`, con /n `Pregunta 3`.
// Los mensajes de error, salvo /T sin /D, son [Sin captura].

import type { ComandoInterno } from '../shell/tipos';

/** Separa `/c sn`, `/c:sn`, `/m "texto"`, `/t 10`, `/d s`, `/n`, `/cs`. */
function leerOpciones(args: string[]): Map<string, string> | string {
  const o = new Map<string, string>();
  for (let i = 0; i < args.length; i++) {
    const m = /^\/([a-z]+)(?::(.*))?$/i.exec(args[i]);
    if (!m) return args[i];
    const clave = m[1].toLowerCase();
    if (clave === 'n' || clave === 'cs') {
      o.set(clave, '');
      continue;
    }
    if (!['c', 'm', 't', 'd'].includes(clave)) return args[i];
    const valor = m[2] ?? args[++i];
    if (valor === undefined) return args[i - 1];
    o.set(clave, valor);
  }
  return o;
}

export const choice: ComandoInterno = {
  nombres: ['choice'],
  async ejecutar(ctx) {
    const o = leerOpciones(ctx.args);
    const fallo = (texto: string) => {
      ctx.error('SINTAXIS', `ERROR: Sintaxis no válida. ${texto}\nEscriba "CHOICE /?" para obtener detalles de uso.`);
      ctx.codigoSalida(255);
    };
    if (typeof o === 'string') return fallo(`Argumento u opción no válido: "${o}".`);
    const distinguir = o.has('cs');
    const opciones = o.get('c') ?? 'SN';
    const clave = (c: string) => (distinguir ? c : c.toUpperCase());
    if (opciones === '' || new Set([...opciones].map(clave)).size !== opciones.length) {
      return fallo('No se permiten opciones duplicadas.');
    }
    const defecto = o.get('d');
    const espera = o.get('t');
    if (espera !== undefined && defecto === undefined) return fallo('/T puede especificarse solo si se especifica /D.');
    if (defecto !== undefined && espera === undefined) return fallo('/D puede especificarse solo si se especifica /T.');
    if (defecto !== undefined && (defecto.length !== 1 || ![...opciones].map(clave).includes(clave(defecto)))) {
      return fallo('El valor predeterminado especificado no es una opción válida.');
    }
    if (espera !== undefined && (!/^\d+$/.test(espera) || +espera > 9999)) {
      return fallo('El valor de tiempo de espera no es válido. El intervalo válido es de 0 a 9999.');
    }

    const mensaje = o.get('m');
    const lista = opciones.split('').join(',');
    // `Quieres seguir [S,N]?` y, con /n, `Opcion (1-3): ` (capturado: el texto lleva un espacio detrás).
    let pregunta = mensaje !== undefined && mensaje !== '' ? mensaje + ' ' : '';
    if (!o.has('n')) pregunta += `[${lista}]?`;
    ctx.stdout.escribir(pregunta);

    const elegir = (c: string) => {
      const i = [...opciones].map(clave).indexOf(clave(c));
      ctx.stdout.linea(opciones[i]);
      ctx.codigoSalida(i + 1);
    };

    // Con /t: si no se pulsa nada a tiempo, la opción /d. Sin teclado (scripts de prueba), también.
    const leer = async (): Promise<string | null> => {
      if (espera === undefined) return ctx.stdin.leerTecla();
      let vencido = false;
      const temporizador = ctx.esperar(+espera * 1000).then(() => {
        vencido = true;
        return null;
      });
      const tecla = await Promise.race([ctx.stdin.leerTecla(), temporizador]);
      if (vencido) ctx.teclado?.cancelar?.();
      return tecla;
    };

    for (;;) {
      const tecla = await leer();
      if (tecla === null) {
        if (defecto !== undefined) return elegir(defecto);
        ctx.stdout.linea();
        // Ctrl+C o fin de la entrada.
        return ctx.codigoSalida(ctx.interrupcion?.pendiente ? 0 : 255);
      }
      const c = tecla.slice(0, 1);
      if (c !== '' && [...opciones].map(clave).includes(clave(c))) return elegir(c);
      // Una tecla que no vale: Windows pita y sigue esperando.
    }
  },
};
