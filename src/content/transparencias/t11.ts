import { type Transparencias, consola, dos, nota, piezas, r, script, tarjetas } from './tipos';

export const t11: Transparencias = {
  mision: 11,
  objetivo: 'Hoy vuestros scripts aprenden a decidir.',
  notasPortada: 'Pregunta para empezar: si llueve, **cojo el paraguas**; si no, no. ¿Cómo le explicamos eso a un script?\n\nEs la misión con más novedades: **ve despacio**.\n\nPregunta: ¿**qué decisiones así tomáis** en vuestro día a día?',
  diapos: [
    {
      titulo: 'if: solo si se cumple',
      cuerpo: [
        piezas(['if', 'orden', 'Si'], ['exist leeme.txt', 'ruta', 'Condición', 'El fichero existe'], ['echo Esta aqui', 'orden', 'Orden', 'Solo si se cumple']),
        consola(r`$C:\Scripts>if exist leeme.txt echo Esta aqui`, 'Esta aqui', r`$C:\Scripts>if exist nada.txt echo Esta aqui`, r`$C:\Scripts>if not exist nada.txt echo No esta`, 'No esta'),
        nota('`not` le da la vuelta: «si **no** existe».'),
      ],
      notas: 'Leedlo **en voz alta en español**: «si existe leeme punto txt, escribe Está aquí».\n\nEn la segunda orden **no sale nada, ni un error**: la condición no se cumple y ya está.',
    },
    {
      titulo: 'Comparar textos: ==',
      cuerpo: [
        dos(script('vacio.bat', '@echo off', 'if "%1"=="" echo Falta el parametro'), consola(r`$C:\Scripts>vacio`, 'Falta el parametro', r`$C:\Scripts>vacio algo`, r`$C:\Scripts>`)),
        tarjetas(['==', 'Dos iguales', 'Uno solo es para guardar, en `set`.'], ['" "', 'Comillas a los dos lados', 'Así no falla si está vacío.']),
      ],
      notas: 'Dos reglas que evitan casi todos los errores de hoy: **doble igual** y **comillas a los dos lados**.\n\nEste script comprueba que le han dado el dato que necesita. Lo usaréis mucho.',
    },
    {
      titulo: '¿SI es igual que si?',
      cuerpo: [
        consola(r`$C:\Scripts>set r=SI`, r`$C:\Scripts>if "%r%"=="si" echo Coincide`, r`$C:\Scripts>if /i "%r%"=="si" echo Coincide`, 'Coincide'),
        nota('`==` distingue mayúsculas. Con `if /i` **da igual**.'),
      ],
      notas: 'Pregunta tras la segunda orden: ¿**por qué no ha salido nada**?\n\nCuando la respuesta **la escriba una persona**, usad siempre `/i`: nadie sabe si pondrá si, Si o SI.',
    },
    {
      titulo: 'goto: saltar a otra línea',
      cuerpo: [
        dos(script('salta.bat', '@echo off', 'echo Antes', 'goto final', 'echo Esto nunca se ve', ':final', 'echo Despues'), consola(r`$C:\Scripts>salta`, 'Antes', 'Despues')),
        tarjetas(['goto final', 'Salta', 'Sin los dos puntos.'], [':final', 'Etiqueta', 'Con los dos puntos. Marca el sitio.']),
      ],
      notas: 'Antes del clic: seguid el script con el dedo. ¿**Qué va a salir**?\n\nSi el `goto` vuelve hacia arriba, se crea **un bucle que no acaba**: Ctrl+C lo para. Sirve para menús.',
    },
    {
      titulo: '%errorlevel%: ¿ha ido bien?',
      cuerpo: [
        consola(r`$C:\Scripts>find "Hola" leeme.txt > nul`, r`$C:\Scripts>echo %errorlevel%`, '0', r`$C:\Scripts>find "Adios" leeme.txt > nul`, r`$C:\Scripts>echo %errorlevel%`, '1'),
        tarjetas(['0', 'Ha ido bien'], ['1 o más', 'Algo ha fallado']),
        nota('En un script: `if errorlevel 1` significa «si es 1 **o más**».'),
      ],
      notas: 'Cada orden deja una nota al terminar, y aquí **el cero es la buena**.\n\n`find` deja un 1 cuando no encuentra el texto.\n\nTenéis que mirarlo **justo después**: la siguiente orden lo cambia.',
    },
    {
      titulo: 'Decidir en una sola línea',
      cuerpo: [
        tarjetas(['&&', 'Si ha ido bien', 'Hace la siguiente.'], ['||', 'Si ha fallado', 'Hace la siguiente.']),
        consola(r`$>find "Hola" leeme.txt > nul && echo Esta || echo No esta`, 'Esta', r`$>find "Adios" leeme.txt > nul && echo Esta || echo No esta`, 'No esta'),
      ],
      notas: 'Leedlo así: «busca Hola; **si va bien**, escribe Está; **si falla, escribe** No está».\n\n**No confundáis** `|` (tubería, misión 8) con `||` (si falla).',
    },
  ],
  ordenes: {
    'if exist': 'Si existe el fichero',
    'if not': 'Si no se cumple',
    'if ==': 'Si los dos textos son iguales',
    'if /i': 'Compara sin mirar mayúsculas',
    goto: 'Salta a una etiqueta',
    ':etiqueta': 'El sitio al que se salta',
    '%errorlevel%': 'Cómo fue la última orden: 0 es bien',
    'if errorlevel': 'Si el resultado es ese número o más',
    '&&': 'Sigue solo si ha ido bien',
    '||': 'Sigue solo si ha fallado',
  },
  repaso: [
    ['Hacer algo solo si existe notas.txt', 'if exist notas.txt'],
    ['Hacer algo solo si no existe', 'if not exist notas.txt'],
    ['Comprobar que falta el primer parámetro', 'if "%1"==""'],
    ['Comparar sin mirar mayúsculas', 'if /i'],
    ['Saltar a la etiqueta :menu', 'goto menu'],
    ['Saber si la última orden fue bien', 'echo %errorlevel%'],
  ],
};
