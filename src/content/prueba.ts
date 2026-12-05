// La Prueba final (GDD 12): 25 tareas en 5 niveles, cada una con su propio escenario.
// 1.5, 3.5 y 4.5 son de la misión 13 (añadidas el 05/12/2026).

import type { SeedNode, TareaPrueba, VfsSeed } from './missions/types';

const r = String.raw;

export const NIVELES_PRUEBA = ['Sistema y navegación', 'Directorios y ficheros', 'Atributos y copias', 'Redirecciones y filtros', 'Scripts'] as const;

/** Escenario común: cada tarea le añade lo suyo. */
export const BASE_PRUEBA: VfsSeed = {
  C: {
    Users: { Alumno: { Documents: { 'apuntes.txt': 'Repasar xcopy.\n' }, Pictures: {}, Desktop: {} } },
    Trabajo: { Archivo: {} },
    Scripts: {},
  },
  D: {},
  E: {},
};

const FOTOS: SeedNode = {
  'portada.jpg': 'JPG',
  Viaje: { 'playa.jpg': 'JPG', 'monte.jpg': 'JPG', Noche: { 'luna.jpg': 'JPG' } },
  Vacia: {},
};

const AGENDA = 'Trinity;Barcelona;600111222\nMorfeo;Madrid;600222333\nSwitch;Valencia;600333444\nNiobe;MADRID;600444555\nApoc;Sevilla;600555666\nLink;madrid;600666777\n';

export const TAREAS_PRUEBA: readonly TareaPrueba[] = [
  // ------------------------------------------------------------ nivel 1
  {
    id: '1.1',
    nivel: 1,
    enunciado: 'Cambia el prompt para que muestre exactamente `Neo>`.',
    cwd: r`C:\Users\Alumno`,
    validador: { t: 'prompt', igual: 'Neo>' },
    solucion: { comandos: ['prompt Neo$G'] },
  },
  {
    id: '1.2',
    nivel: 1,
    enunciado: 'Muestra la versión de Windows.',
    cwd: r`C:\Users\Alumno`,
    validador: { t: 'out', contiene: 'Microsoft Windows [Versión', ambito: 'cualquiera' },
    solucion: { comandos: ['ver'] },
  },
  {
    id: '1.3',
    nivel: 1,
    enunciado: 'Estás en `C:\\`. Ve a la carpeta `C:\\Users\\Alumno\\Documents`.',
    cwd: 'C:\\',
    validador: { t: 'cwd', ruta: r`C:\Users\Alumno\Documents` },
    solucion: { comandos: [r`cd Users\Alumno\Documents`] },
  },
  {
    id: '1.4',
    nivel: 1,
    enunciado: 'Estás en `Documents`. Ve a la carpeta `Pictures`, que está al lado (dentro de `C:\\Users\\Alumno`).',
    cwd: r`C:\Users\Alumno\Documents`,
    validador: { t: 'cwd', ruta: r`C:\Users\Alumno\Pictures` },
    solucion: { comandos: [r`cd ..\Pictures`] },
  },
  {
    id: '1.5',
    nivel: 1,
    enunciado: 'Hay un proceso intruso, `agente_smith.exe`, que no obedece si se le pide que se cierre. Ciérralo.',
    cwd: r`C:\Users\Alumno`,
    validador: { t: 'out', regex: r`^Correcto: se terminó el proceso ("agente_smith\.exe" )?con PID 6660\.`, ambito: 'cualquiera' },
    solucion: { comandos: ['taskkill /im agente_smith.exe /f'] },
  },
  // ------------------------------------------------------------ nivel 2
  {
    id: '2.1',
    nivel: 2,
    enunciado: 'Crea las carpetas `C:\\Trabajo\\Proyecto\\src` y `C:\\Trabajo\\Proyecto\\docs`.',
    cwd: 'C:\\',
    validador: { t: 'fs', asserts: [{ esCarpeta: r`C:\Trabajo\Proyecto\src` }, { esCarpeta: r`C:\Trabajo\Proyecto\docs` }] },
    solucion: { comandos: [r`md C:\Trabajo\Proyecto\src`, r`md C:\Trabajo\Proyecto\docs`] },
  },
  {
    id: '2.2',
    nivel: 2,
    enunciado: 'Con `echo`, crea el fichero `notas.txt` dentro de `docs` con el texto `Hola Neo`.',
    cwd: r`C:\Trabajo\Proyecto`,
    setup: { C: { Trabajo: { Proyecto: { src: {}, docs: {} } } } },
    validador: { t: 'fs', asserts: [{ contenido: r`C:\Trabajo\Proyecto\docs\notas.txt`, lineas: ['Hola Neo'] }] },
    solucion: { comandos: [r`echo Hola Neo> docs\notas.txt`] },
  },
  {
    id: '2.3',
    nivel: 2,
    enunciado: 'Copia `docs\\notas.txt` a la carpeta `src` con el nombre `copia.txt`. El original se queda donde está.',
    cwd: r`C:\Trabajo\Proyecto`,
    setup: { C: { Trabajo: { Proyecto: { src: {}, docs: { 'notas.txt': 'Hola Neo\n' } } } } },
    validador: {
      t: 'fs',
      asserts: [
        { contenido: r`C:\Trabajo\Proyecto\src\copia.txt`, lineas: ['Hola Neo'] },
        { existe: r`C:\Trabajo\Proyecto\docs\notas.txt` },
      ],
    },
    solucion: { comandos: [r`copy docs\notas.txt src\copia.txt`] },
  },
  {
    id: '2.4',
    nivel: 2,
    enunciado: 'Cambia el nombre de `viejo.txt` a `nuevo.txt` y muévelo a la carpeta `C:\\Trabajo\\Archivo`.',
    cwd: r`C:\Trabajo`,
    setup: { C: { Trabajo: { 'viejo.txt': 'Datos de la fábrica.\n', Archivo: {} } } },
    validador: {
      t: 'fs',
      asserts: [
        { contenido: r`C:\Trabajo\Archivo\nuevo.txt`, lineas: ['Datos de la fábrica.'] },
        { noExiste: r`C:\Trabajo\viejo.txt` },
        { noExiste: r`C:\Trabajo\nuevo.txt` },
      ],
    },
    solucion: { comandos: ['ren viejo.txt nuevo.txt', 'move nuevo.txt Archivo'] },
  },
  {
    id: '2.5',
    nivel: 2,
    enunciado: 'Borra todos los ficheros `.tmp` de `C:\\Trabajo\\Basura` sin tocar los demás.',
    cwd: r`C:\Trabajo`,
    setup: { C: { Trabajo: { Basura: { 'a.tmp': 'x', 'cache.tmp': 'x', 'notas.txt': 'No me borres.\n', 'foto.jpg': 'JPG' } } } },
    validador: {
      t: 'fs',
      asserts: [
        { noExiste: r`C:\Trabajo\Basura\a.tmp` },
        { noExiste: r`C:\Trabajo\Basura\cache.tmp` },
        { existe: r`C:\Trabajo\Basura\notas.txt` },
        { existe: r`C:\Trabajo\Basura\foto.jpg` },
      ],
    },
    solucion: { comandos: [r`del Basura\*.tmp`] },
  },
  // ------------------------------------------------------------ nivel 3
  {
    id: '3.1',
    nivel: 3,
    enunciado: 'En el pendrive `E:\\` hay un fichero `virus.dat` oculto y de solo lectura. Elimínalo sin tocar lo demás.',
    cwd: 'E:\\',
    setup: { E: { 'virus.dat': { contenido: 'MZ...', attrs: 'rh' }, 'trabajo.txt': 'Mi trabajo.\n' } },
    validador: { t: 'fs', asserts: [{ noExiste: r`E:\virus.dat` }, { existe: r`E:\trabajo.txt` }] },
    solucion: { comandos: ['attrib -h -r virus.dat', 'del virus.dat'] },
  },
  {
    id: '3.2',
    nivel: 3,
    enunciado: 'Marca `informe.txt` como de solo lectura y oculto.',
    cwd: r`C:\Trabajo`,
    setup: { C: { Trabajo: { 'informe.txt': { contenido: 'Informe final.\n', attrs: 'a' } } } },
    validador: { t: 'fs', asserts: [{ attrs: r`C:\Trabajo\informe.txt`, r: true, h: true }] },
    solucion: { comandos: ['attrib +r +h informe.txt'] },
  },
  {
    id: '3.3',
    nivel: 3,
    enunciado:
      'Con `xcopy`, copia la carpeta `C:\\Fotos` entera (subcarpetas, también las vacías) a `D:\\Copia\\Fotos`.',
    cwd: 'C:\\',
    setup: { C: { Fotos: FOTOS } },
    validador: { t: 'fs', asserts: [{ arbolIgual: r`D:\Copia\Fotos`, esperado: FOTOS }] },
    solucion: { comandos: [r`xcopy C:\Fotos D:\Copia\Fotos /e /i`] },
  },
  {
    id: '3.4',
    nivel: 3,
    enunciado: 'Elimina la carpeta `C:\\Trabajo\\Viejo` con todo lo que tiene dentro.',
    cwd: r`C:\Trabajo`,
    setup: { C: { Trabajo: { Viejo: { 'a.txt': 'a', Sub: { 'b.txt': 'b' }, Vacia: {} }, 'sigue.txt': 'Yo me quedo.\n' } } },
    validador: { t: 'fs', asserts: [{ noExiste: r`C:\Trabajo\Viejo` }, { existe: r`C:\Trabajo\sigue.txt` }] },
    solucion: { comandos: ['rd /s /q Viejo'] },
  },
  {
    id: '3.5',
    nivel: 3,
    enunciado:
      'Deja `D:\\Espejo` **idéntica** a `C:\\Trabajo\\Web`, subcarpetas incluidas: lo que falte se copia y lo que sobre en `D:\\Espejo` se borra. Usa `robocopy`.',
    cwd: r`C:\Trabajo`,
    setup: {
      C: { Trabajo: { Web: { 'index.html': '<h1>Zion</h1>', css: { 'estilo.css': 'body{}' }, img: {} } } },
      D: { Espejo: { 'index.html': '<h1>Vieja</h1>', 'borrame.txt': 'sobro' } },
    },
    validador: {
      t: 'fs',
      asserts: [
        { contenido: r`D:\Espejo\index.html`, igual: '<h1>Zion</h1>' },
        { esFichero: r`D:\Espejo\css\estilo.css` },
        { esCarpeta: r`D:\Espejo\img` },
        { noExiste: r`D:\Espejo\borrame.txt` },
      ],
    },
    solucion: { comandos: [r`robocopy C:\Trabajo\Web D:\Espejo /mir`] },
  },
  // ------------------------------------------------------------ nivel 4
  {
    id: '4.1',
    nivel: 4,
    enunciado: 'Crea `registro.txt` con dos líneas: `inicio` y después `fin`. Usa `>` para la primera y `>>` para la segunda.',
    cwd: r`C:\Trabajo`,
    validador: {
      t: 'all',
      items: [
        { t: 'fs', asserts: [{ contenido: r`C:\Trabajo\registro.txt`, lineas: ['inicio', 'fin'] }] },
        { t: 'ran', patron: r`>>`, flags: 'i' },
      ],
    },
    solucion: { comandos: ['echo inicio> registro.txt', 'echo fin>> registro.txt'] },
  },
  {
    id: '4.2',
    nivel: 4,
    enunciado: 'Guarda en `ordenados.txt` el contenido de `nombres.txt` ordenado alfabéticamente.',
    cwd: r`C:\Trabajo`,
    setup: { C: { Trabajo: { 'nombres.txt': 'Trinity\nMorfeo\nApoc\nNeo\nSwitch\n' } } },
    validador: { t: 'fs', asserts: [{ contenido: r`C:\Trabajo\ordenados.txt`, lineas: ['Apoc', 'Morfeo', 'Neo', 'Switch', 'Trinity'] }] },
    solucion: { comandos: ['sort nombres.txt > ordenados.txt'] },
  },
  {
    id: '4.3',
    nivel: 4,
    enunciado:
      'Guarda en `madrid.txt` solo las líneas de `agenda.txt` que contienen `madrid`, esté escrito en mayúsculas o en minúsculas.',
    cwd: r`C:\Trabajo`,
    setup: { C: { Trabajo: { 'agenda.txt': AGENDA } } },
    validador: {
      t: 'fs',
      asserts: [
        {
          contenido: r`C:\Trabajo\madrid.txt`,
          regex: r`^(?![\s\S]*(Barcelona|Valencia|Sevilla))[\s\S]*Morfeo;Madrid[\s\S]*Niobe;MADRID[\s\S]*Link;madrid`,
        },
      ],
    },
    solucion: { comandos: ['find /i "madrid" agenda.txt > madrid.txt'] },
  },
  {
    id: '4.4',
    nivel: 4,
    enunciado: 'Guarda en `so.txt` solo las líneas de la salida de `systeminfo` que contienen `Windows`.',
    cwd: r`C:\Trabajo`,
    validador: {
      t: 'fs',
      asserts: [
        { contenido: r`C:\Trabajo\so.txt`, contiene: 'Windows' },
        { contenido: r`C:\Trabajo\so.txt`, todasContienen: 'Windows' },
      ],
    },
    solucion: { comandos: ['systeminfo | find "Windows" > so.txt'] },
  },
  {
    id: '4.5',
    nivel: 4,
    enunciado:
      'Guarda en `fallos.txt`, **numeradas**, las líneas de `servidor.log` que contienen `ERROR` o `AVISO` (tal cual, en mayúsculas).',
    cwd: r`C:\Trabajo`,
    setup: {
      C: { Trabajo: { 'servidor.log': '10:00 INFO arranque\n10:05 ERROR disco lleno\n10:06 info error leve\n10:07 AVISO memoria\n10:09 INFO fin\n' } },
    },
    validador: { t: 'fs', asserts: [{ contenido: r`C:\Trabajo\fallos.txt`, lineas: ['2:10:05 ERROR disco lleno', '4:10:07 AVISO memoria'] }] },
    solucion: { comandos: ['findstr /n "ERROR AVISO" servidor.log > fallos.txt'] },
  },
  // ------------------------------------------------------------ nivel 5
  {
    id: '5.1',
    nivel: 5,
    enunciado: 'Crea `hola.bat` que muestre `Hola Mundo` **sin** que se vean los comandos.',
    cwd: r`C:\Scripts`,
    validador: { t: 'script', ruta: r`C:\Scripts\hola.bat`, casos: [{ salidaEsperada: ['Hola Mundo'], modo: 'igual' }] },
    solucion: { comandos: ['notepad hola.bat'], ficheros: { [r`C:\Scripts\hola.bat`]: '@echo off\necho Hola Mundo\n' } },
  },
  {
    id: '5.2',
    nivel: 5,
    enunciado: 'Crea `saluda.bat`: recibe un nombre como parámetro y muestra `Hola, ` seguido del nombre (por ejemplo, `saluda Neo` muestra `Hola, Neo`).',
    cwd: r`C:\Scripts`,
    validador: {
      t: 'script',
      ruta: r`C:\Scripts\saluda.bat`,
      casos: [
        { args: ['Neo'], salidaEsperada: ['Hola, Neo'], modo: 'igual' },
        { args: ['Trinity'], salidaEsperada: ['Hola, Trinity'], modo: 'igual' },
      ],
    },
    solucion: { comandos: ['notepad saluda.bat'], ficheros: { [r`C:\Scripts\saluda.bat`]: '@echo off\necho Hola, %1\n' } },
  },
  {
    id: '5.3',
    nivel: 5,
    enunciado: 'Crea `pregunta.bat`: pide el nombre con `set /p` y después lo muestra.',
    cwd: r`C:\Scripts`,
    validador: {
      t: 'script',
      ruta: r`C:\Scripts\pregunta.bat`,
      casos: [
        { stdin: ['Neo'], salidaEsperada: ['Neo'], modo: 'contiene' },
        { stdin: ['Seraph'], salidaEsperada: ['Seraph'], modo: 'contiene' },
      ],
    },
    solucion: {
      comandos: ['notepad pregunta.bat'],
      ficheros: { [r`C:\Scripts\pregunta.bat`]: '@echo off\nset /p nombre=Como te llamas? \necho Te llamas %nombre%\n' },
    },
  },
  {
    id: '5.4',
    nivel: 5,
    enunciado: 'Crea `borra.bat`: si el fichero que recibe como parámetro existe, lo borra; si no existe, muestra `No existe`.',
    cwd: r`C:\Scripts`,
    validador: {
      t: 'script',
      ruta: r`C:\Scripts\borra.bat`,
      casos: [
        {
          args: ['dato.txt'],
          fsAdicional: { C: { Scripts: { 'dato.txt': 'borrame' } } },
          salidaEsperada: [],
          modo: 'igual',
          efectosFs: [{ noExiste: r`C:\Scripts\dato.txt` }],
        },
        { args: ['fantasma.txt'], salidaEsperada: ['No existe'], modo: 'igual' },
      ],
    },
    solucion: {
      comandos: ['notepad borra.bat'],
      ficheros: { [r`C:\Scripts\borra.bat`]: '@echo off\nif not exist %1 echo No existe\nif exist %1 del %1\n' },
    },
  },
  {
    id: '5.5',
    nivel: 5,
    enunciado: 'Crea `listar.bat`: con `for`, muestra el nombre de cada fichero `.txt` de la carpeta en la que está.',
    cwd: r`C:\Scripts`,
    validador: {
      t: 'all',
      items: [
        {
          t: 'script',
          ruta: r`C:\Scripts\listar.bat`,
          casos: [
            {
              fsAdicional: { C: { Scripts: { 'uno.txt': '1', 'dos.txt': '2', 'foto.jpg': 'JPG' } } },
              salidaEsperada: ['dos.txt', 'uno.txt'],
              modo: 'contiene',
              noContiene: ['foto.jpg'],
            },
            {
              fsAdicional: { C: { Scripts: { 'zion.txt': 'z' } } },
              salidaEsperada: ['zion.txt'],
              modo: 'contiene',
            },
          ],
        },
        { t: 'fs', asserts: [{ contenido: r`C:\Scripts\listar.bat`, regex: r`\bfor\b` }] },
      ],
    },
    solucion: { comandos: ['notepad listar.bat'], ficheros: { [r`C:\Scripts\listar.bat`]: '@echo off\nfor %%f in (*.txt) do echo %%f\n' } },
  },
];
