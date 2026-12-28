import { type MissionDef, r } from './types';

// Misión 12 · Bucles y llamadas (GDD 11.13)
export const m12: MissionDef = {
  id: 'm12',
  numero: 12,
  titulo: 'Bucles y llamadas',
  introduccion: 'Repetir sin copiar y pegar, y hacer que unos scripts trabajen para otros. Tus scripts ya casi están listos para la batalla.',
  comandosNuevos: ['for', '%%i', 'call'],
  cwdInicial: 'C:\\Scripts',
  baseFs: {
    C: {
      Users: { Alumno: { Documents: {}, Pictures: {}, Desktop: {} } },
      Scripts: {
        'notas1.txt': 'Uno\n',
        'notas2.txt': 'Dos\n',
        'leeme.md': 'Este no es un .txt',
      },
    },
  },
  tutorialFs: {
    C: { Scripts: { 'otro.bat': '@echo off\necho Hola desde otro.bat, he recibido: %1' } },
  },
  tutorial: [
    {
      id: 'm12-t1',
      texto:
        '`for` repite un comando para cada elemento de una lista, para no escribir lo mismo muchas veces: por ejemplo, hacer algo con cada fichero de una carpeta. En la consola: `for %i in (rojo verde azul) do echo %i`. La variable es **una sola letra** y distingue mayúsculas (`%i` no es `%I`).',
      explicacion:
        'La orden `echo` se repitió tres veces, una por color: en cada vuelta, `%i` valía un elemento de la lista. Como en la consola el eco está encendido, cada vuelta enseña también la orden con su prompt (`C:\\Scripts>echo rojo`) antes del resultado.',
      comandoSugerido: 'for %i in (rojo verde azul) do echo %i',
      validador: { t: 'ran', patron: r`^for\s+%[a-z]\s+in\s+\(.+\)\s+do\s+echo\s+%[a-z]$`, flags: 'i' },
    },
    {
      id: 'm12-t2',
      texto:
        'Dentro de un `.bat` la variable lleva **dos** `%`: `%%i`. Crea `colores.bat` con:\n```\n@echo off\nfor %%i in (rojo verde azul) do echo Color: %%i\n```\ny ejecútalo.',
      explicacion:
        'Ahora solo salen las tres líneas `Color: …`, sin las órdenes, porque el script tiene `@echo off`. Recuerda: en la consola, `%i`; dentro de un `.bat`, `%%i`. Si te equivocas, el bucle no funciona.',
      comandoSugerido: 'notepad colores.bat',
      solucion: { comandos: ["notepad colores.bat", "colores"], ficheros: { "C:\\Scripts\\colores.bat": "@echo off\nfor %%i in (rojo verde azul) do echo Color: %%i\n" } },
      validador: { t: 'out', contiene: 'Color: azul', ambito: 'ultimo' },
    },
    {
      id: 'm12-t3',
      texto:
        'La lista puede llevar comodines: `(*.txt)` recorre todos los `.txt` de la carpeta. Prueba en la consola `for %i in (*.txt) do type %i`.',
      explicacion:
        'El bucle encontró `notas1.txt` y `notas2.txt` y ejecutó `type` con cada uno: salen sus contenidos, `Uno` y `Dos`. Si mañana hubiera veinte `.txt`, la misma orden los mostraría todos.',
      comandoSugerido: 'for %i in (*.txt) do type %i',
      validador: { t: 'ran', patron: r`^for\s+%([a-z])\s+in\s+\(\*\.txt\)\s+do\s+type\s+%\1$`, flags: 'i' },
    },
    {
      id: 'm12-t4',
      texto:
        '`call` sirve para dividir un script grande en piezas. `call otro.bat` ejecuta otro script y, cuando acaba, **vuelve** a la línea siguiente. Sin `call`, el control pasaría al otro script y no volvería nunca. Crea `jefe.bat` con:\n```\n@echo off\necho Empiezo\ncall otro.bat\necho He vuelto\n```\ny ejecútalo.',
      explicacion:
        'El orden de las líneas lo dice todo: `Empiezo`, luego el mensaje de `otro.bat` y, al final, `He vuelto`. `call` ejecutó el otro script y después **regresó** a `jefe.bat`. Sin `call`, `He vuelto` no habría salido nunca.',
      comandoSugerido: 'notepad jefe.bat',
      solucion: { comandos: ["notepad jefe.bat", "jefe"], ficheros: { "C:\\Scripts\\jefe.bat": "@echo off\necho Empiezo\ncall otro.bat\necho He vuelto\n" } },
      validador: { t: 'out', contiene: 'He vuelto', ambito: 'ultimo' },
    },
    {
      id: 'm12-t5',
      texto:
        'A `call` se le pueden pasar parámetros, que el otro script recibe como `%1`, `%2`… Cambia la línea por `call otro.bat Zion` y ejecuta `jefe` de nuevo.',
      explicacion:
        'Ahora `otro.bat` dice `he recibido: Zion`: lo que pones detrás de `call otro.bat` le llega como `%1`, igual que cuando lo ejecutas tú desde la consola. Así un script puede pasarle datos a otro.',
      comandoSugerido: 'notepad jefe.bat',
      solucion: { comandos: ["notepad jefe.bat", "jefe"], ficheros: { "C:\\Scripts\\jefe.bat": "@echo off\necho Empiezo\ncall otro.bat Zion\necho He vuelto\n" } },
      validador: { t: 'out', contiene: 'he recibido: Zion', ambito: 'ultimo' },
    },
  ],
  retos: [
    {
      id: 'm12-r1',
      titulo: 'Bucle en directo',
      enunciado: 'Escribe directamente en la consola un `for` que muestre las palabras `Neo`, `Trinity` y `Morfeo`, una por línea.',
      validador: {
        t: 'all',
        items: [
          { nombre: 'for con los tres nombres', t: 'ran', patron: r`^for\s+%([a-z])\s+in\s+\(\s*neo\s+trinity\s+morfeo\s*\)\s+do\s+echo\s+%\1$`, flags: 'i' },
        ],
      },
      pista1: 'En la consola la variable lleva **un** `%`. La lista va entre paréntesis y separada por espacios.',
      pista2: 'Escribe `for %i in (Neo Trinity Morfeo) do echo %i`.',
      solucion: { comandos: ['for %i in (Neo Trinity Morfeo) do echo %i'] },
    },
    {
      id: 'm12-r2',
      titulo: 'Lector automático',
      enunciado: 'Crea `muestra.bat` que, con `for`, muestre el contenido (`type`) de **todos** los `.txt` de la carpeta.',
      validador: {
        t: 'all',
        items: [
          { nombre: 'Usar for con todos los .txt', t: 'fs', asserts: [{ contenido: 'C:\\Scripts\\muestra.bat', regex: r`for\s+%%[a-z]\s+in\s+\([^)]*\*` }] },
          {
            nombre: 'Muestra todos los contenidos',
            t: 'script',
            ruta: 'C:\\Scripts\\muestra.bat',
            casos: [
              { salidaEsperada: ['Uno', 'Dos'], modo: 'contiene', noContiene: ['Este no es un .txt'] },
              {
                fsAdicional: { C: { Scripts: { 'notas3.txt': 'Tres\n' } } },
                salidaEsperada: ['Uno', 'Dos', 'Tres'],
                modo: 'contiene',
              },
            ],
          },
        ],
      },
      pista1: 'En la lista del `for` puedes poner un comodín. Recuerda que en un `.bat` la variable lleva `%%`.',
      pista2: '`@echo off` y `for %%i in (*.txt) do type %%i`.',
      solucion: { comandos: ['notepad muestra.bat'], ficheros: { 'C:\\Scripts\\muestra.bat': '@echo off\nfor %%i in (*.txt) do type %%i' } },
    },
    {
      id: 'm12-r3',
      titulo: 'Tres de golpe',
      enunciado: 'Crea `carpetas.bat` que, con **un solo** `for`, cree las carpetas `Rojo`, `Verde` y `Azul`.',
      validador: {
        t: 'all',
        items: [
          { nombre: 'Un solo for', t: 'fs', asserts: [{ contenido: 'C:\\Scripts\\carpetas.bat', regex: r`for\s+%%[a-z]\s+in\s+\(.*\)\s+do\s+(md|mkdir)\s` }] },
          {
            nombre: 'Rojo, Verde y Azul creadas',
            t: 'script',
            ruta: 'C:\\Scripts\\carpetas.bat',
            casos: [
              {
                salidaEsperada: [],
                modo: 'contiene',
                efectosFs: [
                  { esCarpeta: 'C:\\Scripts\\Rojo' },
                  { esCarpeta: 'C:\\Scripts\\Verde' },
                  { esCarpeta: 'C:\\Scripts\\Azul' },
                ],
              },
            ],
          },
        ],
      },
      pista1: 'El comando que se repite es el que crea carpetas; la lista son los tres nombres.',
      pista2: '`@echo off` y `for %%i in (Rojo Verde Azul) do md %%i`.',
      solucion: { comandos: ['notepad carpetas.bat'], ficheros: { 'C:\\Scripts\\carpetas.bat': '@echo off\nfor %%i in (Rojo Verde Azul) do md %%i' } },
    },
    {
      id: 'm12-r4',
      titulo: 'Ida y vuelta',
      enunciado:
        'Ya existe `prog2.bat`. Crea `prog1.bat` que muestre `Inicio`, llame a `prog2.bat` y, **al volver**, muestre `Fin`. Ejecuta `type prog2.bat` para ver qué hace.',
      setup: { C: { Scripts: { 'prog2.bat': '@echo off\necho Dentro de prog2' } } },
      validador: {
        t: 'script',
        ruta: 'C:\\Scripts\\prog1.bat',
        casos: [{ salidaEsperada: ['Inicio', 'Dentro de prog2', 'Fin'], modo: 'igual' }],
      },
      pista1: 'Si escribes solo `prog2.bat` dentro del script, el control no vuelve y nunca verás `Fin`.',
      pista2: '`@echo off`, `echo Inicio`, `call prog2.bat`, `echo Fin`.',
      solucion: { comandos: ['notepad prog1.bat'], ficheros: { 'C:\\Scripts\\prog1.bat': '@echo off\necho Inicio\ncall prog2.bat\necho Fin' } },
    },
    {
      id: 'm12-r5',
      titulo: 'Recado con parámetro',
      enunciado:
        'Ya existe `saluda.bat`, que saluda a quien reciba como parámetro. Crea `llamada.bat` que llame a `saluda.bat` pasándole `Neo` y después muestre `Fin de la llamada`.',
      setup: { C: { Scripts: { 'saluda.bat': '@echo off\necho Hola, %1' } } },
      validador: {
        t: 'script',
        ruta: 'C:\\Scripts\\llamada.bat',
        casos: [{ salidaEsperada: ['Hola, Neo', 'Fin de la llamada'], modo: 'igual' }],
      },
      pista1: 'Los parámetros se escriben detrás del nombre del script, igual que en la consola.',
      pista2: '`@echo off`, `call saluda.bat Neo`, `echo Fin de la llamada`.',
      solucion: {
        comandos: ['notepad llamada.bat'],
        ficheros: { 'C:\\Scripts\\llamada.bat': '@echo off\ncall saluda.bat Neo\necho Fin de la llamada' },
      },
    },
    {
      id: 'm12-r6',
      titulo: 'Jefe: alta de la clase',
      jefe: true,
      enunciado:
        'Morfeo necesita dar de alta a `Switch`, `Apoc` y `Dozer` de una vez. Crea:\n1. `ficha.bat`: recibe un nombre y crea `nombre\\ficha.txt` con el texto `Trabajador: nombre`.\n2. `alta_clase.bat`: con `for`, crea la carpeta de cada uno y llama a `ficha.bat` con su nombre.\n\nEl validador ejecuta `alta_clase.bat`.',
      validador: {
        t: 'all',
        items: [
          {
            nombre: 'for que llama a ficha.bat',
            t: 'fs',
            asserts: [
              { contenido: 'C:\\Scripts\\alta_clase.bat', regex: r`for\s+%%[a-z]\s+in\s+\(` },
              { contenido: 'C:\\Scripts\\alta_clase.bat', regex: r`call\s+ficha(\.bat)?\s+%%[a-z]` },
            ],
          },
          {
            nombre: 'Fichas de los tres creadas',
            t: 'script',
            ruta: 'C:\\Scripts\\alta_clase.bat',
            casos: [
              {
                salidaEsperada: [],
                modo: 'contiene',
                efectosFs: [
                  { contenido: 'C:\\Scripts\\Switch\\ficha.txt', lineas: ['Trabajador: Switch'] },
                  { contenido: 'C:\\Scripts\\Apoc\\ficha.txt', lineas: ['Trabajador: Apoc'] },
                  { contenido: 'C:\\Scripts\\Dozer\\ficha.txt', lineas: ['Trabajador: Dozer'] },
                ],
              },
            ],
          },
        ],
      },
      pista1: 'Divide el trabajo: `ficha.bat` es como el `alta.bat` de la misión 10 pero sin crear la carpeta. `alta_clase.bat` usa dos `for`, o uno que haga `call` a un script que lo haga todo.',
      pista2:
        '`ficha.bat`: `@echo off` y `echo Trabajador: %1 > %1\\ficha.txt`. `alta_clase.bat`: `@echo off`, `for %%i in (Switch Apoc Dozer) do md %%i`, `for %%i in (Switch Apoc Dozer) do call ficha.bat %%i`.',
      solucion: {
        comandos: ['notepad ficha.bat', 'notepad alta_clase.bat', 'alta_clase'],
        ficheros: {
          'C:\\Scripts\\ficha.bat': '@echo off\necho Trabajador: %1 > %1\\ficha.txt',
          'C:\\Scripts\\alta_clase.bat':
            '@echo off\nfor %%i in (Switch Apoc Dozer) do md %%i\nfor %%i in (Switch Apoc Dozer) do call ficha.bat %%i',
        },
      },
    },
  ],
};
