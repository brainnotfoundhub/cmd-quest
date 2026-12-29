import { type Transparencias, consola, dos, nota, piezas, pregunta, r, rotulo, tarjetas } from './tipos';

export const t02: Transparencias = {
  mision: 2,
  objetivo: 'Hoy aprendes a moverte por las carpetas y los discos.',
  notasPortada:
    'Pregunta para empezar: cuando buscáis un trabajo en el PC, ¿cómo llegáis hasta él? Doble clic, doble clic, doble clic. Hoy harán ese mismo camino escribiendo.\n\nRepasa en un momento qué dice el prompt: la carpeta en la que estás.',
  diapos: [
    {
      titulo: 'Una ruta es una dirección',
      cuerpo: [
        piezas(
          ['C:', 'ruta', 'Unidad', 'El disco'],
          [r`\Users`, 'ruta', 'Carpeta', 'Dentro de C:'],
          [r`\Alumno`, 'ruta', 'Carpeta', 'Dentro de Users'],
          [r`\Documents`, 'ruta', 'Carpeta', 'Dentro de Alumno'],
          [r`\horario.txt`, 'ruta', 'Fichero', 'Lo que buscas'],
        ),
        nota('Se lee de izquierda a derecha, y la barra que separa es siempre `\\`.'),
      ],
      notas:
        'Compáralo con una dirección postal: país, ciudad, calle, número.\n\nEn el teclado español la barra `\\` sale con AltGr y la tecla º. Enséñales dónde está, porque es lo que más les frena hoy.',
    },
    {
      titulo: 'dir: qué hay aquí',
      cuerpo: [
        consola(
          r`$C:\Users\Alumno>dir`,
          '…',
          '29/12/2026  14:23    <DIR>          Desktop',
          '29/12/2026  14:23    <DIR>          Documents',
          '29/12/2026  14:23                42 notas.txt',
          '…',
        ),
        tarjetas(
          ['<DIR>', 'Es una carpeta', 'Puedes entrar en ella.'],
          ['42', 'Es un fichero', 'El número es lo que ocupa, en bytes.'],
        ),
      ],
      notas:
        'Es como abrir la carpeta en el Explorador.\n\nPregunta: de estas tres líneas, ¿cuáles son carpetas?\n\nConsejo para toda la clase: si no sabes qué hacer, escribe `dir` y mira dónde estás.',
    },
    {
      titulo: 'cd: entrar y salir de una carpeta',
      cuerpo: [
        consola(r`$C:\Users\Alumno>cd Documents`, r`$C:\Users\Alumno\Documents>cd ..`, r`$C:\Users\Alumno>`),
        tarjetas(
          ['cd carpeta', 'Entra en ella'],
          ['cd ..', 'Sube a la de arriba'],
          ['cd \\', 'Va a la raíz del disco'],
        ),
        nota('`chdir` es lo mismo que `cd`, con el nombre largo.'),
      ],
      notas:
        'Es el doble clic del Explorador. Si `cd` funciona no escribe nada: la única pista es que **cambia el prompt**.\n\nHaz clic despacio y pregunta en cada paso qué dirá el prompt.\n\n`cd` sin nada detrás dice en qué carpeta estás.',
    },
    {
      titulo: 'Dos formas de escribir una ruta',
      cuerpo: [
        dos(
          rotulo('Relativa', consola(r`$C:\Users\Alumno>cd Documents`, r`$C:\Users\Alumno\Documents>`)),
          rotulo('Absoluta', consola(r`$C:\Matrix>cd \Users\Alumno`, r`$C:\Users\Alumno>`)),
        ),
        tarjetas(
          ['', 'Cuenta desde donde estás', 'Es corta, pero solo vale desde aquí.'],
          ['', 'Empieza en la raíz del disco', 'Es larga, pero vale desde cualquier carpeta.'],
        ),
      ],
      antes: [],
      notas:
        'Ejemplo: «la segunda puerta a la derecha» es relativa; «calle Mayor, 5» es absoluta.\n\nAtajos que valen en cualquier ruta: `.` es esta carpeta y `..` la de arriba. Se pueden encadenar: `cd ..\\..` sube dos.',
    },
    {
      titulo: 'Cambiar de disco',
      cuerpo: [
        tarjetas(['C:', 'Sistema'], ['D:', 'Datos'], ['E:', 'Pendrive']),
        consola(r`$C:\Users\Alumno>D:`, r`$D:\>E:`, r`$E:\>`),
        nota('Para cambiar de disco basta su letra y dos puntos.'),
      ],
      notas: 'Cada disco es una unidad con su letra. No se usa `cd` para cambiar de disco: se escribe la letra sola, `D:` o `E:`.\n\nCada unidad recuerda en qué carpeta estabas.',
    },
    {
      titulo: 'La trampa: cd no cambia de disco',
      cuerpo: [
        dos(
          rotulo('Sin /d no te mueves', consola(r`$C:\>cd D:\Datos`, r`$C:\>`)),
          rotulo('Con /d, sí', consola(r`$C:\>cd /d D:\Datos`, r`$D:\Datos>`)),
        ),
        pregunta('¿Y si el nombre tiene espacios?', r`Entre comillas: ` + '`cd "Apuntes de clase"`'),
      ],
      antes: ['cd \\'],
      notas:
        'Pregunta antes del primer clic: ¿dónde estaré después?\n\n`cd D:\\Datos` no da error, por eso engaña. Con `/d` cambia de disco y de carpeta a la vez.\n\nLas comillas sirven para cualquier orden: le dicen a CMD que todo lo de dentro es un solo nombre.',
    },
  ],
  ordenes: {
    dir: 'Lista lo que hay en la carpeta',
    cd: 'Cambia de carpeta',
    chdir: 'Lo mismo que cd',
    'cd /d': 'Cambia de carpeta y de disco a la vez',
    'D:': 'Pasa al disco de datos',
    'E:': 'Pasa al pendrive',
  },
  repaso: [
    ['Quieres ver qué hay en la carpeta', 'dir'],
    ['Quieres entrar en Documents', 'cd Documents'],
    ['Quieres subir a la carpeta de arriba', 'cd ..'],
    ['Quieres ir a la raíz del disco', 'cd \\'],
    ['Quieres pasar al pendrive', 'E:'],
    [r`Estás en C: y quieres ir a D:\Datos`, r`cd /d D:\Datos`],
  ],
};
