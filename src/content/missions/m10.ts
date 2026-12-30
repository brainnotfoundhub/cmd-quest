import { type MissionDef, r } from './types';

// Misión 10 · Parámetros y variables (GDD 11.11)
// [Suposición] Desde esta misión, los scripts de los retos deben empezar por
// `@echo off`: así su salida se puede comparar línea a línea (modo 'igual').
export const m10: MissionDef = {
  id: 'm10',
  numero: 10,
  titulo: 'Parámetros y variables',
  introduccion: 'Morfeo debe generar una zona de trabajo y un fichero personal para cada trabajador de la fábrica.',
  comandosNuevos: ['%0', '%1 … %9', 'set', '%variable%', 'set /p'],
  cwdInicial: 'C:\\Fabrica',
  baseFs: {
    C: {
      Users: { Alumno: { Documents: {}, Pictures: {}, Desktop: {} } },
      Fabrica: { 'plantilla.txt': 'Trabajadores: Switch, Apoc, Dozer' },
    },
  },
  tutorial: [
    {
      id: 'm10-t1',
      texto:
        'Un script puede recibir datos al ejecutarlo: lo que escribes detrás de su nombre son sus **parámetros**. Así el mismo script sirve con datos distintos sin tener que cambiarlo. Dentro, `%1` es el primero. Crea `param.bat` con:\n```\n@echo off\necho Primer parametro: %1\n```\ny ejecútalo con `param Zion`.',
      explicacion:
        'El script escribió `Primer parametro: Zion`: antes de ejecutar cada línea, CMD cambió `%1` por lo que escribiste detrás de `param`. Si lo ejecutas con otra palabra, saldrá esa otra: el script es el mismo, el dato cambia.',
      comandoSugerido: 'notepad param.bat',
      solucion: { comandos: ["notepad param.bat", "param Zion"], ficheros: { "C:\\Fabrica\\param.bat": "@echo off\necho Primer parametro: %1\n" } },
      validador: { t: 'out', contiene: 'Primer parametro: Zion', ambito: 'cualquiera' },
    },
    {
      id: 'm10-t2',
      texto:
        'Hay hasta nueve: `%1` … `%9`. Se separan por espacios (usa comillas si un parámetro lleva espacios). Añade a `param.bat` la línea `echo Segundo parametro: %2` y ejecuta `param uno dos`.',
      explicacion:
        '`uno` llegó a `%1` y `dos` a `%2`: el espacio separa un parámetro de otro. Si escribieras `param "uno dos"`, con comillas, los dos llegarían juntos en `%1`.',
      comandoSugerido: 'param uno dos',
      solucion: { comandos: ["notepad param.bat", "param uno dos"], ficheros: { "C:\\Fabrica\\param.bat": "@echo off\necho Primer parametro: %1\necho Segundo parametro: %2\n" } },
      validador: { t: 'out', contiene: 'Segundo parametro: dos', ambito: 'cualquiera' },
    },
    {
      id: 'm10-t3',
      texto:
        'Una **variable** es una caja con nombre donde guardas un dato para usarlo después. `set nombre=valor` la llena y `%nombre%` usa lo que tiene dentro. Funciona también en la consola. Escribe `set jefe=Morfeo` y luego `echo El jefe es %jefe%`. Ojo: no pongas espacios alrededor del `=`.',
      explicacion:
        '`set jefe=Morfeo` no escribió nada: solo guardó `Morfeo` en la variable `jefe`. Después, en `echo El jefe es %jefe%`, CMD cambió `%jefe%` por su valor antes de ejecutar la orden. Así puedes guardar un dato una vez y usarlo muchas.',
      comandoSugerido: 'set jefe=Morfeo',
      solucion: { comandos: ["set jefe=Morfeo", "echo El jefe es %jefe%"] },
      validador: { t: 'out', contiene: 'El jefe es Morfeo', ambito: 'cualquiera' },
    },
    {
      id: 'm10-t4',
      texto:
        '`set /p` sirve para que el script **pregunte** algo al usuario. `set /p variable=Texto` muestra `Texto` como pregunta y guarda en la variable lo que escriba el usuario. Lo que va tras el `=` es la pregunta, no un valor (incluidos los espacios). Prueba `set /p nombre=¿Cómo te llamas? `, responde, y luego `echo Hola, %nombre%`.',
      explicacion:
        'CMD mostró la pregunta y se quedó esperando. Lo que escribiste se guardó en `nombre`, y el `echo` lo usó en el saludo. Así un script puede pedir datos mientras funciona, en vez de recibirlos como parámetros.',
      comandoSugerido: 'set /p nombre=¿Cómo te llamas? ',
      solucion: { comandos: ["set /p nombre=¿Cómo te llamas? ", "echo Hola, %nombre%"], respuestas: ["Neo"] },
      validador: {
        t: 'seq',
        items: [
          { nombre: 'Preguntar el nombre', t: 'ran', patron: r`^set\s+/p\s+nombre=`, flags: 'i' },
          { nombre: 'Saludar con la variable', t: 'out', regex: r`Hola, \S`, ambito: 'ultimo' },
        ],
      },
    },
    {
      id: 'm10-t5',
      texto:
        '`%0` es el propio nombre del script, tal y como lo escribiste. Añade a `param.bat` la línea `echo Me llamo %0` y ejecuta `param`.',
      explicacion:
        'La última línea dice `Me llamo param`: `%0` es el nombre con el que llamaste al script. Las dos primeras salen vacías porque esta vez no pasaste parámetros: cuando falta uno, `%1` o `%2` se quedan en nada, sin dar error.',
      comandoSugerido: 'param',
      solucion: { comandos: ["notepad param.bat", "param"], ficheros: { "C:\\Fabrica\\param.bat": "@echo off\necho Primer parametro: %1\necho Segundo parametro: %2\necho Me llamo %0\n" } },
      validador: { t: 'out', regex: r`Me llamo \S*param`, ambito: 'ultimo' },
    },
  ],
  retos: [
    {
      id: 'm10-r1',
      titulo: 'Eco',
      enunciado: 'Crea `eco.bat` que muestre su primer parámetro. Por ejemplo, `eco Zion` muestra `Zion`. Empieza por `@echo off`.',
      validador: {
        t: 'script',
        ruta: 'C:\\Fabrica\\eco.bat',
        casos: [
          { args: ['Zion'], salidaEsperada: ['Zion'], modo: 'igual' },
          { args: ['Nabucodonosor'], salidaEsperada: ['Nabucodonosor'], modo: 'igual' },
        ],
      },
      pista1: 'Dentro del script, el primer parámetro se escribe con `%` y un número.',
      pista2: 'Dos líneas: `@echo off` y `echo %1`.',
      solucion: { comandos: ['notepad eco.bat', 'eco Zion'], ficheros: { 'C:\\Fabrica\\eco.bat': '@echo off\necho %1' } },
    },
    {
      id: 'm10-r2',
      titulo: 'Al revés',
      enunciado: 'Crea `invierte.bat` que reciba dos parámetros y los muestre en orden inverso: `invierte uno dos` muestra `dos uno`.',
      validador: {
        t: 'script',
        ruta: 'C:\\Fabrica\\invierte.bat',
        casos: [
          { args: ['uno', 'dos'], salidaEsperada: ['dos uno'], modo: 'igual' },
          { args: ['Neo', 'Trinity'], salidaEsperada: ['Trinity Neo'], modo: 'igual' },
        ],
      },
      pista1: 'Usa `%1` y `%2` en una sola línea de `echo`, pero en otro orden.',
      pista2: 'Dos líneas: `@echo off` y `echo %2 %1`.',
      solucion: { comandos: ['notepad invierte.bat'], ficheros: { 'C:\\Fabrica\\invierte.bat': '@echo off\necho %2 %1' } },
    },
    {
      id: 'm10-r3',
      titulo: 'Variable guardada',
      enunciado: 'Crea `saludo.bat` que guarde `Neo` en una variable con `set` y después muestre `Hola, Neo` **usando esa variable**.',
      validador: {
        t: 'all',
        items: [
          {
            nombre: 'Neo guardado en una variable',
            t: 'fs',
            asserts: [
              { contenido: 'C:\\Fabrica\\saludo.bat', regex: r`(^|\n)\s*set\s+\w+=Neo\s*(\n|$)` },
              { contenido: 'C:\\Fabrica\\saludo.bat', regex: r`echo\s+Hola,\s*%\w+%` },
            ],
          },
          { nombre: 'Muestra Hola, Neo', t: 'script', ruta: 'C:\\Fabrica\\saludo.bat', casos: [{ salidaEsperada: ['Hola, Neo'], modo: 'igual' }] },
        ],
      },
      pista1: 'Primero `set nombre=valor` y luego usa la variable rodeada de `%`.',
      pista2: '`@echo off`, `set nombre=Neo`, `echo Hola, %nombre%`.',
      solucion: {
        comandos: ['notepad saludo.bat'],
        ficheros: { 'C:\\Fabrica\\saludo.bat': '@echo off\nset nombre=Neo\necho Hola, %nombre%' },
      },
    },
    {
      id: 'm10-r4',
      titulo: 'Preséntate',
      enunciado: 'Crea `pregunta.bat` que pregunte `¿Cómo te llamas? ` y después muestre `Encantado, ` seguido del nombre escrito.',
      validador: {
        t: 'script',
        ruta: 'C:\\Fabrica\\pregunta.bat',
        casos: [
          { stdin: ['Trinity'], salidaEsperada: ['Encantado, Trinity'], modo: 'contiene' },
          { stdin: ['Morfeo'], salidaEsperada: ['Encantado, Morfeo'], modo: 'contiene' },
        ],
      },
      pista1: 'Para pedir un dato al usuario se usa `set` con un modificador. Lo que va tras el `=` es la pregunta.',
      pista2: '`@echo off`, `set /p nombre=¿Cómo te llamas? `, `echo Encantado, %nombre%`.',
      solucion: {
        comandos: ['notepad pregunta.bat'],
        ficheros: { 'C:\\Fabrica\\pregunta.bat': '@echo off\nset /p nombre=¿Cómo te llamas? \necho Encantado, %nombre%' },
      },
    },
    {
      id: 'm10-r5',
      titulo: 'Copiadora',
      enunciado: 'Crea `copia.bat` que copie el fichero que le pases como primer parámetro con el nombre que le pases como segundo. Ejemplo: `copia plantilla.txt plantilla2.txt`.',
      validador: {
        t: 'script',
        ruta: 'C:\\Fabrica\\copia.bat',
        casos: [
          {
            args: ['plantilla.txt', 'plantilla2.txt'],
            salidaEsperada: ['1 archivo(s) copiado(s).'],
            modo: 'contiene',
            efectosFs: [{ contenido: 'C:\\Fabrica\\plantilla2.txt', contiene: 'Trabajadores' }],
          },
          {
            args: ['datos.txt', 'datos_bak.txt'],
            fsAdicional: { C: { Fabrica: { 'datos.txt': 'Turno de noche' } } },
            salidaEsperada: [],
            modo: 'contiene',
            efectosFs: [{ contenido: 'C:\\Fabrica\\datos_bak.txt', igual: 'Turno de noche' }],
          },
        ],
      },
      pista1: 'Es un `copy` normal, pero en lugar de nombres fijos usas los parámetros.',
      pista2: '`@echo off` y `copy %1 %2`.',
      solucion: { comandos: ['notepad copia.bat'], ficheros: { 'C:\\Fabrica\\copia.bat': '@echo off\ncopy %1 %2' } },
    },
    {
      id: 'm10-r6',
      titulo: 'Jefe: alta de trabajador',
      jefe: true,
      enunciado:
        'Ayuda a Morfeo. Crea `alta.bat` que reciba el nombre de un trabajador, cree una carpeta con ese nombre y dentro un fichero `ficha.txt` con el texto `Trabajador: ` y el nombre. Ejemplo: `alta Switch` crea `Switch\\ficha.txt` con `Trabajador: Switch`.',
      validador: {
        t: 'script',
        ruta: 'C:\\Fabrica\\alta.bat',
        casos: [
          {
            args: ['Switch'],
            salidaEsperada: [],
            modo: 'contiene',
            efectosFs: [
              { esCarpeta: 'C:\\Fabrica\\Switch' },
              { contenido: 'C:\\Fabrica\\Switch\\ficha.txt', lineas: ['Trabajador: Switch'] },
            ],
          },
          {
            args: ['Apoc'],
            salidaEsperada: [],
            modo: 'contiene',
            efectosFs: [
              { esCarpeta: 'C:\\Fabrica\\Apoc' },
              { contenido: 'C:\\Fabrica\\Apoc\\ficha.txt', lineas: ['Trabajador: Apoc'] },
            ],
          },
        ],
      },
      pista1: 'Dos órdenes que ya conoces: una crea la carpeta y otra escribe un texto en un fichero con `>`. En las dos usas `%1`.',
      pista2: '`@echo off`, `md %1`, `echo Trabajador: %1 > %1\\ficha.txt`.',
      solucion: {
        comandos: ['notepad alta.bat', 'alta Switch'],
        ficheros: { 'C:\\Fabrica\\alta.bat': '@echo off\nmd %1\necho Trabajador: %1 > %1\\ficha.txt' },
      },
    },
  ],
};
