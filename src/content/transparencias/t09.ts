import { type Transparencias, consola, dos, nota, pregunta, r, rotulo, script, tarjetas } from './tipos';

export const t09: Transparencias = {
  mision: 9,
  objetivo: 'Hoy escribís vuestro primer programa: un fichero .bat.',
  notasPortada: 'Pregunta para empezar: ¿y si tenéis que escribir **las mismas diez órdenes** todos los días? A partir de hoy las escribiréis **una vez** y las lanzaréis con una palabra.\n\nHasta ahora usabais la consola; desde hoy, **programáis**.',
  diapos: [
    {
      titulo: 'Un script es una lista de órdenes',
      cuerpo: [
        dos(rotulo('Lo escribís una vez', script('saludo.bat', '@echo off', 'echo Hola, operador', 'echo Bienvenido a la nave')), rotulo('Lo lanzáis con su nombre', consola(r`$C:\Scripts>saludo`, 'Hola, operador', 'Bienvenido a la nave'))),
        nota('Es un fichero de texto normal que acaba en `.bat`. CMD hace las órdenes **de arriba abajo**.'),
      ],
      notas: 'Es como **una receta**: pasos en orden, uno por línea.\n\nPara lanzarlo os basta **el nombre**, sin `.bat`.',
    },
    {
      titulo: 'copy con: la forma rápida',
      cuerpo: [
        consola(r`$C:\Scripts>copy con hola.bat`, '«echo Hola Matrix»', '«^Z»', '1 archivo(s) copiado(s).', r`$C:\Scripts>hola`, '', r`C:\Scripts>echo Hola Matrix`, 'Hola Matrix'),
        tarjetas(['Ctrl+Z', 'Terminar', 'Y después, Enter.'], ['con', 'Es la consola', 'Copia lo que tecleáis.']),
      ],
      notas: 'Aviso: con `copy con` no podéis volver a una línea ya escrita. Si os equivocáis, **empezáis de nuevo**.\n\nPregunta: al ejecutarlo **salen dos líneas**, ¿por qué? Primero enseña la orden y luego el resultado. Lo arreglamos en la siguiente.',
    },
    {
      titulo: 'notepad y @echo off',
      cuerpo: [
        dos(rotulo('Se edita con notepad hola.bat', script('hola.bat', '@echo off', 'echo Hola Matrix')), rotulo('Ahora sale limpio', consola(r`$C:\Scripts>hola`, 'Hola Matrix'))),
        tarjetas(['@echo off', 'Primera línea del script', 'Oculta las órdenes.'], ['Ctrl+S', 'Guarda'], ['Esc', 'Cierra el editor', 'En Windows, la X.']),
      ],
      notas: '`echo off` **apaga el eco**; la `@` oculta esa misma línea.\n\nRegla para el resto del curso: **todos vuestros scripts** empiezan por `@echo off`.\n\nError típico: **olvidar guardar** antes de probar.',
    },
    {
      titulo: 'Las piezas de un script',
      cuerpo: [
        dos(
          script('piezas.bat', '@echo off', 'rem Autor: Neo', ':: Esto tampoco se ejecuta', 'echo Primera parte', 'echo.', 'echo Segunda parte', 'pause'),
          consola(r`$C:\Scripts>piezas`, 'Primera parte', '', 'Segunda parte', 'Presione una tecla para continuar . . .'),
        ),
        tarjetas(['rem  ::', 'Comentario', 'Para quien lea el script.'], ['echo.', 'Línea en blanco', 'Con el punto pegado.'], ['pause', 'Espera una tecla', 'Da tiempo a leer.']),
      ],
      notas: 'Pregunta antes del clic: ¿**cuántas líneas van a salir** en pantalla?\n\nLos comentarios no se ven al ejecutar: **son notas** para vosotros o para un compañero.',
    },
    {
      titulo: 'Parar y terminar',
      cuerpo: [
        consola(r`$C:\Scripts>pausa`, 'Este script se para en el pause. Pulsa Ctrl+C.', 'Presione una tecla para continuar . . . «^C»', '¿Desea terminar el trabajo por lotes (S/N)? «S»'),
        tarjetas(['Ctrl+C', 'Lo paráis vosotros', 'Si se queda colgado.'], ['exit /b', 'Termina el script', 'La consola sigue abierta.'], ['exit', 'Cierra la ventana', 'La consola entera.']),
      ],
      notas: 'Ctrl+C es vuestro **salvavidas**: recordadlo cuando lleguen los bucles.\n\nDentro de un `.bat`, `exit` a secas cerraría **la ventana entera**; por eso se usa `exit /b`.',
    },
    {
      titulo: 'Si hay dos con el mismo nombre',
      cuerpo: [
        consola(r`$C:\Scripts>programa`, 'Soy programa.exe: he ganado por PATHEXT.', r`$C:\Scripts>programa.bat`, 'Soy programa.bat: me has llamado con la extensión.'),
        tarjetas(['.COM', '1.º'], ['.EXE', '2.º'], ['.BAT', '3.º'], ['.CMD', '4.º']),
        pregunta('Llamo a mi script ping.bat. ¿Qué pasa si escribo ping?', 'Puede que se ejecute **otro programa**. No uséis nombres que ya existan.'),
      ],
      notas: 'Windows busca **en ese orden**; la lista está en la variable `PATHEXT`.\n\nConsejo: poned **nombres propios** a los scripts (`copia_trabajos.bat`, mejor que `copy.bat`).',
    },
  ],
  ordenes: {
    'copy con': 'Crea un fichero con lo que tecleas',
    notepad: 'Abre el editor de texto',
    '.bat': 'La extensión de los scripts',
    '@echo off': 'No enseña las órdenes al ejecutar',
    rem: 'Comentario',
    '::': 'Otra forma de comentario',
    'echo.': 'Línea en blanco',
    pause: 'Espera a que pulses una tecla',
    exit: 'Cierra; con /b, solo el script',
    'Ctrl+C': 'Interrumpe el script',
  },
  repaso: [
    ['Crear o corregir hola.bat en el editor', 'notepad hola.bat'],
    ['Que no se vean las órdenes', '@echo off'],
    ['Dejar una nota para quien lea el script', 'rem'],
    ['Dejar una línea en blanco en pantalla', 'echo.'],
    ['Que dé tiempo a leer antes de seguir', 'pause'],
    ['Parar un script que no acaba', 'Ctrl+C'],
  ],
};
