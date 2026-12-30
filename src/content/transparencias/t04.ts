import { type Transparencias, consola, dos, nota, piezas, pregunta, r, rotulo, tarjetas } from './tipos';

export const t04: Transparencias = {
  mision: 4,
  objetivo: 'Hoy aprendéis a leer, copiar, renombrar, mover y borrar ficheros.',
  notasPortada: 'Pregunta para empezar: ¿**qué cosas hacéis con un fichero** en el Explorador? **Apunta en la pizarra** lo que digan: abrir, copiar, cambiar el nombre, mover, borrar. Hay una orden para cada una.',
  diapos: [
    {
      titulo: 'type: leer un fichero',
      cuerpo: [
        consola(r`$C:\Trabajo>type nota.txt`, 'Reunión el lunes a las 10.', r`$C:\Trabajo>type nada.txt`, 'El sistema no puede encontrar el archivo especificado.'),
        nota('`type` solo **lee**: no cambia el fichero.'),
      ],
      notas: 'Sirve para **ficheros de texto**. Con una foto o un programa os saldrán símbolos sin sentido.\n\nEl segundo mensaje lo veréis mucho: casi siempre es un nombre **mal escrito** o una **carpeta equivocada**. Remedio: `dir`.',
    },
    {
      titulo: 'copy: hacer una copia',
      cuerpo: [
        piezas(['copy', 'orden', 'Comando', 'Copia'], ['nota.txt', 'ruta', 'Origen', 'Qué copiáis'], ['copia.txt', 'ruta', 'Destino', 'Cómo o dónde']),
        consola(r`$C:\Trabajo>copy nota.txt copia.txt`, '1 archivo(s) copiado(s).', r`$C:\Trabajo>copy nota.txt Backup`, '1 archivo(s) copiado(s).'),
        nota('Si el destino es una **carpeta**, la copia conserva el nombre.'),
      ],
      notas: 'Regla para toda la misión: primero el **origen**, después el **destino**.\n\nPregunta: después de copiar, ¿**cuántos ficheros hay**? Dos: el original sigue en su sitio.\n\nSi el destino ya existe, Windows os **pregunta antes de sobrescribir** (Sí/No/Todo).',
    },
    {
      titulo: 'ren: cambiar el nombre',
      cuerpo: [
        consola(r`$C:\Trabajo>ren copia.txt nuevo.txt`, r`$C:\Trabajo>`),
        dos(rotulo('Bien', consola('$>ren nota.txt aviso.txt')), rotulo('Mal: el nombre nuevo no lleva ruta', consola(r`$>ren aviso.txt C:\aviso.txt`, 'La sintaxis del comando no es correcta.'))),
        nota('También renombra carpetas. `rename` es lo mismo que `ren`.'),
      ],
      antes: ['copy nota.txt copia.txt'],
      notas: '`ren` **nunca mueve**: solo cambia el nombre. Por eso el nombre nuevo va **sin ruta**.\n\nSi funciona **no dice nada**; comprobadlo con `dir`.',
    },
    {
      titulo: 'move: llevarlo a otra carpeta',
      cuerpo: [
        consola(r`$C:\Trabajo>move nuevo.txt Archivo`, 'Se han movido         1 archivos.'),
        tarjetas(['copy', 'Quedan dos', 'El original sigue en su sitio.'], ['move', 'Queda uno', 'El original desaparece de donde estaba.']),
        pregunta('Quiero llevar un trabajo al pendrive sin quitarlo del PC. ¿Cuál uso?', '`copy`'),
      ],
      antes: ['copy nota.txt nuevo.txt'],
      notas: 'Es como **arrastrar un fichero** en el Explorador.\n\n**La diferencia** entre `copy` y `move` es la idea más importante de hoy. (Detente aquí.)',
    },
    {
      titulo: 'del: borrar ficheros',
      cuerpo: [
        consola(r`$C:\Trabajo>del Archivo\nuevo.txt`, r`$C:\Trabajo>`),
        tarjetas(['', 'No hay papelera', 'Lo que borráis no se recupera.'], ['', 'Solo ficheros', 'Las carpetas se borran con `rd`.'], ['', 'Acepta rutas', 'No hace falta entrar en la carpeta.']),
        nota('`erase` es lo mismo que `del`.'),
      ],
      antes: [r`copy nota.txt Archivo\nuevo.txt`],
      notas: 'Fijaos en **la ruta**: se borra un fichero de `Archivo` sin salir de `Trabajo`. Todas las órdenes de hoy aceptan rutas.\n\n**Buena costumbre**: antes de `del`, haced un `dir` para estar seguros del nombre.',
    },
  ],
  ordenes: {
    type: 'Muestra lo que hay escrito en un fichero',
    copy: 'Copia: quedan dos',
    ren: 'Cambia el nombre',
    rename: 'Lo mismo que ren',
    move: 'Mueve: queda uno, en su sitio nuevo',
    del: 'Borra ficheros, sin papelera',
    erase: 'Lo mismo que del',
  },
  repaso: [
    ['Queréis leer nota.txt', 'type nota.txt'],
    ['Queréis una copia de nota.txt que se llame b.txt', 'copy nota.txt b.txt'],
    ['Queréis que b.txt pase a llamarse c.txt', 'ren b.txt c.txt'],
    ['Queréis llevar c.txt a la carpeta Archivo', 'move c.txt Archivo'],
    ['Queréis borrar viejo.txt', 'del viejo.txt'],
  ],
};
