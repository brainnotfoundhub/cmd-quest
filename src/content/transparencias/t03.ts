import { type Transparencias, consola, dos, nota, pregunta, r, rotulo, tarjetas } from './tipos';

export const t03: Transparencias = {
  mision: 3,
  objetivo: 'Hoy aprendéis a crear, borrar y dibujar carpetas.',
  notasPortada: 'Pregunta para empezar: ¿**cómo tenéis ordenadas** las carpetas del curso? Hoy crearéis **en segundos** una estructura que con el ratón cuesta un buen rato.',
  diapos: [
    {
      titulo: 'md: crear una carpeta',
      cuerpo: [
        consola(r`$C:\Taller>md Prueba`, r`$C:\Taller>dir`, '…', '29/12/2026  14:23    <DIR>          Prueba', '…'),
        nota('Si no hay mensaje, es que **ha funcionado**. Los mensajes suelen ser de error.'),
        nota('`mkdir` es lo mismo que `md`, con el nombre largo.'),
      ],
      notas:
        'Es «**Nueva carpeta**» del Explorador. `md` viene de «make directory».\n\nPregunta después del primer clic: no ha dicho nada, ¿**habrá funcionado**? ¿**Cómo lo comprobaríais**? (`dir`)\n\nSi la carpeta ya existe, os avisa y no toca nada.',
    },
    {
      titulo: 'Tres carpetas de golpe',
      cuerpo: [
        dos(
          consola(r`$C:\Taller>md a\b\c`, r`$C:\Taller>tree a`, '…', '└───b', '    └───c'),
          tarjetas(['a', 'Crea a'], ['b', 'Dentro de a, crea b'], ['c', 'Dentro de b, crea c']),
          0.55,
        ),
        nota('`md` crea **todas las que falten** en la ruta.'),
      ],
      notas: 'Pregunta antes del clic: ¿**cuántas carpetas se crean**?\n\nCuidado con **los espacios**: `md a b c` crea **tres carpetas sueltas**, una al lado de otra. Para meter una dentro de otra, usad `\\`.',
    },
    {
      titulo: 'tree: ver el árbol de carpetas',
      cuerpo: [
        dos(
          rotulo('tree: solo carpetas', consola(r`$>tree C:\Pruebas`, '…', '├───Clientes', '│   ├───Madrid', '│   └───Sevilla', '└───Proveedores')),
          rotulo('tree /f: también los ficheros', consola(r`$>tree C:\Pruebas /f`, '…', '├───Clientes', '│   ├───Madrid', '│   │       pedidos.txt', '…')),
        ),
        nota('Lo que está más a la derecha está **dentro** de lo que tiene encima.'),
      ],
      notas: 'Pregunta con el árbol delante: ¿**Sevilla** está dentro de Madrid o dentro de Clientes?\n\n`tree /f` añade los ficheros. Es la mejor forma de **comprobar vuestro trabajo** en los retos de hoy.',
    },
    {
      titulo: 'rd: borrar una carpeta vacía',
      cuerpo: [
        consola(r`$C:\Taller>rd Prueba`, r`$C:\Taller>rd a`, 'El directorio no está vacío.'),
        pregunta('¿Por qué no me deja borrar «a»?', 'Porque tiene cosas dentro. Es una **protección**.'),
        nota('`rmdir` es lo mismo que `rd`, con el nombre largo.'),
      ],
      antes: ['md Prueba', r`md a\b\c`],
      notas: 'Si os sale este mensaje, **no habéis hecho nada mal**: es Windows evitando un desastre.\n\n`rd` **solo borra carpetas**, nunca ficheros. Para ficheros está `del`, en la misión 4.',
    },
    {
      titulo: 'Borrar una carpeta con todo dentro',
      cuerpo: [
        dos(
          rotulo('Pregunta antes', consola(r`$C:\Taller>rd /s a`, 'a, ¿Está seguro (S/N)? «S»')),
          rotulo('No pregunta', consola(r`$C:\Taller>rd /s /q b`)),
        ),
        tarjetas(['/s', 'Con todo lo de dentro', 'Subcarpetas y ficheros.'], ['/q', 'Sin preguntar', 'Quiet: en silencio.']),
        nota('No hay papelera. **Leed la ruta** antes de pulsar Enter.'),
      ],
      antes: [r`md a\b\c`, 'md b'],
      notas: 'Es la orden **más peligrosa** de hoy: lo que borréis aquí **no se recupera**.\n\nUsad siempre `rd /s`, que pregunta, y dejad `rd /s /q` para cuando estéis **muy seguros**.',
    },
  ],
  ordenes: {
    md: 'Crea una carpeta',
    mkdir: 'Lo mismo que md',
    rd: 'Borra una carpeta vacía',
    rmdir: 'Lo mismo que rd',
    'rd /s': 'Borra una carpeta con todo dentro',
    'rd /s /q': 'Igual, pero sin preguntar',
    tree: 'Dibuja el árbol de carpetas',
    'tree /f': 'El árbol, con los ficheros',
  },
  repaso: [
    ['Queréis crear la carpeta Fotos', 'md Fotos'],
    ['Queréis crear Curso y, dentro, Redes', r`md Curso\Redes`],
    ['Queréis borrar Fotos, que está vacía', 'rd Fotos'],
    ['Queréis borrar Curso con todo dentro', 'rd /s Curso'],
    ['Queréis ver el árbol de carpetas', 'tree'],
    ['Queréis ver también los ficheros', 'tree /f'],
  ],
};
