import { type MissionDef, r } from './types';

// Misión 8 · Flujos (GDD 11.9)
const NOMBRES = ['Trinity', 'Morfeo', 'Niobe', 'Link', 'Tanque', 'Cypher', 'Seraph', 'Dozer'];
const ORDENADOS = ['Cypher', 'Dozer', 'Link', 'Morfeo', 'Niobe', 'Seraph', 'Tanque', 'Trinity'];
const LARGO = Array.from({ length: 60 }, (_, i) => `Línea ${i + 1} del registro del sistema`).join('\n');

export const m08: MissionDef = {
  id: 'm08',
  numero: 8,
  titulo: 'Flujos',
  introduccion: 'La información fluye: de un comando a un fichero, de un fichero a otro comando. Aprende a dirigirla.',
  comandosNuevos: ['>', '>>', '<', '|', 'echo', 'nul', 'more', 'sort', 'find', 'systeminfo'],
  cwdInicial: 'C:\\Datos',
  baseFs: {
    C: {
      Users: { Alumno: { Documents: {}, Pictures: {}, Desktop: {} } },
      Datos: {
        'nombres.txt': NOMBRES.join('\n'),
        'agenda.txt': [
          'Niobe - Madrid - 600111222',
          'Link - Sevilla - 600333444',
          'Seraph - madrid - 600555666',
          'Dozer - Valencia - 600777888',
          'Switch - Madrid - 600999000',
        ].join('\n'),
        'largo.txt': LARGO,
      },
    },
  },
  tutorial: [
    {
      id: 'm08-t1',
      texto:
        'Lo que muestra un comando sale en pantalla y, al cerrar, se pierde. `>` lo **guarda en un fichero** en vez de mostrarlo: sirve para guardar un listado o un informe y mirarlo luego. `echo texto` solo escribe ese texto, así que es perfecto para probar. Escribe `echo Hola > saludo.txt` y luego `type saludo.txt`.',
      explicacion:
        'Con `echo Hola > saludo.txt` no salió nada en pantalla: el texto se fue al fichero. `type` lo demostró enseñando `Hola`. Si `saludo.txt` no existía, `>` lo creó; si existía, lo habría **vaciado** antes de escribir.',
      comandoSugerido: 'echo Hola > saludo.txt',
      solucion: { comandos: ["echo Hola > saludo.txt", "type saludo.txt"] },
      validador: {
        t: 'seq',
        items: [
          { nombre: 'Hola guardado en saludo.txt', t: 'fs', asserts: [{ contenido: 'C:\\Datos\\saludo.txt', lineas: ['Hola'] }] },
          { nombre: 'Comprobado con type', t: 'out', contiene: 'Hola', ambito: 'ultimo' },
        ],
      },
    },
    {
      id: 'm08-t2',
      texto:
        '`>` **sobrescribe** el fichero: lo que había se pierde. `>>` **añade** al final. Escribe `echo Adiós >> saludo.txt` y mira el resultado con `type saludo.txt`.',
      explicacion:
        'Ahora `saludo.txt` tiene dos líneas: `Hola` y, debajo, la nueva. `>>` añadió sin borrar lo que había. Si hubieras usado `>`, solo quedaría la última línea.',
      comandoSugerido: 'echo Adiós >> saludo.txt',
      solucion: { comandos: ['echo Adiós >> saludo.txt', 'type saludo.txt'] },
      validador: {
        t: 'all',
        items: [
          { nombre: 'Adiós añadido al final', t: 'fs', asserts: [{ contenido: 'C:\\Datos\\saludo.txt', lineas: ['Hola', 'Adiós'] }] },
          { nombre: 'Comprobado con type', t: 'out', regex: r`^Hola\s*\nAdiós\s*$`, ambito: 'cualquiera' },
        ],
      },
    },
    {
      id: 'm08-t3',
      texto: 'Funciona con cualquier comando que escriba en pantalla. Guarda el listado de la carpeta: `dir > listado.txt`.',
      explicacion:
        'No ha salido ningún listado: todo lo que `dir` habría mostrado está dentro de `listado.txt`. Puedes comprobarlo con `type listado.txt`. Así se guardan informes para mirarlos más tarde o enviarlos a alguien.',
      comandoSugerido: 'dir > listado.txt',
      validador: { t: 'fs', asserts: [{ contenido: 'C:\\Datos\\listado.txt', contiene: 'Directorio de C:\\Datos' }] },
    },
    {
      id: 'm08-t4',
      texto:
        '`<` hace lo contrario: el comando **lee** de un fichero. `sort` ordena líneas alfabéticamente, por ejemplo una lista de nombres: `sort < nombres.txt` los muestra ordenados. Y para leer un fichero largo sin que se te escape nada por arriba usa `more largo.txt` (Espacio avanza una página, Enter una línea, `q` sale). Prueba los dos.',
      explicacion:
        '`sort` leyó `nombres.txt` y mostró los nombres de la A a la Z, sin cambiar el fichero. `more` mostró el registro por partes y se paró en `-- Más --` para que no se te escape nada; con Espacio pasas página y con `q` sales.',
      comandoSugerido: 'sort < nombres.txt',
      solucion: { comandos: ["sort < nombres.txt", "more largo.txt"], respuestas: ["q"] },
      validador: {
        t: 'all',
        items: [
          { nombre: 'Nombres ordenados con sort', t: 'ran', patron: r`^sort\s*(<\s*)?nombres\.txt$`, flags: 'i' },
          { nombre: 'largo.txt leído con more', t: 'ran', patron: r`^(more\s*<?\s*largo\.txt|type\s+largo\.txt\s*\|\s*more)$`, flags: 'i' },
        ],
      },
    },
    {
      id: 'm08-t5',
      texto:
        '`find` es como Ctrl+F: `find "texto" fichero` muestra solo las líneas que contienen ese texto (distingue mayúsculas; con `/i` no). La tubería `|` pasa la salida de un comando a otro: `systeminfo` (un informe del equipo: Windows, memoria, procesador…) es muy largo, y con `systeminfo | find "Windows"` ves solo lo que te interesa. Y `> nul` tira la salida a la basura. Prueba `find /i "madrid" agenda.txt` y `systeminfo | find "Windows"`.',
      explicacion:
        '`find` mostró primero el nombre del fichero (`---------- AGENDA.TXT`) y luego solo las líneas con «madrid», escrito de cualquier forma gracias a `/i`. Con la tubería, de todo el informe de `systeminfo` solo quedaron las líneas con «Windows»: una orden genera la información y la otra la filtra.',
      comandoSugerido: 'systeminfo | find "Windows"',
      solucion: { comandos: ["find /i \"madrid\" agenda.txt", "systeminfo | find \"Windows\""] },
      validador: {
        t: 'all',
        items: [
          { nombre: 'Buscar madrid en la agenda', t: 'ran', patron: r`^find\s+(/i\s+)?"madrid"\s+agenda\.txt$`, flags: 'i' },
          { nombre: 'Filtrar systeminfo con find', t: 'ran', patron: r`^systeminfo\s*\|\s*find\s`, flags: 'i' },
        ],
      },
    },
  ],
  retos: [
    {
      id: 'm08-r1',
      titulo: 'Mensaje guardado',
      enunciado: 'Crea `saludo.txt` con el texto `Hola Matrix` usando `echo`.',
      validador: { t: 'fs', asserts: [{ contenido: 'C:\\Datos\\saludo.txt', lineas: ['Hola Matrix'] }] },
      pista1: '`echo` escribe un texto; con `>` ese texto va a un fichero en vez de a la pantalla.',
      pista2: 'Escribe `echo Hola Matrix > saludo.txt`.',
      solucion: { comandos: ['echo Hola Matrix > saludo.txt'] },
    },
    {
      id: 'm08-r2',
      titulo: 'Sin perder nada',
      enunciado: '`saludo.txt` ya tiene la línea `Hola Matrix`. Añade una segunda línea, `Bienvenido a Zion`, **sin borrar la primera**.',
      setup: { C: { Datos: { 'saludo.txt': 'Hola Matrix\n' } } },
      validador: { t: 'fs', asserts: [{ contenido: 'C:\\Datos\\saludo.txt', lineas: ['Hola Matrix', 'Bienvenido a Zion'] }] },
      pista1: 'Un `>` sobrescribe. Necesitas el que añade al final.',
      pista2: 'Escribe `echo Bienvenido a Zion >> saludo.txt`.',
      solucion: { comandos: ['echo Bienvenido a Zion >> saludo.txt'] },
    },
    {
      id: 'm08-r3',
      titulo: 'Inventario',
      enunciado: 'Guarda el listado de la carpeta `C:\\Datos` en el fichero `listado.txt`.',
      validador: { t: 'fs', asserts: [{ contenido: 'C:\\Datos\\listado.txt', contiene: 'nombres.txt' }] },
      pista1: 'El comando que lista la carpeta escribe en pantalla. Redirige esa salida.',
      pista2: 'Escribe `dir > listado.txt`.',
      solucion: { comandos: ['dir > listado.txt'] },
    },
    {
      id: 'm08-r4',
      titulo: 'En orden',
      enunciado: 'Guarda en `ordenados.txt` los nombres de `nombres.txt` ordenados alfabéticamente.',
      validador: { t: 'fs', asserts: [{ contenido: 'C:\\Datos\\ordenados.txt', lineas: ORDENADOS }] },
      pista1: '`sort` puede leer de un fichero con `<` y a la vez escribir en otro con `>`.',
      pista2: 'Escribe `sort < nombres.txt > ordenados.txt`.',
      solucion: { comandos: ['sort < nombres.txt > ordenados.txt'] },
    },
    {
      id: 'm08-r5',
      titulo: 'Modo silencioso',
      enunciado: 'Copia `agenda.txt` a `agenda_copia.txt` **sin que aparezca** el mensaje `1 archivo(s) copiado(s).`',
      validador: {
        t: 'all',
        items: [
          { nombre: 'agenda_copia.txt creado', t: 'fs', asserts: [{ contenido: 'C:\\Datos\\agenda_copia.txt', contiene: 'Niobe - Madrid' }] },
          { nombre: 'Mensaje de copy silenciado', t: 'ran', patron: r`^copy\s.*>\s*nul$`, flags: 'i' },
          { nombre: 'Pantalla sin el mensaje', t: 'out', noContiene: 'copiado', ambito: 'ultimo' },
        ],
      },
      pista1: 'Hay un "dispositivo" especial que se traga todo lo que le mandas.',
      pista2: 'Escribe `copy agenda.txt agenda_copia.txt > nul`.',
      solucion: { comandos: ['copy agenda.txt agenda_copia.txt > nul'] },
    },
    {
      id: 'm08-r7',
      titulo: 'Lista de tripulación',
      enunciado:
        'Morfeo quiere un fichero `tripulacion.txt` con esto, en este orden:\n1. En la primera línea, `TRIPULACION`.\n2. Debajo, los nombres de `nombres.txt` en **orden alfabético**, sin escribirlos a mano.\n3. En la última línea, la **fecha** de hoy, sacada con una orden.',
      validador: {
        t: 'all',
        items: [
          { nombre: 'TRIPULACION en la primera línea', t: 'fs', asserts: [{ contenido: 'C:\\Datos\\tripulacion.txt', regex: r`^TRIPULACION[ \t]*\r?\n` }] },
          {
            nombre: 'Nombres ordenados debajo',
            t: 'fs',
            asserts: [{ contenido: 'C:\\Datos\\tripulacion.txt', regex: `^TRIPULACION[ \\t]*\\r?\\n${ORDENADOS.join('\\r?\\n')}\\r?\\n` }],
          },
          {
            nombre: 'Fecha en la última línea',
            t: 'fs',
            asserts: [
              { contenido: 'C:\\Datos\\tripulacion.txt', regex: `^TRIPULACION[ \\t]*\\r?\\n${ORDENADOS.join('\\r?\\n')}\\r?\\n\\d\\d/\\d\\d/\\d{4}\\s*$` },
            ],
          },
        ],
      },
      pista1: 'Son tres órdenes que escriben en el mismo fichero. La primera lo crea con `>`; las otras dos añaden con `>>`.',
      pista2: '`echo TRIPULACION > tripulacion.txt`, `sort < nombres.txt >> tripulacion.txt` y `date /t >> tripulacion.txt`.',
      solucion: { comandos: ['echo TRIPULACION > tripulacion.txt', 'sort < nombres.txt >> tripulacion.txt', 'date /t >> tripulacion.txt'] },
    },
    {
      id: 'm08-r6',
      titulo: 'Jefe: ficha del sistema',
      jefe: true,
      enunciado: 'Guarda en `so.txt` **solo** las líneas de `systeminfo` que contengan la palabra `Windows`.',
      validador: {
        t: 'fs',
        asserts: [
          { contenido: 'C:\\Datos\\so.txt', contiene: 'Microsoft Windows 11 Pro' },
          { contenido: 'C:\\Datos\\so.txt', todasContienen: 'Windows' },
        ],
      },
      pista1: 'Tienes que encadenar tres cosas: el comando que da la información, un filtro con `|` y una redirección a fichero. Recuerda que `find` distingue mayúsculas.',
      pista2: 'Escribe `systeminfo | find "Windows" > so.txt`.',
      solucion: { comandos: ['systeminfo | find "Windows" > so.txt'] },
    },
  ],
};
