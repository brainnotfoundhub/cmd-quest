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
      titulo: 'Qué es la consola',
      informativo: true,
      texto:
        'Esto es una **consola** de Windows (CMD): escribes una orden, pulsas Enter y Windows responde. En un PC de verdad se abre con `Win+R`, escribiendo `cmd` y pulsando Enter, o buscando "cmd" en el menú Inicio. Ojo: en Windows 11 el Terminal puede abrir PowerShell; si es así, escribe `cmd` para pasar a CMD.',
    },
    {
      id: 'm01-t0p',
      titulo: 'El prompt',
      informativo: true,
      texto:
        'Fíjate en la línea `C:\\Users\\Alumno>` de la consola. Se llama **prompt** y te da dos informaciones.\n\n**Dónde estás.** Se lee de izquierda a derecha:\n`C:` es la **unidad** (el disco) en la que trabajas.\n`\\Users` es una carpeta de esa unidad, y `\\Alumno` otra carpeta que está dentro de `Users`: tu carpeta personal.\nA esa carpeta, `C:\\Users\\Alumno`, se le llama **carpeta actual**. Las órdenes que escribas trabajarán ahí, salvo que les indiques otra ruta. Cuando cambies de carpeta (en la misión 2), el prompt cambiará con ella.\n\n**Cuándo escribir.** El signo `>` marca el final del prompt: lo que escribas aparece justo detrás. Mientras una orden trabaja, el prompt no sale; cuando vuelve a aparecer, Windows ha terminado y **espera tu siguiente orden**.',
    },
    {
      id: 'm01-t0a',
      titulo: 'Cómo es una orden',
      informativo: true,
      texto:
        'Antes de escribir nada: casi todas las órdenes de CMD siguen el mismo esquema, con las partes separadas por **espacios**:\n\n```\ncomando [opciones] [rutas]\n```\n**Comando**: qué quieres hacer. Por ejemplo, `copy` copia.\n**Opciones** (o modificadores): empiezan por `/` y cambian cómo lo hace. Por ejemplo, `/y` copia sin preguntar.\n**Rutas**: sobre qué fichero o carpeta actúa. Puede no haber ninguna, haber una o varias. En `copy`, primero va el origen y después el destino.\n\nEjemplo:\n\n```\ncopy /y C:\\Datos\\notas.txt D:\\Copias\n```\n`copy` es el comando, `/y` la opción, `C:\\Datos\\notas.txt` la ruta de origen y `D:\\Copias` la de destino. A CMD le dan igual las mayúsculas: `COPY` y `copy` son lo mismo.',
    },
    {
      id: 'm01-t1',
      titulo: 'help',
      texto:
        '`help` es tu chuleta: lista las órdenes que hay y dice en una frase qué hace cada una. Úsala cuando no recuerdes cómo se llama una orden. Escribe `help` y pulsa Enter.',
      explicacion:
        'Lo que ves es una lista: a la izquierda, el **nombre** de cada orden (`CD`, `COPY`, `DIR`…) y a la derecha, en una frase, **para qué sirve**. Es tan larga que el principio se ha ido hacia arriba; puedes subir con la rueda del ratón para verlo. No hace falta aprendérsela: vuelve a ella siempre que no recuerdes cómo se llama una orden.',
      comandoSugerido: 'help',
      validador: { t: 'ran', patron: r`^help$`, flags: 'i' },
    },
    {
      id: 'm01-t1b',
      titulo: 'cls /?',
      texto:
        'Si ya sabes el nombre de una orden pero no cómo se usa, pide **su** ayuda. Hay dos formas que dan lo mismo: `help cls` o `cls /?`. El `/?` funciona con todas las órdenes: es la forma de preguntarle a cada una qué opciones tiene. Escribe `cls /?`.',
      explicacion:
        'Esta es la ayuda de una sola orden: primero dice **qué hace** (`cls` borra la pantalla) y después **cómo se escribe**. Aquí es solo `CLS`, porque no tiene opciones; en órdenes como `dir` o `copy` la ayuda es más larga y explica cada opción `/` una por una. `help cls` habría mostrado exactamente lo mismo.',
      comandoSugerido: 'cls /?',
      solucion: { comandos: ['cls /?'] },
      validador: { t: 'ran', patron: r`^(help\s+cls|cls\s*/\?)$`, flags: 'i' },
    },
    {
      id: 'm01-t2',
      titulo: 'cls',
      texto:
        'La pantalla se llena enseguida. `cls` la **borra** (solo lo que se ve, no tus ficheros): úsalo cuando haya tanto texto que no encuentres lo importante. Escribe `cls`.',
      explicacion:
        'La consola ha quedado limpia y solo queda el prompt, arriba del todo. No se ha borrado nada de tu equipo: ni ficheros ni carpetas, solo el texto que había en pantalla. Por eso `cls` no tiene ningún riesgo y puedes usarlo siempre que quieras.',
      comandoSugerido: 'cls',
      validador: { t: 'ran', patron: r`^cls$`, flags: 'i' },
    },
    {
      id: 'm01-t2b',
      titulo: 'ver',
      texto:
        'Ahora escribe `ver`, que dice qué **versión de Windows** tiene el equipo. Es lo primero que te pregunta un técnico cuando algo falla, porque algunas órdenes cambian de una versión a otra.',
      explicacion:
        '`Microsoft Windows` es el sistema y el número entre corchetes es la **versión exacta**. El número que va después de `10.0.` (la «compilación») es el que distingue un Windows 10 de un Windows 11: a partir de `22000` es Windows 11. Fíjate en que `ver` solo informa: no cambia nada.',
      comandoSugerido: 'ver',
      validador: { t: 'ran', patron: r`^ver$`, flags: 'i' },
    },
    {
      id: 'm01-t3',
      titulo: 'date /t',
      texto:
        '`date /t` muestra la **fecha** del equipo. Sirve, por ejemplo, para comprobar si el reloj del PC va bien o para apuntar cuándo hiciste algo. Escribe `date /t`. Ojo: si escribes `date` sin `/t`, Windows te pide una fecha nueva para **cambiarla**, y eso solo lo puede hacer un administrador. Si te pasa, pulsa Enter sin escribir nada para salir.',
      explicacion:
        'Sale la fecha en formato **día/mes/año**, el de España. La opción `/t` le dice a `date` que solo la **muestre**: es justo lo que vimos en el esquema de una orden, una opción que cambia cómo trabaja el comando.',
      comandoSugerido: 'date /t',
      validador: { t: 'ran', patron: r`^date\s*/t$`, flags: 'i' },
    },
    {
      id: 'm01-t3b',
      titulo: 'time /t',
      texto:
        '`time` funciona igual que `date`, pero con la **hora**. Escribe `time /t`. Igual que antes, `time` sin `/t` intentaría cambiar la hora.',
      explicacion:
        'Sale la hora en formato **horas:minutos**, sin segundos. De nuevo, `/t` hace que solo se muestre. Ya conoces dos órdenes que cambian por completo según lleven una opción o no: recuérdalo para los retos.',
      comandoSugerido: 'time /t',
      validador: { t: 'ran', patron: r`^time\s*/t$`, flags: 'i' },
    },
    {
      id: 'm01-t4',
      titulo: 'prompt',
      texto:
        'El **prompt** es el texto que sale antes de lo que escribes, y la orden `prompt` lo cambia: por ejemplo, para que sea más corto cuando la ruta es muy larga. `$G` es el signo `>` y `$P` la carpeta actual. Escribe `prompt Neo$G` y mira cómo cambia. Después déjalo como estaba con `prompt $P$G` (o `prompt` solo).',
      explicacion:
        'Con `Neo$G` el prompt ya no decía en qué carpeta estabas, solo `Neo>`. Con `$P$G` vuelve a mostrar la carpeta (`$P`) seguida de `>` (`$G`), que es lo normal. El cambio solo dura hasta que cierras la consola: la próxima vez que abras CMD el prompt volverá a ser el de siempre.',
      comandoSugerido: 'prompt Neo$G',
      solucion: { comandos: ['prompt Neo$G', 'prompt $P$G'] },
      validador: {
        t: 'seq',
        items: [
          { nombre: 'Prompt Neo>', t: 'prompt', igual: 'Neo>' },
          { nombre: 'Prompt original', t: 'prompt', igual: '$P$G' },
        ],
      },
    },
    {
      id: 'm01-t5',
      titulo: 'exit',
      texto:
        'Por último, `exit` **cierra la consola**. En Windows se cierra la ventana de CMD; aquí, `exit` cierra la misión (o el Laboratorio) y te devuelve al mapa, con tu avance guardado. Escríbelo ahora para practicar: esta vez **no sales**, porque aún te quedan los retos. A partir de aquí, sí te sacará.',
      explicacion:
        'En un PC de verdad, la ventana de CMD se habría cerrado. Es la forma limpia de terminar: en vez de pulsar la X, se lo pides a la consola. Ya sabes pedir ayuda, limpiar la pantalla, ver la versión, la fecha y la hora, y cambiar el prompt. Ahora, los retos.',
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
      id: 'm01-r6',
      titulo: 'Parte de guardia',
      enunciado:
        'Morfeo quiere el parte de guardia con la pantalla limpia. En este orden: **limpia** la pantalla y muestra la **fecha**, la **hora** y la **versión** de Windows, sin cambiar nada.',
      validador: {
        t: 'seq',
        items: [
          { nombre: 'Pantalla limpia', t: 'ran', patron: r`^cls$`, flags: 'i' },
          { nombre: 'Fecha en pantalla', t: 'ran', patron: r`^date\s*/t$`, flags: 'i' },
          { nombre: 'Hora en pantalla', t: 'ran', patron: r`^time\s*/t$`, flags: 'i' },
          { nombre: 'Versión en pantalla', t: 'ran', patron: r`^ver$`, flags: 'i' },
        ],
      },
      pista1: 'Son cuatro órdenes, una detrás de otra. A la fecha y a la hora hay que añadirles la opción que solo las muestra.',
      pista2: 'Escribe `cls`, después `date /t`, después `time /t` y por último `ver`.',
      solucion: { comandos: ['cls', 'date /t', 'time /t', 'ver'] },
    },
    {
      id: 'm01-r7',
      titulo: 'El prompt mentiroso',
      explorar: true,
      enunciado:
        'El prompt dice `C:\\Zion>`, pero es falso: alguien lo ha escrito a mano y no estás en esa carpeta.\n1. Haz que vuelva a mostrar la carpeta en la que estás **de verdad**.\n2. Después, déjalo con la palabra `Zion` delante de la carpeta: `Zion C:\\Users\\Alumno>`. La carpeta tiene que cambiar sola si te mueves.',
      promptInicial: r`C:\Zion$G`,
      validador: {
        t: 'seq',
        items: [
          { nombre: 'Carpeta de verdad en el prompt', t: 'prompt', igual: '$P$G' },
          { nombre: 'Zion delante de la carpeta', t: 'ran', patron: r`^prompt\s+Zion(\s|\$S)\$P\$G$`, flags: 'i' },
        ],
      },
      pista1: 'La carpeta actual no se escribe a mano: hay un código que la pone por ti y otro para el signo `>`.',
      pista2: 'Escribe `prompt $P$G` y después `prompt Zion $P$G`.',
      solucion: { comandos: ['prompt', 'prompt Zion $P$G'] },
    },
    {
      id: 'm01-r8',
      titulo: 'Consulta el manual',
      explorar: true,
      enunciado:
        'Hay un código del prompt que no hemos visto: el que escribe el signo `=`. Búscalo en la **ayuda** de `prompt` y deja el prompt exactamente así:\n\n```\nNeo = C:\\Users\\Alumno>\n```\nLa carpeta tiene que cambiar sola si te mueves.',
      validador: {
        t: 'seq',
        items: [
          { nombre: 'Ayuda de prompt consultada', t: 'ran', patron: r`^(help\s+prompt|prompt\s*/\?)$`, flags: 'i' },
          { nombre: 'Prompt como se pide', t: 'ran', patron: r`^prompt\s+Neo(\s|\$S)(\$Q|=)(\s|\$S)\$P\$G$`, flags: 'i' },
        ],
      },
      pista1: 'Pide la ayuda con `prompt /?` y busca en la lista la línea del signo igual. El código es `$` y una letra.',
      pista2: 'El código es `$Q`. Escribe `prompt /?` y después `prompt Neo $Q $P$G`.',
      solucion: { comandos: ['prompt /?', 'prompt Neo $Q $P$G'] },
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
          { nombre: 'Prompt original', t: 'prompt', igual: '$P$G' },
          { nombre: 'Pantalla limpia', t: 'ran', patron: r`^cls$`, flags: 'i' },
          { nombre: 'Fecha en pantalla', t: 'ran', patron: r`^date\s*/t$`, flags: 'i' },
        ],
      },
      pista1: 'Son tres órdenes: `prompt` con los códigos de la carpeta y del signo `>`, la que limpia la pantalla y la que muestra la fecha.',
      pista2: 'Escribe `prompt $P$G`, después `cls` y por último `date /t`.',
      solucion: { comandos: ['prompt $P$G', 'cls', 'date /t'] },
    },
  ],
};
