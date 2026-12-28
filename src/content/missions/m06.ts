import { type MissionDef, r } from './types';

// Misión 6 · Cazador de virus (GDD 11.7)
export const m06: MissionDef = {
  id: 'm06',
  numero: 6,
  titulo: 'Cazador de virus',
  introduccion: 'Trinity tiene un virus en su pendrive y el antivirus no puede con él. Toca usar la consola.',
  comandosNuevos: ['attrib', '+r', '-r', '+h', '-h', '+a', '-a', '+s', '-s', 'dir /a', 'dir /a:h'],
  cwdInicial: 'E:\\',
  baseFs: {
    C: { Users: { Alumno: { Documents: {}, Pictures: {}, Desktop: {} } } },
    E: {
      'virus.exe': { contenido: 'MZ...', attrs: 'rhs', exe: 'Te he infectado.' },
      'autorun.inf': { contenido: '[autorun]\nopen=virus.exe', attrs: 'h' },
      'informe.txt': { contenido: 'Informe de prácticas de Trinity.', attrs: 'a' },
      'secreto.txt': { contenido: 'Diario de Trinity. No leer.', attrs: 'a' },
      'plano.txt': { contenido: 'Plano del aula de informática.', attrs: 'ar' },
      Fotos: { 'vacaciones.jpg': 'JPG' },
    },
  },
  tutorialFs: {
    E: {
      'prueba.txt': { contenido: 'Fichero para practicar.', attrs: 'a' },
    },
  },
  tutorial: [
    {
      id: 'm06-t1',
      texto:
        'Cada fichero tiene **atributos**: `A` (modificado, para copias de seguridad), `S` (sistema), `H` (oculto, *hidden*) y `R` (solo lectura, *read only*). Con `attrib` puedes verlos y cambiarlos: por ejemplo, proteger un fichero para que nadie lo borre sin querer o descubrir ficheros escondidos, un truco típico de los virus. `attrib` sin nada más los muestra para la carpeta actual. Escríbelo.',
      explicacion:
        'Cada línea es un fichero y, a la izquierda, las letras de sus atributos. `autorun.inf` tiene `H` (oculto), `plano.txt` tiene `R` (solo lectura) y `virus.exe` tiene `SHR`: sistema, oculto y solo lectura a la vez. Un fichero `.exe` así escondido en un pendrive es muy sospechoso.',
      comandoSugerido: 'attrib',
      validador: { t: 'ran', patron: r`^attrib$`, flags: 'i' },
    },
    {
      id: 'm06-t2',
      texto:
        'Compara `dir` con `dir /a`. `dir` **no muestra** los ficheros ocultos ni los de sistema; `dir /a` los muestra todos. `dir /a:h` muestra **solo** los ocultos. Prueba `dir /a:h`.',
      explicacion:
        'Solo salen los ocultos: `autorun.inf` y `virus.exe`. Con un `dir` normal **no** aparecerían, aunque estén ahí. Por eso, cuando sospeches de un pendrive, mira siempre con `dir /a`.',
      comandoSugerido: 'dir /a:h',
      validador: { t: 'ran', patron: r`^dir\s+/a:?h$`, flags: 'i' },
    },
    {
      id: 'm06-t3',
      texto:
        '`attrib +h fichero` pone un atributo y `attrib -h fichero` lo quita. Oculta `prueba.txt` con `attrib +h prueba.txt` y comprueba que `dir` ya no lo ve.',
      explicacion:
        '`attrib` no escribe nada si funciona. `prueba.txt` sigue en el pendrive, pero ahora tiene el atributo `H` y `dir` ya no lo enseña. Ocultar no es borrar: el fichero ocupa lo mismo y se puede usar igual.',
      comandoSugerido: 'attrib +h prueba.txt',
      solucion: { comandos: ['attrib +h prueba.txt', 'dir'] },
      validador: {
        t: 'all',
        items: [
          { nombre: 'prueba.txt oculto', t: 'fs', asserts: [{ attrs: 'E:\\prueba.txt', h: true }] },
          { nombre: 'Comprobado con dir', t: 'out', regex: r`Directorio de E:\\$`, flags: 'i', noContiene: 'prueba.txt', ambito: 'cualquiera' },
        ],
      },
    },
    {
      id: 'm06-t4',
      texto:
        'Ahora quítale el oculto y ponle solo lectura: `attrib -h +r prueba.txt`. Después intenta `del prueba.txt`: verás `Acceso denegado.` porque `del` no borra ficheros de solo lectura.',
      explicacion:
        '`del` respondió `Acceso denegado.` y el fichero sigue ahí: el atributo `R` (solo lectura) lo protege. Fíjate en que con una sola orden `attrib` quitaste uno (`-h`) y pusiste otro (`+r`).',
      comandoSugerido: 'attrib -h +r prueba.txt',
      solucion: { comandos: ["attrib -h +r prueba.txt", "del prueba.txt"] },
      validador: {
        t: 'seq',
        items: [
          { nombre: 'Visible y de solo lectura', t: 'fs', asserts: [{ attrs: 'E:\\prueba.txt', h: false, r: true }] },
          { nombre: 'Intento de borrarlo', t: 'out', contiene: 'Acceso denegado.', ambito: 'ultimo' },
        ],
      },
    },
    {
      id: 'm06-t5',
      texto:
        'Para borrarlo, primero quítale la protección: `attrib -r prueba.txt` y luego `del prueba.txt`. Con un virus harás lo mismo, pero quitando también `S` y `H` (`attrib -r -h -s`).',
      explicacion:
        'Al quitar la `R`, `del` ya pudo borrarlo, sin ningún mensaje. Este es el orden de trabajo con ficheros protegidos: primero `attrib` para quitar la protección y después la orden que quieras.',
      comandoSugerido: 'attrib -r prueba.txt',
      solucion: { comandos: ["attrib -r prueba.txt", "del prueba.txt"] },
      validador: { t: 'fs', asserts: [{ noExiste: 'E:\\prueba.txt' }] },
    },
  ],
  retos: [
    {
      id: 'm06-r1',
      titulo: 'Inspección',
      enunciado: 'Muestra los atributos **solo** de `informe.txt`.',
      validador: { t: 'ran', patron: r`^attrib\s+"?(e:\\)?informe\.txt"?$`, flags: 'i' },
      pista1: '`attrib` sin nada lista toda la carpeta; si le das un nombre, solo ese fichero.',
      pista2: 'Escribe `attrib informe.txt`.',
      solucion: { comandos: ['attrib informe.txt'] },
    },
    {
      id: 'm06-r2',
      titulo: 'Esconder el diario',
      enunciado: 'Trinity quiere que su diario no se vea con un `dir` normal. Oculta `secreto.txt`.',
      validador: { t: 'fs', asserts: [{ attrs: 'E:\\secreto.txt', h: true }] },
      pista1: 'El atributo de oculto es la `H`. Para **poner** un atributo se usa `+`.',
      pista2: 'Escribe `attrib +h secreto.txt`.',
      solucion: { comandos: ['attrib +h secreto.txt'] },
    },
    {
      id: 'm06-r3',
      titulo: 'Lo que no se ve',
      enunciado: 'Estás en `C:`. Muestra con `dir` los ficheros ocultos del pendrive `E:\\`.',
      cwd: 'C:\\Users\\Alumno',
      validador: {
        t: 'all',
        items: [
          { nombre: 'Pedir los ocultos con dir', t: 'ran', patron: r`^dir\s+.*/a`, flags: 'i' },
          { nombre: 'Ocultos de E:\\ en pantalla', t: 'out', contiene: 'autorun.inf', ambito: 'ultimo' },
        ],
      },
      pista1: '`dir` necesita un modificador para enseñar los ocultos. Puedes ir antes a `E:` o poner la ruta `E:\\` en el `dir`.',
      pista2: 'Escribe `dir E:\\ /a:h` (o `E:` y luego `dir /a`).',
      solucion: { comandos: ['dir E:\\ /a:h'] },
    },
    {
      id: 'm06-r4',
      titulo: 'Desbloquear el plano',
      enunciado: '`plano.txt` está protegido contra escritura. Quítale el atributo de **solo lectura**.',
      validador: { t: 'fs', asserts: [{ attrs: 'E:\\plano.txt', r: false }] },
      pista1: 'Solo lectura es la `R`. Para **quitar** un atributo se usa `-`.',
      pista2: 'Escribe `attrib -r plano.txt`.',
      solucion: { comandos: ['attrib -r plano.txt'] },
    },
    {
      id: 'm06-r6',
      titulo: 'Bajo llave',
      enunciado:
        'Trinity va a prestar su pendrive.\n1. Protege `informe.txt` para que nadie pueda modificarlo ni borrarlo sin querer.\n2. Oculta `secreto.txt`.\n3. Muestra **solo** los ficheros ocultos para comprobarlo.',
      validador: {
        t: 'all',
        items: [
          { nombre: 'informe.txt protegido', t: 'fs', asserts: [{ attrs: 'E:\\informe.txt', r: true, h: false }] },
          { nombre: 'secreto.txt oculto', t: 'fs', asserts: [{ attrs: 'E:\\secreto.txt', h: true }] },
          { nombre: 'Solo los ocultos en pantalla', t: 'out', contiene: 'secreto.txt', noContiene: 'informe.txt', regex: r`autorun\.inf`, ambito: 'cualquiera' },
        ],
      },
      pista1: 'Proteger es ponerle el atributo de solo lectura. Para ver solo los ocultos, `dir` tiene una opción con dos letras.',
      pista2: '`attrib +r informe.txt`, `attrib +h secreto.txt` y `dir /a:h`.',
      solucion: { comandos: ['attrib +r informe.txt', 'attrib +h secreto.txt', 'dir /a:h'] },
    },
    {
      id: 'm06-r7',
      titulo: 'La tesis fantasma',
      explorar: true,
      enunciado:
        'Trinity guardó `tesis.txt` en el pendrive, pero `dir` no la encuentra. Está en `E:\\` o en `Fotos`.\n1. Encuéntrala y quítale los atributos que la esconden.\n2. Muévela a `E:\\`, donde se vea con un `dir` normal.',
      setup: { E: { Fotos: { 'tesis.txt': { contenido: 'Tesis de Trinity.', attrs: 'hs' } } } },
      validador: {
        t: 'all',
        items: [
          { nombre: 'tesis.txt en la raíz del pendrive', t: 'fs', asserts: [{ esFichero: 'E:\\tesis.txt' }, { noExiste: 'E:\\Fotos\\tesis.txt' }] },
          { nombre: 'Visible con un dir normal', t: 'fs', asserts: [{ attrs: 'E:\\tesis.txt', h: false, s: false }] },
        ],
      },
      pista1: 'Busca los ocultos en cada carpeta con `dir` y su opción. Cuando la encuentres, `attrib` te dirá qué atributos tiene: hay más de uno.',
      pista2: 'Está en `Fotos`: `attrib -h -s Fotos\\tesis.txt` y después `move Fotos\\tesis.txt E:\\`.',
      solucion: { comandos: ['dir Fotos /a:h', 'attrib Fotos\\tesis.txt', 'attrib -h -s Fotos\\tesis.txt', 'move Fotos\\tesis.txt E:\\'] },
    },
    {
      id: 'm06-r8',
      titulo: 'Copias protegidas',
      enunciado:
        '1. Crea la carpeta `E:\\Seguro`.\n2. Copia en ella todos los `.txt` de `E:\\`.\n3. Pon las **copias** como solo lectura. Los originales deben quedar como estaban.',
      validador: {
        t: 'all',
        items: [
          {
            nombre: 'Copias de los .txt en Seguro',
            t: 'fs',
            asserts: [
              { arbolIgual: 'E:\\Seguro', esperado: { 'informe.txt': '', 'secreto.txt': '', 'plano.txt': '' } },
              { existe: 'E:\\informe.txt' },
              { existe: 'E:\\secreto.txt' },
              { existe: 'E:\\plano.txt' },
            ],
          },
          {
            nombre: 'Solo las copias, protegidas',
            t: 'fs',
            asserts: [
              { attrs: 'E:\\Seguro\\informe.txt', r: true },
              { attrs: 'E:\\Seguro\\secreto.txt', r: true },
              { attrs: 'E:\\Seguro\\plano.txt', r: true },
              { attrs: 'E:\\informe.txt', r: false },
              { attrs: 'E:\\secreto.txt', r: false },
              { attrs: 'E:\\plano.txt', r: true },
            ],
          },
        ],
      },
      pista1: 'Los comodines también funcionan con `attrib`. Dale la ruta de las copias, no la de los originales.',
      pista2: '`md Seguro`, `copy *.txt Seguro` y `attrib +r Seguro\\*.txt`.',
      solucion: { comandos: ['md Seguro', 'copy *.txt Seguro', 'attrib +r Seguro\\*.txt'] },
    },
    {
      id: 'm06-r5',
      titulo: 'Jefe: caza del virus',
      jefe: true,
      enunciado:
        'Elimina `virus.exe` y `autorun.inf` del pendrive `E:\\`. El resto de ficheros de Trinity debe quedar intacto. Empiezas en `C:`.',
      cwd: 'C:\\Users\\Alumno',
      validador: {
        t: 'fs',
        asserts: [
          { noExiste: 'E:\\virus.exe' },
          { noExiste: 'E:\\autorun.inf' },
          { existe: 'E:\\informe.txt' },
          { existe: 'E:\\secreto.txt' },
          { existe: 'E:\\plano.txt' },
          { existe: 'E:\\Fotos\\vacaciones.jpg' },
        ],
      },
      pista1: 'Mira sus atributos con `attrib`. Mientras sean de solo lectura, ocultos o de sistema, `del` no podrá con ellos.',
      pista2: '`E:`, `attrib -r -h -s virus.exe`, `attrib -h autorun.inf` y después `del virus.exe` y `del autorun.inf`.',
      solucion: {
        comandos: ['E:', 'attrib -r -h -s virus.exe', 'attrib -h autorun.inf', 'del virus.exe', 'del autorun.inf'],
      },
    },
  ],
};
