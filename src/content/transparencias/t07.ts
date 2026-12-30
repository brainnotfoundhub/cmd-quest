import { type Transparencias, consola, dos, nota, piezas, pregunta, r, rotulo, tarjetas } from './tipos';

export const t07: Transparencias = {
  mision: 7,
  objetivo: 'Hoy aprendéis a hacer una copia de seguridad de una carpeta entera.',
  notasPortada: 'Pregunta para empezar: si ahora mismo se rompe vuestro portátil, ¿**qué perdéis**? Hoy aprenderéis la orden para no perder nada.',
  diapos: [
    {
      titulo: 'xcopy: el hermano mayor de copy',
      cuerpo: [
        piezas(['xcopy', 'orden', 'Comando'], [r`C:\Proyecto`, 'ruta', 'Origen', 'Qué copiáis'], [r`E:\Prueba`, 'ruta', 'Destino', 'Dónde lo dejáis'], ['/e /i', 'opcion', 'Opciones', 'Cómo lo copiáis']),
        tarjetas(['copy', 'Ficheros'], ['xcopy', 'Carpetas enteras', 'Con sus subcarpetas, si se lo pedís.']),
      ],
      notas: 'Escribidla como `copy`: **primero el origen** y después el destino.\n\nOjo: `xcopy` copia **el contenido** de la carpeta, no la carpeta en sí. Por eso el destino ya lleva el nombre que queráis.',
    },
    {
      titulo: 'Sin opciones se queda corto',
      cuerpo: [
        consola(r`$C:\>xcopy C:\Proyecto E:\Prueba`, r`¿E:\Prueba especifica un archivo`, 'o un directorio como destino', '(F = archivo, D = directorio)? «D»', r`C:\Proyecto\leeme.txt`, '1 archivo(s) copiado(s)'),
        pregunta('Proyecto tiene subcarpetas. ¿Dónde están?', 'No las ha copiado. Sin opciones, `xcopy` **no entra** en las subcarpetas.'),
      ],
      notas: 'Fijaos en dos cosas: Windows pregunta si el destino es fichero o carpeta (**responded D**), y **solo copia un fichero**.\n\nLas dos se arreglan con opciones, que vienen ahora.',
    },
    {
      titulo: '¿Con las carpetas vacías o sin ellas?',
      cuerpo: [
        dos(
          rotulo('xcopy /s', consola(r`$>xcopy C:\Proyecto E:\P2 /s /i`, '4 archivo(s) copiado(s)', r`$>tree E:\P2`, '├───docs', '└───src', '    └───util')),
          rotulo('xcopy /e', consola(r`$>xcopy C:\Proyecto E:\P3 /e /i`, '4 archivo(s) copiado(s)', r`$>tree E:\P3`, '├───docs', '├───img', '│   └───iconos', '├───src', '│   └───util', '└───vacia')),
        ),
        nota('Para una copia de seguridad completa, usad `/e`.'),
      ],
      notas: 'Pregunta: las dos dicen «4 archivos». ¿**Son iguales**? **Comparad los árboles**: a la izquierda faltan `img` y `vacia`, que no tienen ficheros.\n\nTruco: la e es de «**empty**», vacío.',
    },
    {
      titulo: 'Las cuatro opciones',
      cuerpo: [
        tarjetas(['xcopy /s', 'Subcarpetas', 'Menos las vacías.'], ['xcopy /e', 'Subcarpetas', 'También las vacías.'], ['xcopy /i', 'Es una carpeta', 'No pregunta F o D.'], ['xcopy /y', 'Sobrescribe', 'No pregunta por cada fichero.']),
        consola(r`$>xcopy C:\Proyecto E:\Prueba3 /e /i /y`, '…', '4 archivo(s) copiado(s)'),
        pregunta('Hago esta copia todos los días. ¿Qué opción me ahorra las preguntas?', '`/y`: sobrescribe la copia de ayer sin preguntar.'),
      ],
      notas: 'Sin `/y`, cuando el destino ya tiene los ficheros, os **pregunta por cada uno** (Sí/No/Todo).\n\nCuidado: con `/y` **perdéis lo que hubiera cambiado** en el destino. (Uno de los retos va de eso: **no lo cuentes**.)',
    },
  ],
  ordenes: {
    xcopy: 'Copia carpetas enteras',
    'xcopy /s': 'Con subcarpetas, menos las vacías',
    'xcopy /e': 'Con subcarpetas, también las vacías',
    'xcopy /i': 'El destino es una carpeta: no pregunta',
    'xcopy /y': 'Sobrescribe sin preguntar',
  },
  repaso: [
    ['Copiar una carpeta con todas sus subcarpetas', '/e'],
    ['Lo mismo, pero sin las carpetas vacías', '/s'],
    ['Que no pregunte si es archivo o directorio', '/i'],
    ['Que no pregunte antes de sobrescribir', '/y'],
    [r`Copia completa de C:\Web en E:\Web`, r`xcopy C:\Web E:\Web /e /i`],
  ],
};
