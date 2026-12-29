import { type Transparencias, consola, dos, nota, piezas, pregunta, r, rotulo, tarjetas } from './tipos';

export const t08: Transparencias = {
  mision: 8,
  objetivo: 'Hoy aprendéis a guardar, ordenar y filtrar lo que responde Windows.',
  notasPortada: 'Pregunta para empezar: si una orden escribe **300 líneas** y solo os interesa una, ¿qué hacéis? Hoy decidiréis **a dónde va la salida**: a un fichero, a otra orden o a la basura.',
  diapos: [
    {
      titulo: 'echo escribe, > lo guarda',
      cuerpo: [
        dos(
          rotulo('A la pantalla', consola(r`$C:\Datos>echo Hola`, 'Hola')),
          rotulo('A un fichero', consola(r`$C:\Datos>echo Hola > saludo.txt`, r`$C:\Datos>type saludo.txt`, 'Hola')),
        ),
        nota('Vale con cualquier orden que escriba algo: `dir > listado.txt`'),
      ],
      notas: '`echo` repite lo que le pongáis detrás. Parece inútil, pero es **la base de los scripts**.\n\nPregunta tras `echo Hola > saludo.txt`: no ha salido nada, ¿**dónde está el Hola**?',
    },
    {
      titulo: 'Uno borra, dos añaden',
      cuerpo: [
        consola(r`$>echo Uno > lista.txt`, r`$>echo Dos >> lista.txt`, r`$>type lista.txt`, 'Uno', 'Dos', r`$>echo Tres > lista.txt`, r`$>type lista.txt`, 'Tres'),
        tarjetas(['>', 'Empieza de cero', 'Lo que había se pierde.'], ['>>', 'Añade al final', 'Lo que había se queda.']),
      ],
      notas: 'Antes del último clic, pregunta: ¿**qué hay ahora en lista.txt**? (Muchos dirán que tres líneas.)\n\nEs el error más caro de la misión: un solo `>` de menos **borra el fichero**.',
    },
    {
      titulo: 'Leer de un fichero: <, sort y more',
      cuerpo: [
        dos(
          consola(r`$>sort < nombres.txt`, 'Cypher', 'Dozer', 'Link', '…'),
          consola(r`$>more largo.txt`, 'Línea 1 del registro del sistema', '…', '-- Más --'),
        ),
        tarjetas(['<', 'La orden lee del fichero'], ['sort', 'Ordena de la A a la Z'], ['more', 'Muestra por páginas', 'Espacio: sigue. q: sale.']),
      ],
      notas: 'La flecha apunta **hacia donde va la información**: `>` hacia el fichero, `<` hacia la orden.\n\n`sort` **no cambia el fichero**: solo enseña las líneas ordenadas.',
    },
    {
      titulo: 'find: buscar un texto',
      cuerpo: [
        consola(r`$C:\Datos>find /i "madrid" agenda.txt`, '', '---------- AGENDA.TXT', 'Niobe - Madrid - 600111222', 'Seraph - madrid - 600555666', 'Switch - Madrid - 600999000'),
        tarjetas(['"madrid"', 'El texto, entre comillas'], ['/i', 'Da igual mayúscula o minúscula']),
        pregunta('Sin /i, ¿qué línea se pierde?', 'Depende de cómo lo escribáis: con `"Madrid"` se pierde la de Seraph.'),
      ],
      notas: 'es el **Ctrl+F** de la consola: enseña solo las líneas que contienen el texto.\n\n**Las comillas** son obligatorias en `find`.',
    },
    {
      titulo: 'La tubería: |',
      cuerpo: [
        piezas(['systeminfo', 'orden', 'Primera orden', 'Escribe un informe largo'], ['|', 'texto', 'Tubería', 'Lo pasa'], ['find "Windows"', 'orden', 'Segunda orden', 'Se queda con lo que importa']),
        consola(r`$C:\Datos>systeminfo | find "Windows"`, 'Nombre del sistema operativo:              Microsoft Windows 11 Pro', r`Directorio de Windows:                     C:\WINDOWS`),
        nota('En el teclado: **AltGr + 1**.'),
      ],
      notas: 'Una orden genera la información y la otra la filtra. Es como una **cadena de montaje**.\n\n`systeminfo` es el **informe del equipo**: sistema, memoria, procesador. En un PC de verdad tarda unos segundos.',
    },
    {
      titulo: 'nul: la papelera de la consola',
      cuerpo: [
        dos(rotulo('Con mensaje', consola(r`$>copy nombres.txt b.txt`, '1 archivo(s) copiado(s).')), rotulo('En silencio', consola(r`$>copy nombres.txt c.txt > nul`, '$>'))),
        nota('La copia se hace igual. Lo que se tira es **el mensaje**.'),
      ],
      notas: 'Lo usaréis mucho en los scripts, para que no salgan **mensajes que nadie necesita**.\n\nPregunta: ¿**se ha copiado el fichero** en el segundo caso?',
    },
  ],
  ordenes: {
    '>': 'Guarda la salida en un fichero, desde cero',
    '>>': 'La añade al final del fichero',
    '<': 'La orden lee de un fichero',
    '|': 'Pasa la salida a otra orden',
    echo: 'Escribe un texto',
    nul: 'Tira la salida a la basura',
    more: 'Muestra el texto por páginas',
    sort: 'Ordena las líneas',
    find: 'Busca un texto en un fichero',
    systeminfo: 'Informe completo del equipo',
  },
  repaso: [
    ['Guardar el listado de dir en lista.txt', 'dir > lista.txt'],
    ['Añadir la palabra Fin a lista.txt', 'echo Fin >> lista.txt'],
    ['Ver nombres.txt por orden alfabético', 'sort < nombres.txt'],
    ['Leer largo.txt página a página', 'more largo.txt'],
    ['Ver las líneas de agenda.txt con Link', 'find "Link" agenda.txt'],
    ['Pasar la salida de una orden a otra', '|'],
  ],
};
