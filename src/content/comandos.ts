// Chuleta de comandos: lo que se aprende en cada misión, explicado en corto.
// `cubre` enlaza cada ficha con las entradas de `comandosNuevos` de las misiones (lo comprueba un test).

export interface OpcionComando {
  /** Cómo se escribe: `/s`, `+h`, `%1`… */
  o: string;
  d: string;
  /** Solo si se aprende en una misión posterior a la del comando. */
  mision?: number;
}

export interface FichaComando {
  id: string;
  /** Lo que se ve como título: `copy`, `> y >>`, `Comodines * y ?`… */
  nombre: string;
  /** Otros nombres que hacen lo mismo (`mkdir` para `md`). */
  alias?: string[];
  mision: number;
  resumen: string;
  sintaxis: string[];
  opciones?: OpcionComando[];
  ejemplos?: [orden: string, explicacion: string][];
  /** Entradas de `comandosNuevos` que explica esta ficha. */
  cubre: string[];
}

export const COMANDOS: readonly FichaComando[] = [
  // ── Misión 1 ─────────────────────────────────────────────
  {
    id: 'help',
    nombre: 'help',
    mision: 1,
    resumen: 'Lista los comandos que conoce CMD. Con un nombre detrás, explica ese comando.',
    sintaxis: ['help', 'help comando'],
    ejemplos: [['help dir', 'Ayuda del comando dir.']],
    cubre: ['help'],
  },
  {
    id: 'ayuda',
    nombre: '/?',
    mision: 1,
    resumen: 'Detrás de cualquier comando, muestra su ayuda: para qué sirve y qué opciones tiene.',
    sintaxis: ['comando /?'],
    ejemplos: [['copy /?', 'Todas las opciones de copy.']],
    cubre: ['/?'],
  },
  {
    id: 'cls',
    nombre: 'cls',
    mision: 1,
    resumen: 'Borra la pantalla. No borra ningún fichero, solo lo que se ve.',
    sintaxis: ['cls'],
    cubre: ['cls'],
  },
  {
    id: 'ver',
    nombre: 'ver',
    mision: 1,
    resumen: 'Muestra la versión de Windows.',
    sintaxis: ['ver'],
    cubre: ['ver'],
  },
  {
    id: 'prompt',
    nombre: 'prompt',
    mision: 1,
    resumen: 'Cambia el texto que aparece antes de cada orden (el «símbolo del sistema»). Sin nada detrás, vuelve al normal.',
    sintaxis: ['prompt texto', 'prompt'],
    opciones: [
      { o: '$P', d: 'Unidad y carpeta actual.' },
      { o: '$G', d: 'El signo >.' },
      { o: '$D', d: 'La fecha de hoy.' },
      { o: '$T', d: 'La hora.' },
      { o: '$N', d: 'Solo la unidad (C).' },
      { o: '$_', d: 'Salto de línea.' },
    ],
    ejemplos: [
      ['prompt Neo$G', 'El símbolo pasa a ser Neo>.'],
      ['prompt $P$G', 'El símbolo de siempre: C:\\Users\\alumno>.'],
    ],
    cubre: ['prompt'],
  },
  {
    id: 'date',
    nombre: 'date /t',
    mision: 1,
    resumen: 'Muestra la fecha de hoy. Con /t solo la enseña; sin /t pediría una fecha nueva.',
    sintaxis: ['date /t'],
    opciones: [{ o: '/t', d: 'Solo mostrar la fecha, sin cambiarla.' }],
    cubre: ['date /t'],
  },
  {
    id: 'time',
    nombre: 'time /t',
    mision: 1,
    resumen: 'Muestra la hora actual (horas y minutos).',
    sintaxis: ['time /t'],
    opciones: [{ o: '/t', d: 'Solo mostrar la hora, sin cambiarla.' }],
    cubre: ['time /t'],
  },
  {
    id: 'exit',
    nombre: 'exit',
    mision: 1,
    resumen: 'Cierra el símbolo del sistema. Aquí te devuelve al mapa.',
    sintaxis: ['exit', 'exit /b'],
    opciones: [{ o: '/b', d: 'Dentro de un .bat: termina solo el script, sin cerrar la ventana.', mision: 9 }],
    cubre: ['exit'],
  },

  // ── Misión 2 ─────────────────────────────────────────────
  {
    id: 'dir',
    nombre: 'dir',
    mision: 2,
    resumen: 'Lista los ficheros y carpetas de una carpeta. Sin ruta, la carpeta actual.',
    sintaxis: ['dir', 'dir [ruta] [opciones]'],
    opciones: [
      { o: '/b', d: 'Solo los nombres, sin fechas ni tamaños.' },
      { o: '/s', d: 'También lo que hay dentro de las subcarpetas.' },
      { o: '/a', d: 'Todos, incluidos los ocultos y de sistema.', mision: 6 },
      { o: '/a:h', d: 'Solo los ocultos.', mision: 6 },
      { o: '/a:d', d: 'Solo las carpetas.', mision: 6 },
    ],
    ejemplos: [
      ['dir C:\\Matrix', 'Qué hay en C:\\Matrix.'],
      ['dir /b', 'Nombres de la carpeta actual, uno por línea.'],
    ],
    cubre: ['dir', 'dir /a', 'dir /a:h'],
  },
  {
    id: 'cd',
    nombre: 'cd',
    alias: ['chdir'],
    mision: 2,
    resumen: 'Cambia de carpeta. Sin nada detrás, dice en qué carpeta estás.',
    sintaxis: ['cd ruta', 'cd ..', 'cd \\', 'cd'],
    opciones: [
      { o: '..', d: 'Sube a la carpeta de arriba.' },
      { o: '\\', d: 'Va a la raíz de la unidad (C:\\).' },
      { o: '/d', d: 'Cambia también de unidad: cd /d D:\\Datos.' },
    ],
    ejemplos: [
      ['cd Documentos', 'Entra en la subcarpeta Documentos.'],
      ['cd C:\\Matrix\\Zion', 'Va directamente a esa ruta.'],
    ],
    cubre: ['cd', 'chdir', 'cd /d'],
  },
  {
    id: 'unidad',
    nombre: 'D:',
    alias: ['E:'],
    mision: 2,
    resumen: 'Escribir la letra de una unidad y dos puntos cambia a esa unidad (disco, USB…).',
    sintaxis: ['letra:'],
    ejemplos: [['D:', 'Pasa a la unidad D. Para volver: C:']],
    cubre: ['D:', 'E:'],
  },

  // ── Misión 3 ─────────────────────────────────────────────
  {
    id: 'md',
    nombre: 'md',
    alias: ['mkdir'],
    mision: 3,
    resumen: 'Crea una carpeta. Si la ruta tiene carpetas que no existen, las crea también.',
    sintaxis: ['md nombre', 'md ruta\\nombre'],
    ejemplos: [['md Nave\\Motores', 'Crea Nave (si no existe) y dentro Motores.']],
    cubre: ['md', 'mkdir'],
  },
  {
    id: 'rd',
    nombre: 'rd',
    alias: ['rmdir'],
    mision: 3,
    resumen: 'Borra una carpeta. Sin opciones, solo si está vacía.',
    sintaxis: ['rd carpeta', 'rd /s /q carpeta'],
    opciones: [
      { o: '/s', d: 'Borra también todo lo que tiene dentro (pide confirmación).' },
      { o: '/q', d: 'Con /s, no pregunta. ¡Cuidado!' },
    ],
    ejemplos: [['rd /s Viejo', 'Borra Viejo y su contenido; responde S o N.']],
    cubre: ['rd', 'rmdir', 'rd /s', 'rd /s /q'],
  },
  {
    id: 'tree',
    nombre: 'tree',
    mision: 3,
    resumen: 'Dibuja el árbol de carpetas a partir de una carpeta.',
    sintaxis: ['tree [ruta] [opciones]'],
    opciones: [
      { o: '/f', d: 'Muestra también los ficheros de cada carpeta.' },
      { o: '/a', d: 'Dibuja las ramas con caracteres simples (+, \\, |).' },
    ],
    ejemplos: [['tree /f C:\\Matrix', 'Carpetas y ficheros de C:\\Matrix.']],
    cubre: ['tree', 'tree /f'],
  },

  // ── Misión 4 ─────────────────────────────────────────────
  {
    id: 'type',
    nombre: 'type',
    mision: 4,
    resumen: 'Muestra en pantalla el contenido de un fichero de texto.',
    sintaxis: ['type fichero'],
    ejemplos: [['type notas.txt', 'Lee notas.txt.']],
    cubre: ['type'],
  },
  {
    id: 'copy',
    nombre: 'copy',
    mision: 4,
    resumen: 'Copia uno o varios ficheros. Si el destino es una carpeta, conserva el nombre.',
    sintaxis: ['copy origen destino'],
    opciones: [
      { o: '/y', d: 'Sobrescribe sin preguntar si el destino ya existe.' },
      { o: '/-y', d: 'Pregunta siempre antes de sobrescribir.' },
    ],
    ejemplos: [
      ['copy a.txt b.txt', 'Hace una copia llamada b.txt.'],
      ['copy *.txt Copias', 'Copia todos los .txt a la carpeta Copias.'],
    ],
    cubre: ['copy'],
  },
  {
    id: 'ren',
    nombre: 'ren',
    alias: ['rename'],
    mision: 4,
    resumen: 'Cambia el nombre de un fichero o carpeta. El nombre nuevo va sin ruta.',
    sintaxis: ['ren nombre_actual nombre_nuevo'],
    ejemplos: [['ren informe.txt final.txt', 'informe.txt pasa a llamarse final.txt.']],
    cubre: ['ren', 'rename'],
  },
  {
    id: 'move',
    nombre: 'move',
    mision: 4,
    resumen: 'Mueve ficheros a otra carpeta (el original desaparece). También renombra carpetas.',
    sintaxis: ['move origen destino'],
    opciones: [{ o: '/y', d: 'Sobrescribe sin preguntar si el destino ya existe.' }],
    ejemplos: [['move foto.jpg Fotos', 'Lleva foto.jpg a la carpeta Fotos.']],
    cubre: ['move'],
  },
  {
    id: 'del',
    nombre: 'del',
    alias: ['erase'],
    mision: 4,
    resumen: 'Borra ficheros (no carpetas). No van a la papelera.',
    sintaxis: ['del fichero'],
    opciones: [{ o: '/q', d: 'No pide confirmación al borrar con comodines.' }],
    ejemplos: [['del *.tmp', 'Borra todos los .tmp de la carpeta actual.']],
    cubre: ['del', 'erase'],
  },

  // ── Misión 5 ─────────────────────────────────────────────
  {
    id: 'comodines',
    nombre: 'Comodines * y ?',
    mision: 5,
    resumen: 'Sirven para nombrar varios ficheros a la vez en dir, copy, del, move…',
    sintaxis: ['*', '?'],
    opciones: [
      { o: '*', d: 'Cualquier grupo de caracteres (o ninguno).' },
      { o: '?', d: 'Exactamente un carácter cualquiera.' },
    ],
    ejemplos: [
      ['dir *.txt', 'Todos los ficheros que acaban en .txt.'],
      ['del informe?.doc', 'informe1.doc, informeA.doc… pero no informe10.doc.'],
    ],
    cubre: ['*', '?'],
  },

  // ── Misión 6 ─────────────────────────────────────────────
  {
    id: 'attrib',
    nombre: 'attrib',
    mision: 6,
    resumen: 'Muestra o cambia los atributos de un fichero: + pone el atributo y - lo quita.',
    sintaxis: ['attrib [fichero]', 'attrib +h -r fichero'],
    opciones: [
      { o: 'r', d: 'Solo lectura: no se puede modificar ni borrar.' },
      { o: 'h', d: 'Oculto: dir no lo muestra (dir /a sí).' },
      { o: 'a', d: 'Archivo: marcado para copia de seguridad.' },
      { o: 's', d: 'Sistema: fichero del sistema.' },
      { o: '/s', d: 'Aplica el cambio también en las subcarpetas.' },
    ],
    ejemplos: [
      ['attrib +h secreto.txt', 'Oculta secreto.txt.'],
      ['attrib -r -h clave.txt', 'Le quita solo lectura y oculto.'],
    ],
    cubre: ['attrib', '+r', '-r', '+h', '-h', '+a', '-a', '+s', '-s'],
  },

  // ── Misión 7 ─────────────────────────────────────────────
  {
    id: 'xcopy',
    nombre: 'xcopy',
    mision: 7,
    resumen: 'Copia ficheros y carpetas enteras, con sus subcarpetas.',
    sintaxis: ['xcopy origen destino [opciones]'],
    opciones: [
      { o: '/s', d: 'Copia las subcarpetas que no están vacías.' },
      { o: '/e', d: 'Copia todas las subcarpetas, también las vacías.' },
      { o: '/i', d: 'Si el destino no existe, entiende que es una carpeta (no pregunta).' },
      { o: '/y', d: 'Sobrescribe sin preguntar.' },
    ],
    ejemplos: [['xcopy Proyecto Copia /e /i', 'Copia Proyecto entera en una carpeta nueva llamada Copia.']],
    cubre: ['xcopy', 'xcopy /s', 'xcopy /e', 'xcopy /i', 'xcopy /y'],
  },

  // ── Misión 8 ─────────────────────────────────────────────
  {
    id: 'echo',
    nombre: 'echo',
    mision: 8,
    resumen: 'Escribe un texto en pantalla (o en un fichero, si lo rediriges).',
    sintaxis: ['echo texto'],
    opciones: [
      { o: 'echo.', d: 'Escribe una línea en blanco.', mision: 9 },
      { o: 'echo off', d: 'En un .bat: no mostrar cada orden antes de ejecutarla.', mision: 9 },
    ],
    ejemplos: [['echo Hola, Zion', 'Escribe Hola, Zion.']],
    cubre: ['echo', 'echo.'],
  },
  {
    id: 'redireccion',
    nombre: '> y >>',
    mision: 8,
    resumen: 'Mandan lo que escribe un comando a un fichero en vez de a la pantalla.',
    sintaxis: ['comando > fichero', 'comando >> fichero'],
    opciones: [
      { o: '>', d: 'Crea el fichero (si existía, lo machaca).' },
      { o: '>>', d: 'Añade al final del fichero sin borrar lo que había.' },
    ],
    ejemplos: [
      ['dir > lista.txt', 'Guarda el listado en lista.txt.'],
      ['echo Otra línea >> notas.txt', 'Añade una línea a notas.txt.'],
    ],
    cubre: ['>', '>>'],
  },
  {
    id: 'entrada',
    nombre: '<',
    mision: 8,
    resumen: 'Hace que un comando lea de un fichero en vez del teclado.',
    sintaxis: ['comando < fichero'],
    ejemplos: [['sort < nombres.txt', 'Ordena las líneas de nombres.txt.']],
    cubre: ['<'],
  },
  {
    id: 'tuberia',
    nombre: '| (tubería)',
    mision: 8,
    resumen: 'Pasa lo que escribe un comando como entrada del siguiente.',
    sintaxis: ['comando1 | comando2'],
    ejemplos: [
      ['dir /b | sort', 'Lista los nombres ordenados.'],
      ['type log.txt | find "ERROR"', 'Solo las líneas de log.txt con ERROR.'],
    ],
    cubre: ['|'],
  },
  {
    id: 'nul',
    nombre: 'nul',
    mision: 8,
    resumen: 'Un «fichero» especial que lo tira todo. Sirve para que un comando no escriba nada.',
    sintaxis: ['comando > nul'],
    ejemplos: [['copy a.txt b.txt > nul', 'Copia sin mostrar «1 archivo(s) copiado(s)».']],
    cubre: ['nul'],
  },
  {
    id: 'more',
    nombre: 'more',
    mision: 8,
    resumen: 'Muestra un texto largo pantalla a pantalla. Espacio para seguir.',
    sintaxis: ['more fichero', 'comando | more'],
    ejemplos: [['type largo.txt | more', 'Lee largo.txt poco a poco.']],
    cubre: ['more'],
  },
  {
    id: 'sort',
    nombre: 'sort',
    mision: 8,
    resumen: 'Ordena líneas alfabéticamente.',
    sintaxis: ['sort fichero', 'comando | sort'],
    opciones: [{ o: '/r', d: 'Orden inverso (de la Z a la A).' }],
    ejemplos: [['sort /r nombres.txt', 'Nombres de la Z a la A.']],
    cubre: ['sort'],
  },
  {
    id: 'find',
    nombre: 'find',
    mision: 8,
    resumen: 'Busca un texto en ficheros y muestra las líneas que lo contienen. El texto va entre comillas.',
    sintaxis: ['find "texto" fichero', 'comando | find "texto"'],
    opciones: [
      { o: '/i', d: 'No distingue mayúsculas de minúsculas.' },
      { o: '/c', d: 'Solo dice cuántas líneas lo contienen.' },
      { o: '/n', d: 'Muestra el número de cada línea.' },
      { o: '/v', d: 'Al revés: las líneas que NO lo contienen.' },
    ],
    ejemplos: [['find /i "trinity" agentes.txt', 'Líneas con trinity, Trinity, TRINITY…']],
    cubre: ['find'],
  },
  {
    id: 'systeminfo',
    nombre: 'systeminfo',
    mision: 8,
    resumen: 'Muestra información del equipo: sistema, memoria, procesador…',
    sintaxis: ['systeminfo'],
    ejemplos: [['systeminfo | find "Memoria"', 'Solo las líneas de memoria.']],
    cubre: ['systeminfo'],
  },

  // ── Misión 9 ─────────────────────────────────────────────
  {
    id: 'bat',
    nombre: 'Scripts .bat',
    mision: 9,
    resumen: 'Un fichero .bat es una lista de órdenes que se ejecutan una tras otra. Se lanza escribiendo su nombre.',
    sintaxis: ['nombre.bat', 'nombre'],
    ejemplos: [['saludo', 'Ejecuta saludo.bat de la carpeta actual.']],
    cubre: ['.bat'],
  },
  {
    id: 'copy-con',
    nombre: 'copy con',
    mision: 9,
    resumen: 'Crea un fichero escribiéndolo en el terminal. Para terminar: Ctrl+Z (o F6) y Enter.',
    sintaxis: ['copy con fichero'],
    ejemplos: [['copy con hola.bat', 'Escribe las líneas, luego Ctrl+Z y Enter.']],
    cubre: ['copy con'],
  },
  {
    id: 'notepad',
    nombre: 'notepad',
    mision: 9,
    resumen: 'Abre el editor para escribir o cambiar un fichero. Ctrl+S guarda y Esc cierra.',
    sintaxis: ['notepad fichero'],
    ejemplos: [['notepad copia.bat', 'Edita copia.bat (lo crea si no existe).']],
    cubre: ['notepad'],
  },
  {
    id: 'echo-off',
    nombre: '@echo off',
    mision: 9,
    resumen: 'Primera línea de casi todos los .bat: oculta las órdenes y solo se ve lo que escriben. La @ oculta esa misma línea.',
    sintaxis: ['@echo off'],
    cubre: ['@echo off'],
  },
  {
    id: 'rem',
    nombre: 'rem',
    alias: ['::'],
    mision: 9,
    resumen: 'Comentario: una línea que el script no ejecuta. Sirve para explicar el código.',
    sintaxis: ['rem texto', ':: texto'],
    ejemplos: [['rem Copia de seguridad diaria', 'Nota para quien lea el script.']],
    cubre: ['rem', '::'],
  },
  {
    id: 'pause',
    nombre: 'pause',
    mision: 9,
    resumen: 'Para el script hasta que pulses una tecla («Presione una tecla para continuar…»).',
    sintaxis: ['pause'],
    opciones: [{ o: 'pause > nul', d: 'Espera sin mostrar el mensaje.' }],
    cubre: ['pause'],
  },
  {
    id: 'ctrl-c',
    nombre: 'Ctrl+C',
    mision: 9,
    resumen: 'Interrumpe el comando o script que está en marcha. En un script pregunta si quieres terminarlo (S/N).',
    sintaxis: ['Ctrl + C'],
    cubre: ['Ctrl+C'],
  },

  // ── Misión 10 ────────────────────────────────────────────
  {
    id: 'parametros',
    nombre: '%0, %1 … %9',
    mision: 10,
    resumen: 'Dentro de un .bat, los datos que escribes detrás de su nombre al lanzarlo.',
    sintaxis: ['script.bat dato1 dato2'],
    opciones: [
      { o: '%0', d: 'El nombre del propio script.' },
      { o: '%1', d: 'El primer dato; %2 el segundo… hasta %9.' },
    ],
    ejemplos: [['copiar.bat a.txt Copias', 'Dentro: %1 vale a.txt y %2 vale Copias.']],
    cubre: ['%0', '%1 … %9'],
  },
  {
    id: 'set',
    nombre: 'set',
    mision: 10,
    resumen: 'Crea o cambia una variable. Sin nada detrás, lista todas.',
    sintaxis: ['set nombre=valor', 'set /p nombre=Pregunta: '],
    opciones: [
      { o: '/p', d: 'Pregunta al usuario y guarda lo que escriba.' },
    ],
    ejemplos: [
      ['set nave=Nabucodonosor', 'Guarda el texto en la variable nave (sin espacios alrededor del =).'],
      ['set /p nombre=Tu nombre: ', 'Pregunta y guarda la respuesta en nombre.'],
    ],
    cubre: ['set', 'set /p'],
  },
  {
    id: 'variable',
    nombre: '%variable%',
    mision: 10,
    resumen: 'Entre % se usa el valor de una variable.',
    sintaxis: ['%nombre%'],
    opciones: [
      { o: '%cd%', d: 'La carpeta actual.' },
      { o: '%date%', d: 'La fecha de hoy.' },
      { o: '%time%', d: 'La hora.' },
      { o: '%username%', d: 'El usuario de Windows.' },
    ],
    ejemplos: [['echo Hola, %nombre%', 'Escribe Hola, y el valor de nombre.']],
    cubre: ['%variable%'],
  },

  // ── Misión 11 ────────────────────────────────────────────
  {
    id: 'if',
    nombre: 'if',
    mision: 11,
    resumen: 'Ejecuta una orden solo si se cumple una condición.',
    sintaxis: ['if exist fichero orden', 'if "%1"=="texto" orden', 'if not condición orden'],
    opciones: [
      { o: 'exist', d: 'Si el fichero o carpeta existe.' },
      { o: 'not', d: 'Si NO se cumple la condición.' },
      { o: '==', d: 'Si dos textos son iguales. Mejor entre comillas: "%1"=="".' },
      { o: '/i', d: 'Al comparar, no distingue mayúsculas de minúsculas.' },
    ],
    ejemplos: [
      ['if not exist Copias md Copias', 'Crea Copias solo si no existe.'],
      ['if /i "%1"=="si" goto seguir', 'Salta si el primer dato es si, SI o Si.'],
    ],
    cubre: ['if exist', 'if not', 'if ==', 'if /i'],
  },
  {
    id: 'goto',
    nombre: 'goto',
    alias: [':etiqueta'],
    mision: 11,
    resumen: 'Salta a una etiqueta del script. Una etiqueta es una línea que empieza por dos puntos.',
    sintaxis: ['goto etiqueta', ':etiqueta'],
    ejemplos: [['goto fin  …  :fin', 'Se salta todo lo que hay hasta :fin.']],
    cubre: ['goto', ':etiqueta'],
  },

  // ── Misión 12 ────────────────────────────────────────────
  {
    id: 'for',
    nombre: 'for',
    mision: 12,
    resumen: 'Repite una orden para cada elemento de una lista o cada fichero que encaje con un patrón.',
    sintaxis: ['for %%i in (lista) do orden', 'for %i in (lista) do orden'],
    opciones: [
      { o: '%%i', d: 'La variable del bucle dentro de un .bat (dos %).' },
      { o: '%i', d: 'La misma variable escrita directamente en el terminal (un %).' },
    ],
    ejemplos: [
      ['for %%i in (*.txt) do type %%i', 'Muestra todos los .txt, uno tras otro.'],
      ['for %%i in (Neo Trinity) do echo %%i', 'Escribe Neo y luego Trinity.'],
    ],
    cubre: ['for', '%%i'],
  },
  {
    id: 'call',
    nombre: 'call',
    mision: 12,
    resumen: 'Ejecuta otro .bat y, cuando acaba, vuelve al script que lo llamó.',
    sintaxis: ['call otro.bat [datos]'],
    ejemplos: [['call copia.bat Informes', 'Lanza copia.bat con %1 = Informes y luego sigue.']],
    cubre: ['call'],
  },
];
