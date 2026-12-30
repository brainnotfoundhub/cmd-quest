import { type Transparencias, consola, dos, nota, piezas, pregunta, r, rotulo, tarjetas } from './tipos';

export const t02: Transparencias = {
  mision: 2,
  objetivo: 'Hoy aprendéis a moveros por las carpetas y los discos.',
  notasPortada:
    'Pregunta para empezar: cuando buscáis un trabajo en el PC, ¿**cómo llegáis hasta él**? Doble clic, doble clic, doble clic. Hoy haréis ese mismo camino **escribiendo**.\n\nRecordad qué dice el prompt: **la carpeta en la que estáis**.',
  diapos: [
    {
      titulo: 'Una ruta es una dirección',
      cuerpo: [
        piezas(
          ['C:', 'ruta', 'Unidad', 'El disco'],
          [r`\Users`, 'ruta', 'Carpeta', 'Dentro de C:'],
          [r`\Alumno`, 'ruta', 'Carpeta', 'Dentro de Users'],
          [r`\Documents`, 'ruta', 'Carpeta', 'Dentro de Alumno'],
          [r`\horario.txt`, 'ruta', 'Fichero', 'Lo que buscáis'],
        ),
        nota('Se lee de izquierda a derecha, y la barra que separa es siempre `\\`.'),
      ],
      notas:
        'Es como una **dirección postal**: país, ciudad, calle, número.\n\nEn el teclado español **la barra** `\\` sale con **AltGr y la tecla º**. (Enseña dónde está: es lo que más frena hoy.)',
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
          ['<DIR>', 'Es una carpeta', 'Podéis entrar en ella.'],
          ['42', 'Es un fichero', 'El número es lo que ocupa, en bytes.'],
        ),
      ],
      notas:
        'Es como **abrir la carpeta** en el Explorador.\n\nPregunta: de estas tres líneas, ¿**cuáles son carpetas**?\n\nConsejo: **si no sabéis qué hacer**, escribid `dir` y mirad dónde estáis.',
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
        'Es el **doble clic del Explorador**. Si `cd` funciona no escribe nada: la única pista es que **cambia el prompt**.\n\nHaz clic despacio y pregunta en cada paso: ¿**qué dirá ahora el prompt**?\n\n`cd` sin nada detrás dice en qué carpeta estáis.',
    },
    {
      titulo: 'Dos formas de escribir una ruta',
      cuerpo: [
        dos(
          rotulo('Relativa', consola(r`$C:\Users\Alumno>cd Documents`, r`$C:\Users\Alumno\Documents>`)),
          rotulo('Absoluta', consola(r`$C:\Matrix>cd \Users\Alumno`, r`$C:\Users\Alumno>`)),
        ),
        tarjetas(
          ['', 'Cuenta desde donde estáis', 'Es corta, pero solo vale desde aquí.'],
          ['', 'Empieza en la raíz del disco', 'Es larga, pero vale desde cualquier carpeta.'],
        ),
      ],
      antes: [],
      notas:
        'Ejemplo: «la segunda puerta a la derecha» es **relativa**; «calle Mayor, 5» es **absoluta**.\n\n**Atajos** que valen en cualquier ruta: `.` es esta carpeta y `..` la de arriba. Podéis encadenarlos: `cd ..\\..` sube dos.',
    },
    {
      titulo: 'Cambiar de disco',
      cuerpo: [
        tarjetas(['C:', 'Sistema'], ['D:', 'Datos'], ['E:', 'Pendrive']),
        consola(r`$C:\Users\Alumno>D:`, r`$D:\>E:`, r`$E:\>`),
        nota('Para cambiar de disco basta su letra y dos puntos.'),
      ],
      notas: 'Cada disco es una unidad con su letra. No uséis `cd` para cambiar de disco: escribid **la letra sola**, `D:` o `E:`.\n\nCada unidad **recuerda en qué carpeta** estabais.',
    },
    {
      titulo: 'La trampa: cd no cambia de disco',
      cuerpo: [
        dos(
          rotulo('Sin /d no os movéis', consola(r`$C:\>cd D:\Datos`, r`$C:\>`)),
          rotulo('Con /d, sí', consola(r`$C:\>cd /d D:\Datos`, r`$D:\Datos>`)),
        ),
        pregunta('¿Y si el nombre tiene espacios?', r`Entre comillas: ` + '`cd "Apuntes de clase"`'),
      ],
      antes: ['cd \\'],
      notas:
        'Pregunta antes del primer clic: ¿**dónde estaremos después**?\n\n`cd D:\\Datos` no da error, **por eso engaña**. Con `/d` cambiáis **de disco y de carpeta a la vez**.\n\n**Las comillas** sirven para cualquier orden: le dicen a CMD que todo lo de dentro es un solo nombre.',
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
    ['Queréis ver qué hay en la carpeta', 'dir'],
    ['Queréis entrar en Documents', 'cd Documents'],
    ['Queréis subir a la carpeta de arriba', 'cd ..'],
    ['Queréis ir a la raíz del disco', 'cd \\'],
    ['Queréis pasar al pendrive', 'E:'],
    [r`Estáis en C: y queréis ir a D:\Datos`, r`cd /d D:\Datos`],
  ],
};
