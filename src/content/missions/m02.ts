import { type MissionDef, r } from './types';

// Misión 2 · Orientación (GDD 11.3)
export const m02: MissionDef = {
  id: 'm02',
  numero: 2,
  titulo: 'Orientación',
  introduccion: 'Ahora conoces el idioma. Hay que aprender a moverse por el mapa.',
  comandosNuevos: ['dir', 'cd', 'chdir', 'cd /d', 'D:', 'E:'],
  cwdInicial: 'C:\\Users\\Alumno',
  baseFs: {
    C: {
      Users: {
        Alumno: {
          Documents: {
            'Apuntes de clase': { 'tema1.txt': 'Tema 1: la consola de Windows.' },
            'horario.txt': 'Lunes: Sistemas operativos\nMartes: Redes',
          },
          Pictures: { 'gato.jpg': 'JPG' },
          Desktop: {},
          'notas.txt': 'Recuerda: dir para mirar, cd para moverte.',
        },
      },
      Matrix: {
        Nivel1: {
          Nivel2: {
            Tesoro: { 'mapa.txt': 'Has encontrado el mapa. Bien hecho.', 'llave.txt': 'Llave de Zion' },
          },
          'pista.txt': 'Sigue bajando.',
        },
      },
    },
    D: { Datos: { Fotos: { 'playa.jpg': 'JPG', 'monte.jpg': 'JPG' }, 'lista.txt': 'Datos varios' } },
    E: { Musica: {}, Trabajos: { 'practica1.txt': 'Práctica 1' } },
  },
  tutorial: [
    {
      id: 'm02-t0a',
      titulo: 'Qué es una ruta',
      informativo: true,
      texto:
        'Para moverte por el disco necesitas **rutas**. Una ruta (en inglés, **path**) es la dirección de un fichero o de una carpeta: la unidad, las carpetas separadas por `\\` y, al final, el fichero.\n\n```\nC:\\Users\\Alumno\\Documents\\horario.txt\n```\nSe lee de izquierda a derecha: en la unidad `C:`, carpeta `Users`, dentro `Alumno`, dentro `Documents` y, ahí, el fichero `horario.txt`.\n\nSi algún nombre tiene espacios, escribe la ruta entre comillas para que CMD no la confunda con dos rutas:\n\n```\n"C:\\Mis datos\\notas.txt"\n```',
    },
    {
      id: 'm02-t0b',
      titulo: 'Absoluta y relativa',
      informativo: true,
      texto:
        'Hay dos formas de escribir una ruta:\n\n**Ruta absoluta**: empieza por la unidad (`C:\\`). Es la dirección completa y funciona estés donde estés.\n\n**Ruta relativa**: no empieza por la unidad y se cuenta desde la carpeta en la que estás, la que dice el prompt.\n\nAhora estás en `C:\\Users\\Alumno`, así que estas dos rutas llevan al mismo fichero:\n\n```\nDocuments\\horario.txt\nC:\\Users\\Alumno\\Documents\\horario.txt\n```\nLa primera es relativa (más corta, pero solo vale desde aquí) y la segunda absoluta (vale desde cualquier carpeta).',
    },
    {
      id: 'm02-t0c',
      titulo: 'Atajos . y ..',
      informativo: true,
      texto:
        'Dos atajos que puedes usar dentro de cualquier ruta:\n\n`.` (un punto) es **la carpeta en la que estás**.\n`..` (dos puntos) es **la carpeta de arriba**, la que contiene a la actual.\n\nEjemplos, si estás en `C:\\Users\\Alumno\\Documents`:\n\n```\n.           = C:\\Users\\Alumno\\Documents\n..          = C:\\Users\\Alumno\n..\\Pictures = C:\\Users\\Alumno\\Pictures\n..\\..       = C:\\Users\n```\nAsí, `cd ..` sube una carpeta y `cd ..\\..` sube dos. Lo practicas en los pasos siguientes con `dir` y `cd`.',
    },
    {
      id: 'm02-t1',
      texto:
        '`dir` te enseña qué hay en la carpeta en la que estás, como abrirla en el Explorador. Úsalo siempre que no sepas qué ficheros tienes o cómo se llaman exactamente. Fíjate en las columnas: fecha, hora, `<DIR>` si es una carpeta o el tamaño en bytes si es un fichero, y el nombre. Escribe `dir`.',
      explicacion:
        'Cada línea es una cosa que hay en `C:\\Users\\Alumno`. Las que llevan `<DIR>` son **carpetas** (`Desktop`, `Documents`, `Pictures`) y la que lleva un número es un **fichero** (`notas.txt`, de 42 bytes). `.` y `..` son los atajos que ya conoces: esta carpeta y la de arriba. Abajo tienes el resumen: cuántos ficheros, cuánto ocupan y cuánto espacio libre queda en el disco.',
      comandoSugerido: 'dir',
      validador: { t: 'ran', patron: r`^dir$`, flags: 'i' },
    },
    {
      id: 'm02-t2',
      texto:
        '`cd` (*change directory*) te **mueve** a otra carpeta, como hacer doble clic en ella en el Explorador. Es importante porque lo que hagas después ocurrirá en la carpeta en la que estés. Entra en `Documents` con `cd Documents`. Fíjate en cómo cambia el prompt. Después vuelve atrás con `cd ..` (`..` es siempre la carpeta de arriba).',
      explicacion:
        'Con `cd Documents` el prompt pasó a `C:\\Users\\Alumno\\Documents>`: el prompt siempre te dice dónde estás. Con `cd ..` subiste un nivel y volviste a `C:\\Users\\Alumno>`. Si `cd` funciona, no escribe nada: la única pista de que te has movido es el prompt.',
      comandoSugerido: 'cd Documents',
      solucion: { comandos: ["cd Documents", "cd .."] },
      validador: {
        t: 'seq',
        items: [
          { nombre: 'Entrar en Documents', t: 'cwd', ruta: 'C:\\Users\\Alumno\\Documents' },
          { nombre: 'Volver atrás', t: 'cwd', ruta: 'C:\\Users\\Alumno' },
        ],
      },
    },
    {
      id: 'm02-t3',
      texto:
        'Una **ruta relativa** parte de donde estás (`cd Documents`). Una **ruta absoluta** empieza en la raíz de la unidad (`cd \\Matrix`). `cd \\` te lleva a la raíz. Prueba `cd \\` y luego `cd \\Users\\Alumno` para volver.',
      explicacion:
        '`cd \\` te llevó a la **raíz** de la unidad, `C:\\`, la carpeta de más arriba. Para volver, `\\Users\\Alumno` es una ruta **absoluta**: empieza por `\\` y funciona estés donde estés. Una ruta relativa, como `Documents`, solo funciona si esa carpeta está dentro de la carpeta actual.',
      comandoSugerido: 'cd \\',
      solucion: { comandos: ["cd \\", "cd Users\\Alumno"] },
      validador: {
        t: 'seq',
        items: [
          { nombre: 'Ir a la raíz', t: 'cwd', ruta: 'C:\\' },
          { nombre: 'Volver a C:\\Users\\Alumno', t: 'cwd', ruta: 'C:\\Users\\Alumno' },
        ],
      },
    },
    {
      id: 'm02-t4',
      texto:
        'Cada unidad es un disco: `C:` sistema, `D:` datos, `E:` pendrive. Cambias de unidad cuando quieres trabajar en otro disco, por ejemplo en un pendrive. Para hacerlo escribe su letra y dos puntos: `D:`. Ojo: `cd D:\\Datos` **no** te cambia de unidad. Para cambiar de unidad y de carpeta a la vez usa `cd /d D:\\Datos`. Escríbelo.',
      explicacion:
        'El prompt ahora empieza por `D:\\Datos>`: has cambiado de **unidad** y de carpeta con una sola orden. Sin `/d`, `cd D:\\Datos` habría cambiado la carpeta «guardada» de D:, pero tú seguirías en C:. Recuerda: cada unidad recuerda su propia carpeta actual.',
      comandoSugerido: 'cd /d D:\\Datos',
      validador: { t: 'cwd', ruta: 'D:\\Datos' },
    },
    {
      id: 'm02-t5',
      texto:
        'Si un nombre tiene espacios, ponlo entre comillas: `cd /d "C:\\Users\\Alumno\\Documents\\Apuntes de clase"`. CMD a veces lo acepta sin comillas, pero con comillas nunca falla.',
      explicacion:
        'Has llegado a `Apuntes de clase`, una carpeta con **espacios** en el nombre. Las comillas le dicen a CMD que todo lo que va entre ellas es una sola ruta; sin ellas, en muchas órdenes el espacio partiría la ruta en dos trozos. Acostúmbrate a usarlas siempre que un nombre lleve espacios.',
      comandoSugerido: 'cd /d "C:\\Users\\Alumno\\Documents\\Apuntes de clase"',
      validador: { t: 'cwd', ruta: 'C:\\Users\\Alumno\\Documents\\Apuntes de clase' },
    },
  ],
  retos: [
    {
      id: 'm02-r1',
      titulo: 'Primer paso',
      enunciado: 'Entra en la carpeta `Documents` usando una **ruta relativa**.',
      cwd: 'C:\\Users\\Alumno',
      validador: {
        t: 'all',
        items: [
          { nombre: 'Estar en Documents', t: 'cwd', ruta: 'C:\\Users\\Alumno\\Documents' },
          { nombre: 'Con una ruta relativa', t: 'ran', patron: r`^(cd|chdir)\s+"?(\.\\)?documents\\?"?$`, flags: 'i' },
        ],
      },
      pista1: 'Una ruta relativa no empieza por `\\` ni por la letra de la unidad: solo el nombre de la carpeta.',
      pista2: 'Escribe `cd` seguido del nombre de la carpeta: `cd Documents`.',
      solucion: { comandos: ['cd Documents'] },
    },
    {
      id: 'm02-r2',
      titulo: 'Salto de unidad',
      enunciado: 'Ve a `D:\\Datos\\Fotos` con **una sola orden**.',
      cwd: 'C:\\Users\\Alumno',
      validador: {
        t: 'all',
        items: [
          { nombre: 'Estar en D:\\Datos\\Fotos', t: 'cwd', ruta: 'D:\\Datos\\Fotos' },
          { nombre: 'Con una sola orden', t: 'ran', patron: r`^(cd|chdir)\s+/d\s+"?d:\\datos\\fotos\\?"?$`, flags: 'i' },
        ],
      },
      pista1: 'Para cambiar de unidad **y** de carpeta a la vez, `cd` necesita un modificador.',
      pista2: 'El modificador es `/d`: `cd /d D:\\...` con la ruta completa.',
      solucion: { comandos: ['cd /d D:\\Datos\\Fotos'] },
    },
    {
      id: 'm02-r3',
      titulo: 'Subir escaleras',
      enunciado: 'Estás en `C:\\Matrix\\Nivel1\\Nivel2\\Tesoro`. Sube **dos niveles** con una sola orden.',
      cwd: 'C:\\Matrix\\Nivel1\\Nivel2\\Tesoro',
      validador: {
        t: 'all',
        items: [
          { nombre: 'Subir dos niveles', t: 'cwd', ruta: 'C:\\Matrix\\Nivel1' },
          { nombre: 'Con una sola orden', t: 'ran', patron: r`^(cd|chdir)\s*\.\.\\\.\.\\?$`, flags: 'i' },
        ],
      },
      pista1: '`..` es la carpeta de arriba. Puedes encadenar varios `..` separados por `\\`.',
      pista2: 'Escribe `cd ..\\..`',
      solucion: { comandos: ['cd ..\\..'] },
    },
    {
      id: 'm02-r4',
      titulo: 'El pendrive',
      enunciado: 'Cambia a la unidad del pendrive, `E:`.',
      cwd: 'C:\\Users\\Alumno',
      validador: { t: 'cwd', ruta: 'E:\\' },
      pista1: 'Para cambiar de unidad no hace falta `cd`: basta con la letra.',
      pista2: 'Escribe `E:` y pulsa Enter.',
      solucion: { comandos: ['E:'] },
    },
    {
      id: 'm02-r6',
      titulo: 'Ronda por los discos',
      enunciado:
        'Trinity necesita saber qué hay en los otros discos. En este orden:\n1. Entra en `D:\\Datos` y lista su contenido.\n2. Entra en `E:\\Trabajos` y lista su contenido.\n3. Vuelve a tu carpeta, `C:\\Users\\Alumno`.',
      validador: {
        t: 'seq',
        items: [
          { nombre: 'Entrar en Datos', t: 'cwd', ruta: 'D:\\Datos' },
          { nombre: 'Listar Datos', t: 'out', contiene: 'lista.txt', ambito: 'cualquiera' },
          { nombre: 'Entrar en Trabajos', t: 'cwd', ruta: 'E:\\Trabajos' },
          { nombre: 'Listar Trabajos', t: 'out', contiene: 'practica1.txt', ambito: 'cualquiera' },
          { nombre: 'Volver a tu carpeta', t: 'cwd', ruta: 'C:\\Users\\Alumno' },
        ],
      },
      pista1: 'Para cambiar de unidad y de carpeta a la vez, `cd` necesita una opción. Cuando estés dentro, mira qué hay.',
      pista2: '`cd /d D:\\Datos`, `dir`, `cd /d E:\\Trabajos`, `dir` y `cd /d C:\\Users\\Alumno`.',
      solucion: { comandos: ['cd /d D:\\Datos', 'dir', 'cd /d E:\\Trabajos', 'dir', 'cd /d C:\\Users\\Alumno'] },
    },
    {
      id: 'm02-r7',
      titulo: 'El aviso perdido',
      explorar: true,
      enunciado:
        'El fichero `aviso_zion.txt` está en alguna carpeta dentro de `D:\\Datos\\Mensajes`, pero nadie recuerda en cuál. Encuéntralo y termina **dentro de la carpeta** en la que está.',
      setup: {
        D: {
          Datos: {
            Mensajes: {
              Enero: { 'saludo.txt': 'Feliz año desde Zion.' },
              Febrero: { Urgente: { 'aviso_zion.txt': 'Reunión urgente en Zion.' } },
              Marzo: {},
            },
          },
        },
      },
      validador: {
        t: 'all',
        items: [
          { nombre: 'Ver el aviso en un listado', t: 'out', contiene: 'aviso_zion.txt', ambito: 'cualquiera' },
          { nombre: 'Terminar en su carpeta', t: 'cwd', ruta: 'D:\\Datos\\Mensajes\\Febrero\\Urgente', ambito: 'ultimo' },
        ],
      },
      pista1: 'Ve a `Mensajes` y lista cada carpeta. Fíjate en los `<DIR>`: dentro de una carpeta puede haber otra.',
      pista2: 'Está en `Febrero`, dentro de `Urgente`: `cd /d D:\\Datos\\Mensajes\\Febrero\\Urgente` y después `dir`.',
      solucion: { comandos: ['D:', 'cd Datos\\Mensajes', 'dir', 'dir Febrero', 'cd Febrero\\Urgente', 'dir'] },
    },
    {
      id: 'm02-r8',
      titulo: 'Perdido en la Matrix',
      enunciado:
        'El prompt solo dice `Neo>` y no sabes dónde estás. En este orden:\n1. Restaura el prompt normal para ver tu carpeta.\n2. Con **una sola orden** y una **ruta relativa**, llega a `C:\\Matrix\\Nivel1\\Almacen`.\n3. Lista lo que hay y muestra la hora.',
      cwd: 'C:\\Matrix\\Nivel1\\Nivel2\\Tesoro',
      promptInicial: 'Neo$G',
      setup: { C: { Matrix: { Nivel1: { Almacen: { 'cuerda.txt': 'Cuerda de 20 metros' } } } } },
      validador: {
        t: 'seq',
        items: [
          { nombre: 'Prompt normal', t: 'prompt', igual: '$P$G' },
          {
            nombre: 'Llegar a Almacen con una orden',
            t: 'all',
            items: [
              { t: 'ran', patron: r`^(cd|chdir)\s*"?\.\.\\\.\.\\(\.\.\\Nivel1\\)?Almacen\\?"?$`, flags: 'i' },
              { t: 'cwd', ruta: 'C:\\Matrix\\Nivel1\\Almacen' },
            ],
          },
          { nombre: 'Listar lo que hay', t: 'out', contiene: 'cuerda.txt', ambito: 'cualquiera' },
          { nombre: 'Hora en pantalla', t: 'ran', patron: r`^time\s*/t$`, flags: 'i' },
        ],
      },
      pista1: 'Estás dos niveles por debajo de `Nivel1`. En una misma ruta puedes subir con `..` y seguir hacia otra carpeta.',
      pista2: '`prompt $P$G`, `cd ..\\..\\Almacen`, `dir` y `time /t`.',
      solucion: { comandos: ['prompt', 'cd ..\\..\\Almacen', 'dir', 'time /t'] },
    },
    {
      id: 'm02-r5',
      titulo: 'Jefe: el tesoro',
      jefe: true,
      enunciado:
        'Estás en el pendrive. Llega a `C:\\Matrix\\Nivel1\\Nivel2\\Tesoro` y, una vez allí, lista su contenido.',
      cwd: 'E:\\',
      validador: {
        t: 'seq',
        items: [
          { nombre: 'Llegar a Tesoro', t: 'cwd', ruta: 'C:\\Matrix\\Nivel1\\Nivel2\\Tesoro' },
          { nombre: 'Listar su contenido', t: 'ran', patron: r`^dir(\s.*)?$`, flags: 'i' },
        ],
      },
      pista1: 'Estás en otra unidad. Primero tienes que volver a `C:` (o usar `cd /d`), luego llegar a la carpeta y después mirar qué hay.',
      pista2: '`cd /d C:\\Matrix\\Nivel1\\Nivel2\\Tesoro` y después `dir`.',
      solucion: { comandos: ['cd /d C:\\Matrix\\Nivel1\\Nivel2\\Tesoro', 'dir'] },
    },
  ],
};
