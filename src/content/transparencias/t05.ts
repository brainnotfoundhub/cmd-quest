import { type Transparencias, consola, dos, nota, pregunta, r, rotulo, tarjetas } from './tipos';

export const t05: Transparencias = {
  mision: 5,
  objetivo: 'Hoy aprendéis a trabajar con muchos ficheros a la vez.',
  notasPortada: 'Pregunta para empezar: tenéis **300 fotos** en Descargas y hay que moverlas. ¿Una a una? Hoy lo haréis con **una sola orden**.',
  diapos: [
    {
      titulo: 'Dos comodines',
      cuerpo: [
        tarjetas(['*', 'Cualquier cosa', 'Cero, uno o muchos caracteres.'], ['?', 'Un solo carácter', 'Ni más, ni menos.']),
        tarjetas(['*.txt', 'Los que acaban en .txt'], ['foto*', 'Los que empiezan por foto'], ['*.*', 'Todos']),
      ],
      notas: 'No son órdenes: son símbolos que se ponen **dentro del nombre** del fichero, y valen con casi todas las órdenes que ya conocéis.\n\nSon como **la carta comodín** de una baraja: vale por cualquier otra.',
    },
    {
      titulo: 'El asterisco: *',
      cuerpo: [
        dos(
          rotulo('Todo lo que hay', consola('$>dir /b', '…', 'foto1.jpg', '…', 'leeme.txt', 'log01.txt', 'log02.txt', 'log123.txt', '…')),
          rotulo('Solo los .txt', consola('$>dir /b *.txt', 'leeme.txt', 'log01.txt', 'log02.txt', 'log123.txt')),
        ),
        nota('`dir /b` enseña solo los nombres, sin fechas ni tamaños.'),
      ],
      notas: 'Pregunta antes del clic de la derecha: ¿**qué ficheros van a salir**?\n\n**Truco** para no equivocaros: primero `dir` con el patrón y, si sale lo que queréis, la orden de verdad.',
    },
    {
      titulo: 'La interrogación: ?',
      cuerpo: [
        dos(
          rotulo('Un carácter', consola('$>dir /b foto?.jpg', 'foto1.jpg', 'foto2.jpg')),
          rotulo('Cualquier cosa', consola('$>dir /b foto*.jpg', 'foto1.jpg', 'foto10.jpg', 'foto2.jpg')),
        ),
        pregunta('¿Por qué no sale foto10.jpg a la izquierda?', 'Porque **10** son dos caracteres y `?` vale por uno.'),
      ],
      notas: 'Es lo que **más se falla** en los retos: dedícale un momento.\n\nPregunta: ¿qué ocupa **el hueco** del `?` en cada fichero? Decidlo en voz alta.',
    },
    {
      titulo: 'Una orden, muchos ficheros',
      cuerpo: [
        consola(r`$C:\Galeria>copy *.jpg Fotos`, 'foto1.jpg', 'foto10.jpg', 'foto2.jpg', '3 archivo(s) copiado(s).', r`$C:\Galeria>ren *.tmp *.old`, r`$C:\Galeria>dir /b *.old`, 'a.old', 'b.old', 'cache.old'),
        nota('En `ren`, el `*` del nombre nuevo significa **«déjalo como estaba»**.'),
      ],
      notas: 'Con tres fotos o con tres mil, **la orden es la misma**.\n\nFunciona igual con `move` y con `del`. `ren *.tmp *.old` cambia **solo la extensión**.',
    },
    {
      titulo: 'Cuidado con del *.*',
      cuerpo: [
        consola(r`$C:\Galeria>del *.*`, r`C:\Galeria\*, ¿Está seguro (S/N)? «N»`),
        tarjetas(['1', 'Mirad', '`dir` con el patrón.'], ['2', 'Comprobad', '¿Salen solo los que queréis?'], ['3', 'Borrad', '`del` con el mismo patrón.']),
      ],
      notas: '`*.*` son **todos** los ficheros de la carpeta, y **no hay papelera**.\n\nWindows solo os pregunta cuando vais a borrarlo todo; con `del *.txt` borra **sin avisar**.',
    },
  ],
  tituloOrdenes: 'Los comodines de esta misión',
  ordenes: { '*': 'Cualquier cosa: cero o más caracteres', '?': 'Un solo carácter' },
  repaso: [
    ['Ver todos los ficheros .doc', 'dir *.doc'],
    ['Ver foto1 y foto2, pero no foto10', 'dir foto?.jpg'],
    ['Copiar todas las fotos .jpg a Fotos', 'copy *.jpg Fotos'],
    ['Mover todos los .doc a Docs', 'move *.doc Docs'],
    ['Pasar todos los .tmp a .old', 'ren *.tmp *.old'],
    ['Borrar todos los .old', 'del *.old'],
  ],
};
