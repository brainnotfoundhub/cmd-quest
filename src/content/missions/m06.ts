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
      comandoSugerido: 'attrib',
      validador: { t: 'ran', patron: r`^attrib$`, flags: 'i' },
    },
    {
      id: 'm06-t2',
      texto:
        'Compara `dir` con `dir /a`. `dir` **no muestra** los ficheros ocultos ni los de sistema; `dir /a` los muestra todos. `dir /a:h` muestra **solo** los ocultos. Prueba `dir /a:h`.',
      comandoSugerido: 'dir /a:h',
      validador: { t: 'ran', patron: r`^dir\s+/a:?h$`, flags: 'i' },
    },
    {
      id: 'm06-t3',
      texto:
        '`attrib +h fichero` pone un atributo y `attrib -h fichero` lo quita. Oculta `prueba.txt` con `attrib +h prueba.txt` y comprueba que `dir` ya no lo ve.',
      comandoSugerido: 'attrib +h prueba.txt',
      validador: { t: 'fs', asserts: [{ attrs: 'E:\\prueba.txt', h: true }] },
    },
    {
      id: 'm06-t4',
      texto:
        'Ahora quítale el oculto y ponle solo lectura: `attrib -h +r prueba.txt`. Después intenta `del prueba.txt`: verás `Acceso denegado.` porque `del` no borra ficheros de solo lectura.',
      comandoSugerido: 'attrib -h +r prueba.txt',
      solucion: { comandos: ["attrib -h +r prueba.txt", "del prueba.txt"] },
      validador: {
        t: 'seq',
        items: [
          { t: 'fs', asserts: [{ attrs: 'E:\\prueba.txt', h: false, r: true }] },
          { t: 'out', contiene: 'Acceso denegado.', ambito: 'ultimo' },
        ],
      },
    },
    {
      id: 'm06-t5',
      texto:
        'Para borrarlo, primero quítale la protección: `attrib -r prueba.txt` y luego `del prueba.txt`. Con un virus harás lo mismo, pero quitando también `S` y `H` (`attrib -r -h -s`).',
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
          { t: 'ran', patron: r`^dir\s+.*/a`, flags: 'i' },
          { t: 'out', contiene: 'autorun.inf', ambito: 'ultimo' },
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
