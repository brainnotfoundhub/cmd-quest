import { type MissionDef, r } from './types';

// Misión 9 · Primer script (GDD 11.10)
// [Suposición] Los validadores `script` se ejecutan con el reloj fijado en
// 04/12/2026 10:00, para poder comprobar la salida de `date /t` (GDD v1.1: sin día de la semana).
export const m09: MissionDef = {
  id: 'm09',
  numero: 9,
  titulo: 'Primer script',
  introduccion: 'Repetir órdenes a mano es de novatos. Vas a escribir tu primer programa: un fichero por lotes.',
  comandosNuevos: ['copy con', 'notepad', '.bat', '@echo off', 'rem', '::', 'echo.', 'pause', 'exit', 'Ctrl+C'],
  cwdInicial: 'C:\\Scripts',
  baseFs: {
    C: {
      Users: { Alumno: { Documents: {}, Pictures: {}, Desktop: {} } },
      Scripts: {
        'roto.bat': '@echo off\necho Iniciando sistema...\nehco Sistema listo',
        'programa.exe': { contenido: 'MZ', exe: 'Soy programa.exe: he ganado por PATHEXT.' },
        'programa.bat': '@echo off\necho Soy programa.bat: me has llamado con la extensión.',
        'pausa.bat': '@echo off\necho Este script se para en el pause. Pulsa Ctrl+C.\npause\necho Si ves esto, has pulsado otra tecla.',
      },
    },
  },
  tutorial: [
    {
      id: 'm09-t1',
      texto:
        'Un fichero `.bat` (un **script**) es una lista de órdenes guardada en un fichero: al ejecutarlo, CMD las hace todas seguidas. Sirve para automatizar tareas que repites a menudo: las escribes una vez y las lanzas cuando quieras. Hay varias formas de crearlo: con el Bloc de notas (`notepad`), con `copy con` o con redirecciones (`echo ... >> fichero`, misión 8). Empieza por la más rápida, `copy con`, que copia lo que tecleas (*con* es la consola) a un fichero: escribe `copy con hola.bat`, pulsa Enter, escribe la línea `echo Hola Matrix` y Enter, y termina con **Ctrl+Z** y **Enter**. Verás `1 archivo(s) copiado(s).`',
      explicacion:
        'Mientras escribías no pasaba nada: `copy con` iba guardando cada línea. **Ctrl+Z** marcó el final, y el mensaje `1 archivo(s) copiado(s).` confirma que `hola.bat` existe. Es un fichero de texto normal: podrías verlo con `type hola.bat`.',
      comandoSugerido: 'copy con hola.bat',
      solucion: { comandos: ["copy con hola.bat"], ficheros: { "C:\\Scripts\\hola.bat": "echo Hola Matrix\n" } },
      validador: { t: 'fs', asserts: [{ contenido: 'C:\\Scripts\\hola.bat', regex: r`(^|\n)\s*echo\s+Hola Matrix\s*(\n|$)` }] },
    },
    {
      id: 'm09-t2',
      texto:
        'Ejecútalo escribiendo su nombre: `hola` (o `hola.bat`). Verás primero la orden con el prompt y luego su resultado: CMD te enseña cada comando antes de ejecutarlo.',
      explicacion:
        'Primero salió `C:\\Scripts>echo Hola Matrix`, la orden con su prompt, y debajo el resultado, `Hola Matrix`. Es el **eco**: por defecto, un script enseña cada orden antes de ejecutarla. Útil para buscar errores, pero queda feo para quien lo usa.',
      comandoSugerido: 'hola',
      validador: {
        t: 'all',
        items: [
          { nombre: 'Ejecutar hola', t: 'ran', patron: r`^hola(\.bat)?$`, flags: 'i' },
          { nombre: 'Hola Matrix en pantalla', t: 'out', contiene: 'Hola Matrix', ambito: 'ultimo' },
        ],
      },
    },
    {
      id: 'm09-t3',
      texto:
        'Con `copy con` no puedes volver a una línea ya escrita, así que para corregir o para scripts largos se usa un editor: `notepad hola.bat` abre el Bloc de notas del aula. Para que no se vean los comandos, añade **al principio** la línea `@echo off` (`echo off` apaga el eco; la `@` oculta esa misma línea). Guarda con **Ctrl+S**, cierra con **Esc** y vuelve a ejecutar `hola`.',
      explicacion:
        'Ahora solo sale `Hola Matrix`: `@echo off` apagó el eco y ya no se ven las órdenes. Por eso casi todos los scripts empiezan con esa línea. Y con `notepad` puedes volver a abrir el fichero y cambiar lo que quieras.',
      comandoSugerido: 'notepad hola.bat',
      solucion: { comandos: ["notepad hola.bat", "hola"], ficheros: { "C:\\Scripts\\hola.bat": "@echo off\necho Hola Matrix\n" } },
      validador: {
        t: 'seq',
        items: [
          { nombre: '@echo off al principio', t: 'fs', asserts: [{ contenido: 'C:\\Scripts\\hola.bat', regex: r`^\s*@echo off` }] },
          // La última salida, no `ran`: ejecutarlo antes de editarlo no cuenta.
          { nombre: 'Ejecutado sin ver los comandos', t: 'out', regex: r`^Hola Matrix`, flags: 'i', ambito: 'ultimo' },
        ],
      },
    },
    {
      id: 'm09-t4',
      titulo: 'Más piezas para scripts',
      informativo: true,
      texto:
        'Más piezas para tus scripts:\n- `rem texto` o `:: texto`: comentario, no se ejecuta. Sirve para explicar qué hace cada parte.\n- `echo.`: línea en blanco.\n- `pause`: muestra `Presione una tecla para continuar . . .` y espera, para que dé tiempo a leer lo que ha salido.\n\nNota: en el CMD real, las tildes de un `echo` dentro de un `.bat` pueden salir con símbolos raros según la codificación del fichero. Aquí se ven bien.',
    },
    {
      id: 'm09-t5',
      texto:
        'Si un script se queda esperando o no acaba, **Ctrl+C** lo interrumpe y CMD pregunta `¿Desea terminar el trabajo por lotes (S/N)?`. Ejecuta `pausa`, pulsa Ctrl+C cuando se pare y responde `S`.',
      explicacion:
        'El script se paró en `pause` esperando una tecla. Al pulsar Ctrl+C, CMD preguntó `¿Desea terminar el trabajo por lotes (S/N)?`; con `S` el script terminó sin hacer el resto. Si un script se te queda colgado, ya sabes cómo pararlo.',
      comandoSugerido: 'pausa',
      solucion: { comandos: ["pausa"], respuestas: ["^C", "S"] },
      validador: { t: 'out', contiene: '¿Desea terminar el trabajo por lotes (S/N)?', ambito: 'cualquiera' },
    },
    {
      id: 'm09-t6',
      texto:
        'En esta carpeta hay `programa.exe` y `programa.bat`. Si escribes solo `programa`, Windows busca en este orden: `.COM`, `.EXE`, `.BAT`, `.CMD` (variable `PATHEXT`), así que **gana el `.exe`**. Compruébalo escribiendo `programa`. (Para ejecutar el `.bat` tendrías que escribir `programa.bat`.) Recuerda que `exit` escrito en la consola cierra la misión; dentro de un `.bat`, en Windows cerraría la ventana entera (aquí solo termina el script), por eso para acabar un script se usa `exit /b`.',
      explicacion:
        'Respondió `programa.exe`, no el `.bat`: con el mismo nombre, el `.exe` va antes en el orden de `PATHEXT`. Por eso conviene no llamar a tus scripts igual que un programa que ya exista.',
      comandoSugerido: 'programa',
      validador: { t: 'out', contiene: 'Soy programa.exe', ambito: 'ultimo' },
    },
  ],
  retos: [
    {
      id: 'm09-r1',
      titulo: 'Hola desde un script',
      enunciado: 'Crea **con `copy con`** el script `saludo.bat`, que muestre `Hola Matrix`.',
      validador: {
        t: 'all',
        items: [
          { nombre: 'Creado con copy con', t: 'ran', patron: r`^copy\s+con\s+"?saludo\.bat"?$`, flags: 'i' },
          { nombre: 'Muestra Hola Matrix', t: 'script', ruta: 'C:\\Scripts\\saludo.bat', casos: [{ salidaEsperada: ['Hola Matrix'], modo: 'contiene' }] },
        ],
      },
      pista1: '`copy con` copia lo que escribes en la consola (CON) a un fichero. Para terminar, Ctrl+Z y Enter.',
      pista2: 'Escribe `copy con saludo.bat`, Enter, `echo Hola Matrix`, Enter, y después Ctrl+Z y Enter.',
      solucion: { comandos: ['copy con saludo.bat'], ficheros: { 'C:\\Scripts\\saludo.bat': 'echo Hola Matrix' } },
    },
    {
      id: 'm09-r2',
      titulo: 'Script limpio',
      enunciado:
        'Crea `limpio.bat` con, en este orden: `@echo off`, un comentario (con `rem` o `::`), una línea en blanco con `echo.` y el mensaje `Sistema limpio`.',
      validador: {
        t: 'all',
        items: [
          {
            nombre: '@echo off, comentario y echo.',
            t: 'fs',
            asserts: [
              { contenido: 'C:\\Scripts\\limpio.bat', regex: r`^\s*@echo off` },
              { contenido: 'C:\\Scripts\\limpio.bat', regex: r`(^|\n)\s*(rem\s|::)` },
              { contenido: 'C:\\Scripts\\limpio.bat', regex: r`(^|\n)\s*echo\.\s*(\n|$)` },
            ],
          },
          { nombre: 'Muestra solo lo pedido', t: 'script', ruta: 'C:\\Scripts\\limpio.bat', casos: [{ salidaEsperada: ['', 'Sistema limpio'], modo: 'igual' }] },
        ],
      },
      pista1: 'Cuatro líneas: la que apaga el eco, la del comentario, la de la línea en blanco y la del mensaje.',
      pista2: '`@echo off`, `rem Mi script`, `echo.`, `echo Sistema limpio`.',
      solucion: {
        comandos: ['notepad limpio.bat'],
        ficheros: { 'C:\\Scripts\\limpio.bat': '@echo off\nrem Script de limpieza\necho.\necho Sistema limpio' },
      },
    },
    {
      id: 'm09-r3',
      titulo: 'Un momento',
      enunciado: 'Crea `espera.bat` que muestre `Esperando al operador` y después se quede esperando a que se pulse una tecla.',
      validador: {
        t: 'script',
        ruta: 'C:\\Scripts\\espera.bat',
        casos: [
          {
            stdin: [''],
            salidaEsperada: ['Esperando al operador', 'Presione una tecla para continuar . . .'],
            modo: 'contiene',
          },
        ],
      },
      pista1: 'Hay un comando que para el script hasta que pulsas una tecla.',
      pista2: 'Dos líneas: `echo Esperando al operador` y `pause`.',
      solucion: {
        comandos: ['notepad espera.bat'],
        ficheros: { 'C:\\Scripts\\espera.bat': '@echo off\necho Esperando al operador\npause' },
      },
    },
    {
      id: 'm09-r4',
      titulo: 'Reparación',
      enunciado: '`roto.bat` tiene un error. Ejecútalo, mira qué falla y arréglalo para que muestre `Iniciando sistema...` y `Sistema listo`.',
      validador: {
        t: 'script',
        ruta: 'C:\\Scripts\\roto.bat',
        casos: [{ salidaEsperada: ['Iniciando sistema...', 'Sistema listo'], modo: 'igual' }],
      },
      pista1: 'Lee con atención el error que aparece al ejecutarlo: Windows no reconoce una de las órdenes. Ábrelo con `notepad roto.bat`.',
      pista2: 'En la tercera línea, `ehco` está mal escrito: debe ser `echo`.',
      solucion: {
        comandos: ['roto', 'notepad roto.bat'],
        ficheros: { 'C:\\Scripts\\roto.bat': '@echo off\necho Iniciando sistema...\necho Sistema listo' },
      },
    },
    {
      id: 'm09-r5',
      titulo: 'El otro programa',
      enunciado: 'En esta carpeta hay `programa.exe` y `programa.bat`. Ejecuta **la versión `.bat`**.',
      validador: { t: 'out', contiene: 'Soy programa.bat', ambito: 'ultimo' },
      pista1: 'Si escribes solo el nombre, gana el `.exe` por el orden de `PATHEXT`.',
      pista2: 'Escribe el nombre con su extensión: `programa.bat`.',
      solucion: { comandos: ['programa.bat'] },
    },
    {
      id: 'm09-r6',
      titulo: 'Jefe: informe del equipo',
      jefe: true,
      enunciado:
        'Crea `info.bat` que, sin mostrar los comandos, enseñe:\n1. La cabecera `=== INFORME DEL EQUIPO ===`\n2. La fecha (con `date /t`)\n3. La versión de Windows (con `ver`)\n4. Y que al final espere a que se pulse una tecla.',
      validador: {
        t: 'all',
        items: [
          { nombre: 'Sin mostrar los comandos', t: 'fs', asserts: [{ contenido: 'C:\\Scripts\\info.bat', regex: r`^\s*@echo off` }] },
          {
            nombre: 'Informe completo y pausa final',
            t: 'script',
            ruta: 'C:\\Scripts\\info.bat',
            casos: [
              {
                stdin: [''],
                salidaEsperada: [
                  '=== INFORME DEL EQUIPO ===',
                  '04/12/2026',
                  'Microsoft Windows [Versión',
                  'Presione una tecla para continuar . . .',
                ],
                modo: 'contiene',
              },
            ],
          },
        ],
      },
      pista1: 'Un `.bat` puede llevar cualquier comando que ya conoces, uno por línea. Empieza por `@echo off` y termina con `pause`.',
      pista2: 'Cinco líneas: `@echo off`, `echo === INFORME DEL EQUIPO ===`, `date /t`, `ver`, `pause`.',
      solucion: {
        comandos: ['notepad info.bat', 'info'],
        ficheros: { 'C:\\Scripts\\info.bat': '@echo off\necho === INFORME DEL EQUIPO ===\ndate /t\nver\npause' },
      },
    },
  ],
};
