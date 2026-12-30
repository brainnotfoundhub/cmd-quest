import { type MissionDef, r } from './types';

// Misión 11 · Decisiones (GDD 11.12)
// [Suposición] Reloj fijo de los validadores `script`: 04/12/2026 10:00 (ver m09).
export const m11: MissionDef = {
  id: 'm11',
  numero: 11,
  titulo: 'Decisiones',
  introduccion: 'Un script que siempre hace lo mismo es un script tonto. Es hora de que el tuyo aprenda a decidir.',
  comandosNuevos: ['if exist', 'if not', 'if ==', 'if /i', 'goto', ':etiqueta', '%errorlevel%', 'if errorlevel', '&&', '||'],
  cwdInicial: 'C:\\Scripts',
  baseFs: {
    C: {
      Users: { Alumno: { Documents: {}, Pictures: {}, Desktop: {} } },
      Scripts: { 'leeme.txt': 'Hola, operador.' },
    },
  },
  tutorial: [
    {
      id: 'm11-t1',
      texto:
        '`if` sirve para que un script **decida**: hace algo solo si se cumple una condición. `if exist fichero comando` ejecuta el comando **solo si** el fichero existe. Funciona también en la consola. Prueba `if exist leeme.txt echo Esta aqui`.',
      explicacion:
        'Salió `Esta aqui` porque `leeme.txt` existe en la carpeta. Si no existiera, no habría salido **nada**: ni el mensaje ni un error. El `if` solo decide si la orden de detrás se ejecuta o no.',
      comandoSugerido: 'if exist leeme.txt echo Esta aqui',
      validador: { t: 'ran', patron: r`^if\s+exist\s+leeme\.txt\s+echo\s`, flags: 'i' },
    },
    {
      id: 'm11-t2',
      texto: '`not` le da la vuelta a la condición. Prueba `if not exist nada.txt echo No esta`.',
      explicacion:
        'Salió `No esta` porque `nada.txt` no existe, y `not` da la vuelta a la condición. `if not exist` se usa mucho para crear una carpeta o un fichero solo si todavía no está.',
      comandoSugerido: 'if not exist nada.txt echo No esta',
      validador: { t: 'ran', patron: r`^if\s+not\s+exist\s+\S+\s+echo\s`, flags: 'i' },
    },
    {
      id: 'm11-t3',
      texto:
        'Para comparar textos se usa **doble igual** `==`. Pon siempre comillas a los dos lados: si la variable está vacía, `if %1==` da error de sintaxis, pero `if "%1"==""` funciona. Crea `vacio.bat` con:\n```\n@echo off\nif "%1"=="" echo Falta el parametro\n```\ny ejecútalo **sin** parámetros: `vacio`.',
      explicacion:
        'Como lo ejecutaste sin parámetros, `%1` quedó vacío, `""==""` fue verdadero y salió `Falta el parametro`. Con un parámetro (`vacio algo`) no saldría nada. Así comprueba un script que le has dado los datos que necesita.',
      comandoSugerido: 'notepad vacio.bat',
      solucion: { comandos: ["notepad vacio.bat", "vacio"], ficheros: { "C:\\Scripts\\vacio.bat": "@echo off\nif \"%1\"==\"\" echo Falta el parametro\n" } },
      validador: { t: 'out', contiene: 'Falta el parametro', ambito: 'ultimo' },
    },
    {
      id: 'm11-t4',
      texto:
        'Los nombres de comandos y ficheros no distinguen mayúsculas, pero `==` **sí**: `"SI"=="si"` es falso. Con `if /i` se ignoran las mayúsculas. Prueba en la consola `set r=SI` y después `if /i "%r%"=="si" echo Coincide`.',
      explicacion:
        'Salió `Coincide` aunque la variable vale `SI` y comparaste con `si`: `/i` hace que dé igual mayúsculas o minúsculas. Sin `/i` no habría salido nada. Úsalo cuando compares respuestas que escribe un usuario.',
      comandoSugerido: 'if /i "%r%"=="si" echo Coincide',
      solucion: { comandos: ["set r=SI", "if /i \"%r%\"==\"si\" echo Coincide"] },
      validador: { t: 'out', contiene: 'Coincide', ambito: 'ultimo' },
    },
    {
      id: 'm11-t5',
      texto:
        '`goto` sirve para saltarse partes de un script o volver atrás, por ejemplo en un menú. `goto etiqueta` salta a la línea `:etiqueta` (con dos puntos al definirla, **sin** ellos en el `goto`). Crea `salta.bat` con:\n```\n@echo off\necho Antes\ngoto final\necho Esto nunca se ve\n:final\necho Despues\n```\ny ejecútalo.\n\n**Bonus:** un `goto` que vuelve hacia arriba (`:inicio` … `goto inicio`) crea un bucle infinito. Si lo pruebas, páralo con Ctrl+C.',
      explicacion:
        'Salieron `Antes` y `Despues`, pero no `Esto nunca se ve`: `goto final` saltó directamente a la línea `:final` y se saltó lo de en medio. Las etiquetas no se ejecutan; solo marcan un sitio al que saltar.',
      comandoSugerido: 'notepad salta.bat',
      solucion: { comandos: ["notepad salta.bat", "salta"], ficheros: { "C:\\Scripts\\salta.bat": "@echo off\necho Antes\ngoto final\necho Esto nunca se ve\n:final\necho Despues\n" } },
      validador: {
        t: 'all',
        items: [
          { nombre: 'Llega a Despues', t: 'out', contiene: 'Despues', ambito: 'ultimo' },
          { nombre: 'Se salta la línea del medio', t: 'out', noContiene: 'Esto nunca se ve', ambito: 'ultimo' },
        ],
      },
    },
    {
      id: 'm11-t6',
      texto:
        'Cada orden, al acabar, deja un número en `%errorlevel%`: **0** si fue bien y otro número si algo falló. Sirve para saber si la orden anterior funcionó. `find` deja 1 si no encuentra nada. Prueba `find "Adios" leeme.txt` y después `echo %errorlevel%`.',
      explicacion:
        '`find` no encontró «Adios» y solo mostró la cabecera del fichero. `echo %errorlevel%` mostró `1`: el aviso de que la orden anterior **no** tuvo éxito. Si `find` lo hubiera encontrado, habría salido `0`.',
      comandoSugerido: 'echo %errorlevel%',
      solucion: { comandos: ['find "Adios" leeme.txt', 'echo %errorlevel%'] },
      validador: {
        t: 'all',
        items: [
          { nombre: 'Consultar %errorlevel%', t: 'ran', patron: r`^echo\s+%errorlevel%$`, flags: 'i' },
          { nombre: 'El valor es 1', t: 'out', regex: r`^1\s*$`, ambito: 'ultimo' },
        ],
      },
    },
    {
      id: 'm11-t7',
      texto:
        'Atajos para decidir en una sola línea: `orden1 && orden2` hace la segunda **solo si** la primera fue bien, y `orden1 || orden2` **solo si** falló. Prueba `find "Adios" leeme.txt > nul && echo Esta || echo No esta`. En un .bat también vale `if errorlevel 1 orden`: "si ERRORLEVEL es 1 **o más**".',
      explicacion:
        'Salió `No esta`: `find` falló, así que se saltó lo que va tras `&&` y se ejecutó lo que va tras `||`. El `> nul` escondió la salida de `find`, para que solo se vea el mensaje final. Es un `if` en una línea.',
      comandoSugerido: 'find "Adios" leeme.txt > nul && echo Esta || echo No esta',
      validador: {
        t: 'all',
        items: [
          { nombre: 'Usar && o ||', t: 'ran', patron: r`(&&|\|\|)`, flags: 'i' },
          { nombre: 'No esta en pantalla', t: 'out', contiene: 'No esta', ambito: 'ultimo' },
        ],
      },
    },
  ],
  retos: [
    {
      id: 'm11-r1',
      titulo: 'Borrado seguro',
      enunciado:
        'Crea `borra.bat` que reciba un nombre de fichero: si existe, lo borra (sin mostrar nada); si no existe, muestra `No existe`.',
      validador: {
        t: 'script',
        ruta: 'C:\\Scripts\\borra.bat',
        casos: [
          {
            args: ['dato.txt'],
            fsAdicional: { C: { Scripts: { 'dato.txt': 'borrame' } } },
            salidaEsperada: [],
            modo: 'igual',
            efectosFs: [{ noExiste: 'C:\\Scripts\\dato.txt' }],
          },
          { args: ['fantasma.txt'], salidaEsperada: ['No existe'], modo: 'igual' },
        ],
      },
      pista1: 'Necesitas dos `if`. ¡Cuidado con el orden! Si primero borras y luego preguntas si **no** existe, el fichero ya no existirá y saldrá `No existe` aunque sí existía.',
      pista2: '`@echo off`, `if not exist %1 echo No existe`, `if exist %1 del %1`.',
      solucion: {
        comandos: ['notepad borra.bat'],
        ficheros: { 'C:\\Scripts\\borra.bat': '@echo off\nif not exist %1 echo No existe\nif exist %1 del %1' },
      },
    },
    {
      id: 'm11-r2',
      titulo: '¿Y el parámetro?',
      enunciado:
        'Crea `comprueba.bat`: si no recibe ningún parámetro muestra `Falta el parametro`; si lo recibe, muestra `Recibido: ` y el parámetro.',
      validador: {
        t: 'script',
        ruta: 'C:\\Scripts\\comprueba.bat',
        casos: [
          { salidaEsperada: ['Falta el parametro'], modo: 'igual' },
          { args: ['Zion'], salidaEsperada: ['Recibido: Zion'], modo: 'igual' },
        ],
      },
      pista1: 'Compara `"%1"` con `""`. Para el otro caso, el mismo `if` con `not`.',
      pista2: '`@echo off`, `if "%1"=="" echo Falta el parametro`, `if not "%1"=="" echo Recibido: %1`.',
      solucion: {
        comandos: ['notepad comprueba.bat'],
        ficheros: {
          'C:\\Scripts\\comprueba.bat': '@echo off\nif "%1"=="" echo Falta el parametro\nif not "%1"=="" echo Recibido: %1',
        },
      },
    },
    {
      id: 'm11-r3',
      titulo: 'Sí es sí',
      enunciado:
        'Crea `si.bat` que pregunte `¿Continuar? ` con `set /p` y, si la respuesta es `si` escrita **como sea** (`si`, `SI`, `Si`…), muestre `Continuamos`.',
      validador: {
        t: 'script',
        ruta: 'C:\\Scripts\\si.bat',
        casos: [
          { stdin: ['si'], salidaEsperada: ['Continuamos'], modo: 'contiene' },
          { stdin: ['SI'], salidaEsperada: ['Continuamos'], modo: 'contiene' },
          { stdin: ['Si'], salidaEsperada: ['Continuamos'], modo: 'contiene' },
          { stdin: ['no'], salidaEsperada: [], modo: 'contiene', noContiene: ['Continuamos'] },
        ],
      },
      pista1: 'Sin ayuda, `==` distingue mayúsculas. Hay un modificador de `if` que lo evita.',
      pista2: '`@echo off`, `set /p r=¿Continuar? `, `if /i "%r%"=="si" echo Continuamos`.',
      solucion: {
        comandos: ['notepad si.bat'],
        ficheros: { 'C:\\Scripts\\si.bat': '@echo off\nset /p r=¿Continuar? \nif /i "%r%"=="si" echo Continuamos' },
      },
    },
    {
      id: 'm11-r4',
      titulo: 'El salto',
      enunciado:
        'Crea `salto.bat` con estas tres líneas de `echo`, en este orden: `Uno`, `Dos` y `Tres`. Usa `goto` para que, al ejecutarlo, **solo** se vean `Uno` y `Tres`. La línea `echo Dos` debe seguir en el fichero.',
      validador: {
        t: 'all',
        items: [
          {
            nombre: 'echo Dos sigue, con goto',
            t: 'fs',
            asserts: [
              { contenido: 'C:\\Scripts\\salto.bat', regex: r`echo\s+Dos` },
              { contenido: 'C:\\Scripts\\salto.bat', regex: r`(^|\n)\s*goto\s+\w+` },
              { contenido: 'C:\\Scripts\\salto.bat', regex: r`(^|\n)\s*:\w+` },
            ],
          },
          { nombre: 'Solo se ven Uno y Tres', t: 'script', ruta: 'C:\\Scripts\\salto.bat', casos: [{ salidaEsperada: ['Uno', 'Tres'], modo: 'igual' }] },
        ],
      },
      pista1: 'Pon un `goto` justo antes de `echo Dos` y una etiqueta justo después.',
      pista2: '`@echo off`, `echo Uno`, `goto tres`, `echo Dos`, `:tres`, `echo Tres`.',
      solucion: {
        comandos: ['notepad salto.bat'],
        ficheros: { 'C:\\Scripts\\salto.bat': '@echo off\necho Uno\ngoto tres\necho Dos\n:tres\necho Tres' },
      },
    },
    {
      id: 'm11-r6',
      titulo: '¿Está o no está?',
      enunciado:
        'Crea `busca.bat` que reciba una palabra y la busque en `leeme.txt` sin mostrar lo que encuentra `find`. Si aparece, muestra `Aparece`; si no, `No aparece`. Usa `&&` y `||` o `if errorlevel`.',
      validador: {
        t: 'script',
        ruta: 'C:\\Scripts\\busca.bat',
        casos: [
          { args: ['Hola'], salidaEsperada: ['Aparece'], modo: 'igual' },
          { args: ['Smith'], salidaEsperada: ['No aparece'], modo: 'igual' },
        ],
      },
      pista1: '`find` deja ERRORLEVEL a 0 si encuentra y a 1 si no. Para que no se vea lo que encuentra, manda su salida a `nul`.',
      pista2: '`@echo off` y `find "%1" leeme.txt > nul && echo Aparece || echo No aparece`.',
      solucion: {
        comandos: ['notepad busca.bat'],
        ficheros: { 'C:\\Scripts\\busca.bat': '@echo off\nfind "%1" leeme.txt > nul && echo Aparece || echo No aparece' },
      },
    },
    {
      id: 'm11-r5',
      titulo: 'Jefe: el menú',
      jefe: true,
      enunciado:
        'Crea `menu.bat` que:\n1. Muestre `1. Version` y `2. Fecha`.\n2. Pregunte `Elige una opcion: ` con `set /p` (guárdalo en `opcion`).\n3. Con `1` ejecute `ver`; con `2` ejecute `date /t`; con cualquier otra cosa muestre `Opcion no valida`.\n\nUsa `if "%opcion%"=="1"`, etiquetas y `goto fin` para que solo se haga **una** de las tres cosas.',
      validador: {
        t: 'script',
        ruta: 'C:\\Scripts\\menu.bat',
        casos: [
          {
            stdin: ['1'],
            salidaEsperada: ['1. Version', '2. Fecha', 'Microsoft Windows [Versión'],
            modo: 'contiene',
            noContiene: ['Opcion no valida', '04/12/2026'],
          },
          {
            stdin: ['2'],
            salidaEsperada: ['04/12/2026'],
            modo: 'contiene',
            noContiene: ['Opcion no valida', 'Microsoft Windows ['],
          },
          {
            stdin: ['7'],
            salidaEsperada: ['Opcion no valida'],
            modo: 'contiene',
            noContiene: ['Microsoft Windows [', '04/12/2026'],
          },
          {
            stdin: [''],
            salidaEsperada: ['Opcion no valida'],
            modo: 'contiene',
            noContiene: ['Microsoft Windows [', '04/12/2026'],
          },
        ],
      },
      pista1: 'Tras cada opción hay que saltar al final; si no, el script sigue y ejecuta lo de las demás. Y pon comillas en el `if` por si el usuario no escribe nada.',
      pista2:
        'Esquema: `if "%opcion%"=="1" goto version`, `if "%opcion%"=="2" goto fecha`, `echo Opcion no valida`, `goto fin`, `:version`, `ver`, `goto fin`, `:fecha`, `date /t`, `:fin`.',
      solucion: {
        comandos: ['notepad menu.bat', 'menu'],
        ficheros: {
          'C:\\Scripts\\menu.bat': [
            '@echo off',
            'echo 1. Version',
            'echo 2. Fecha',
            'set /p opcion=Elige una opcion: ',
            'if "%opcion%"=="1" goto version',
            'if "%opcion%"=="2" goto fecha',
            'echo Opcion no valida',
            'goto fin',
            ':version',
            'ver',
            'goto fin',
            ':fecha',
            'date /t',
            ':fin',
          ].join('\n'),
        },
      },
    },
  ],
};
