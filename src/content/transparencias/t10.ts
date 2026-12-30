import { type Transparencias, consola, dos, nota, piezas, pregunta, r, rotulo, script, tarjetas } from './tipos';

export const t10: Transparencias = {
  mision: 10,
  objetivo: 'Hoy vuestros scripts aprenden a recibir y guardar datos.',
  notasPortada: 'Pregunta para empezar: tengo un script que **saluda a Ana**. ¿Hago otros 29 para el resto de la clase? Hoy, **un solo script para todos**.',
  diapos: [
    {
      titulo: 'Parámetros: lo que va detrás del nombre',
      cuerpo: [
        piezas(['param', 'orden', '%0', 'El propio script'], ['uno', 'texto', '%1', 'Primer parámetro'], ['dos', 'texto', '%2', 'Segundo parámetro']),
        nota('Hay hasta nueve: de `%1` a `%9`. Se separan con **espacios**.'),
        pregunta('¿Qué hay en %1 si escribo: param "Ana López"?', 'Todo junto: las comillas hacen de los dos nombres **un solo parámetro**.'),
      ],
      notas: '**Ya los habéis usado**: en `copy nota.txt copia.txt`, los dos ficheros son **parámetros** de `copy`.\n\nHoy haréis que vuestros propios scripts también los reciban.',
    },
    {
      titulo: 'Un script, muchos resultados',
      cuerpo: [
        dos(script('param.bat', '@echo off', 'echo Primero: %1', 'echo Segundo: %2', 'echo Me llamo %0'), consola(r`$C:\Fabrica>param uno dos`, 'Primero: uno', 'Segundo: dos', 'Me llamo param', r`$C:\Fabrica>param Zion`, 'Primero: Zion', 'Segundo:', 'Me llamo param')),
        nota('Si falta un parámetro, se queda **vacío**. No da error.'),
      ],
      notas: 'Antes del segundo clic, pregunta: con un solo dato, ¿**qué saldrá en «Segundo»**?\n\nCMD cambia `%1` por el dato **antes de ejecutar** la línea.',
    },
    {
      titulo: 'Variables: cajas con nombre',
      cuerpo: [
        piezas(['set', 'orden', 'Comando', 'Guarda'], ['jefe', 'texto', 'Nombre', 'La etiqueta de la caja'], ['=', 'texto', 'Igual', 'Sin espacios'], ['Morfeo', 'texto', 'Valor', 'Lo que hay dentro']),
        consola(r`$C:\Fabrica>set jefe=Morfeo`, r`$C:\Fabrica>echo El jefe es %jefe%`, 'El jefe es Morfeo', r`$C:\Fabrica>echo El jefe es jefe`, 'El jefe es jefe'),
      ],
      notas: 'Con `set` **guardáis**; con los `%` a los lados, **usáis lo guardado**. Sin los `%` es una palabra cualquiera, como se ve en la última orden.\n\nError típico: `set jefe = Morfeo`. **Los espacios cuentan** y crean una variable que se llama «jefe ».',
    },
    {
      titulo: 'set /p: preguntar al usuario',
      cuerpo: [
        consola(r`$C:\Fabrica>set /p nombre=Como te llamas?` + ' ', 'Como te llamas? «Neo»', r`$C:\Fabrica>echo Hola, %nombre%`, 'Hola, Neo'),
        pregunta('En set /p, ¿qué es lo que va detrás del igual?', 'La **pregunta** que se enseña, no el valor. El valor lo escribe el usuario.'),
      ],
      notas: 'Dejad **un espacio al final** de la pregunta para que la respuesta no salga pegada.\n\nEl script **se queda esperando** hasta que alguien escribe y pulsa Enter.',
    },
    {
      titulo: '¿Parámetro, variable o pregunta?',
      cuerpo: [
        tarjetas(['%1', 'Parámetro', 'El dato se da al lanzar el script.'], ['set', 'Variable', 'El dato lo pone el propio script.'], ['set /p', 'Pregunta', 'El dato se pide mientras funciona.']),
        rotulo('Los tres juntos', script('alta.bat', '@echo off', 'set zona=Zion', 'set /p turno=Turno: ', 'echo %1 trabaja en %zona%, turno %turno%')),
      ],
      notas: 'Repasa el script línea a línea y pregunta: ¿**de dónde sale cada dato**? `%1` de quien lo lanza, `zona` del propio script y `turno` de quien contesta.',
    },
  ],
  ordenes: {
    '%0': 'El nombre del propio script',
    '%1 … %9': 'Los datos que escribís detrás',
    set: 'Guarda un dato en una variable',
    '%variable%': 'Usa lo que guarda la variable',
    'set /p': 'Pregunta y guarda la respuesta',
  },
  repaso: [
    ['Usar el primer dato que recibe el script', '%1'],
    ['Usar el nombre del propio script', '%0'],
    ['Guardar Zion en la variable ciudad', 'set ciudad=Zion'],
    ['Escribir lo que hay en ciudad', 'echo %ciudad%'],
    ['Preguntar la edad y guardarla', 'set /p edad=Edad: '],
  ],
};
