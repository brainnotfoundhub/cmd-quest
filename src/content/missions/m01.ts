import { type MissionDef, r } from './types';

// Misión 1 · Despertar (GDD 11.2)
export const m01: MissionDef = {
  id: 'm01',
  numero: 1,
  titulo: 'Despertar',
  introduccion: 'El sistema te ha despertado. Lo primero es aprender a hablar con él.',
  comandosNuevos: ['help', '/?', 'cls', 'ver', 'prompt', 'date /t', 'time /t', 'exit'],
  cwdInicial: 'C:\\Users\\Alumno',
  baseFs: {
    C: {
      Users: { Alumno: { Documents: {}, Pictures: {}, Desktop: {} } },
    },
  },
  tutorial: [
    {
      id: 'm01-t0',
      informativo: true,
      texto:
        'Esto es una **consola** de Windows (CMD): escribes una orden, pulsas Enter y Windows responde. En un PC de verdad se abre con `Win+R`, escribiendo `cmd` y pulsando Enter, o buscando "cmd" en el menú Inicio. Ojo: en Windows 11 el Terminal puede abrir PowerShell; si es así, escribe `cmd` para pasar a CMD.\n\nLa línea `C:\\Users\\Alumno>` es el **prompt**: te dice en qué carpeta estás y que Windows espera una orden.',
    },
    {
      id: 'm01-t0a',
      informativo: true,
      texto:
        'Antes de escribir nada: casi todas las órdenes de CMD siguen el mismo esquema, con las partes separadas por **espacios**:\n\n```\ncomando [opciones] [rutas]\n```\n**Comando**: qué quieres hacer. Por ejemplo, `copy` copia.\n**Opciones** (o modificadores): empiezan por `/` y cambian cómo lo hace. Por ejemplo, `/y` copia sin preguntar.\n**Rutas**: sobre qué fichero o carpeta actúa. Puede no haber ninguna, haber una o varias. En `copy`, primero va el origen y después el destino.\n\nEjemplo:\n\n```\ncopy /y C:\\Datos\\notas.txt D:\\Copias\n```\n`copy` es el comando, `/y` la opción, `C:\\Datos\\notas.txt` la ruta de origen y `D:\\Copias` la de destino. A CMD le dan igual las mayúsculas: `COPY` y `copy` son lo mismo.',
    },
    {
      id: 'm01-t0b',
      informativo: true,
      texto:
        'Una **ruta** (en inglés, **path**) es la dirección de un fichero o de una carpeta: la unidad, las carpetas separadas por `\\` y, al final, el fichero.\n\n```\nC:\\Users\\Alumno\\Documents\\notas.txt\n```\nHay dos tipos:\n**Ruta absoluta**: empieza por la unidad (`C:\\`). Es la dirección completa y funciona estés donde estés.\n**Ruta relativa**: no empieza por la unidad y se cuenta desde la carpeta en la que estás, la que dice el prompt. Si estás en `C:\\Users\\Alumno`, la ruta relativa `Documents\\notas.txt` es lo mismo que la absoluta `C:\\Users\\Alumno\\Documents\\notas.txt`.\n\nDos atajos: `.` es la carpeta actual y `..` la carpeta de arriba. Si un nombre tiene espacios, escribe la ruta entre comillas: `"C:\\Mis datos\\lista.txt"`. Moverte por carpetas con rutas lo practicarás en la misión 2.',
    },
    {
      id: 'm01-t1',
      texto:
        '`help` muestra la lista de órdenes. Escribe `help`. Después pide la ayuda de una orden concreta: `help cls` o `cls /?` (todas las órdenes tienen su ayuda con `/?`).',
      comandoSugerido: 'help',
      solucion: { comandos: ["help", "help cls"] },
      validador: {
        t: 'seq',
        items: [
          { t: 'ran', patron: r`^help$`, flags: 'i' },
          { t: 'ran', patron: r`^(help\s+cls|cls\s*/\?)$`, flags: 'i' },
        ],
      },
    },
    {
      id: 'm01-t2',
      texto: 'La pantalla se llena enseguida. `cls` la limpia. Escribe `cls` y después `ver`, que muestra la versión de Windows.',
      comandoSugerido: 'cls',
      solucion: { comandos: ["cls", "ver"] },
      validador: {
        t: 'seq',
        items: [
          { t: 'ran', patron: r`^cls$`, flags: 'i' },
          { t: 'ran', patron: r`^ver$`, flags: 'i' },
        ],
      },
    },
    {
      id: 'm01-t3',
      texto:
        '`date /t` muestra la fecha y `time /t` la hora. Escribe las dos. Si escribes `date` sin `/t`, Windows te pide una fecha nueva para **cambiarla**, y eso solo lo puede hacer un administrador: pulsa Enter sin escribir nada para salir.',
      comandoSugerido: 'date /t',
      solucion: { comandos: ["date /t", "time /t"] },
      validador: {
        t: 'all',
        items: [
          { t: 'ran', patron: r`^date\s*/t$`, flags: 'i' },
          { t: 'ran', patron: r`^time\s*/t$`, flags: 'i' },
        ],
      },
    },
    {
      id: 'm01-t4',
      texto:
        'El **prompt** se puede cambiar. `$G` es el signo `>` y `$P` la carpeta actual. Escribe `prompt Neo$G` y mira cómo cambia. Después déjalo como estaba con `prompt $P$G` (o `prompt` solo).',
      comandoSugerido: 'prompt Neo$G',
      solucion: { comandos: ["prompt Neo$G", "prompt $P$G"] },
      validador: {
        t: 'seq',
        items: [
          { t: 'prompt', igual: 'Neo>' },
          { t: 'prompt', igual: '$P$G' },
        ],
      },
    },
    {
      id: 'm01-t5',
      texto:
        'Por último, `exit` **cierra la consola**. En Windows se cierra la ventana de CMD; aquí, `exit` cierra la misión (o el Laboratorio) y te devuelve al mapa, con tu avance guardado. Escríbelo ahora para practicar: esta vez **no sales**, porque aún te quedan los retos. A partir de aquí, sí te sacará.',
      comandoSugerido: 'exit',
      solucion: { comandos: ['exit'] },
      validador: { t: 'ran', patron: r`^exit$`, flags: 'i' },
    },
  ],
  retos: [
    {
      id: 'm01-r1',
      titulo: 'Manual de instrucciones',
      enunciado: 'Muestra la ayuda de la orden `cls`.',
      validador: { t: 'ran', patron: r`^(help\s+cls|cls\s*/\?)$`, flags: 'i' },
      pista1: 'Hay dos formas de pedir la ayuda de una orden: con `help` delante o con `/?` detrás.',
      pista2: 'Escribe `help cls` o `cls /?`.',
      solucion: { comandos: ['help cls'] },
    },
    {
      id: 'm01-r2',
      titulo: 'Versión del sistema',
      enunciado: 'Muestra en pantalla la versión de Windows.',
      validador: { t: 'out', regex: r`Microsoft Windows \[Versión`, ambito: 'cualquiera' },
      pista1: 'Hay un comando de tres letras que dice qué versión de Windows usas.',
      pista2: 'Escribe `ver` y pulsa Enter.',
      solucion: { comandos: ['ver'] },
    },
    {
      id: 'm01-r3',
      titulo: '¿Qué hora es?',
      enunciado: 'Muestra la hora actual **sin** intentar cambiarla.',
      validador: { t: 'ran', patron: r`^time\s*/t$`, flags: 'i' },
      pista1: '`time` a secas quiere cambiar la hora. Hay un modificador para que solo la muestre.',
      pista2: 'Escribe `time /t`.',
      solucion: { comandos: ['time /t'] },
    },
    {
      id: 'm01-r4',
      titulo: 'Identidad',
      enunciado: 'Cambia el prompt para que sea `Neo>`.',
      validador: { t: 'prompt', igual: 'Neo>' },
      pista1: 'La orden `prompt` cambia el texto del prompt. El signo `>` se escribe con un código que empieza por `$`.',
      pista2: 'Escribe `prompt Neo$G`.',
      solucion: { comandos: ['prompt Neo$G'] },
    },
    {
      id: 'm01-r5',
      titulo: 'Jefe: vuelta a la normalidad',
      jefe: true,
      enunciado: 'Estás en `Neo>`. En este orden: **restaura** el prompt original (`$P$G`), **limpia** la pantalla y **muestra la fecha** sin cambiarla.',
      promptInicial: 'Neo$G',
      validador: {
        t: 'seq',
        items: [
          { t: 'prompt', igual: '$P$G' },
          { t: 'ran', patron: r`^cls$`, flags: 'i' },
          { t: 'ran', patron: r`^date\s*/t$`, flags: 'i' },
        ],
      },
      pista1: 'Son tres órdenes: `prompt` con los códigos de la carpeta y del signo `>`, la que limpia la pantalla y la que muestra la fecha.',
      pista2: 'Escribe `prompt $P$G`, después `cls` y por último `date /t`.',
      solucion: { comandos: ['prompt $P$G', 'cls', 'date /t'] },
    },
  ],
};
