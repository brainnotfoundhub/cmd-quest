import { type MissionDef, r } from './types';

// Misión 7 · Copia de seguridad (GDD 11.8)
const PROYECTO = {
  'leeme.txt': 'Proyecto Zion v2. Versión nueva.',
  src: { 'main.bat': '@echo off\necho Arrancando Zion', util: { 'ayuda.txt': 'Ayuda del proyecto' } },
  docs: { 'manual.txt': 'Manual de usuario' },
  vacia: {},
  img: { iconos: {} },
};

export const m07: MissionDef = {
  id: 'm07',
  numero: 7,
  titulo: 'Copia de seguridad',
  introduccion: 'Un buen operador nunca trabaja sin copia. Vas a salvar el proyecto entero en el pendrive.',
  comandosNuevos: ['xcopy', 'xcopy /s', 'xcopy /e', 'xcopy /i', 'xcopy /y'],
  cwdInicial: 'C:\\',
  baseFs: {
    C: { Users: { Alumno: { Documents: {}, Pictures: {}, Desktop: {} } }, Proyecto: PROYECTO },
    E: {},
  },
  tutorial: [
    {
      id: 'm07-t1',
      texto: '`xcopy` copia como `copy`, pero sabe copiar carpetas enteras con todo lo que tienen dentro: es la orden para hacer una copia de seguridad de un trabajo en un pendrive. Empieza con un fichero: `xcopy C:\\Proyecto\\leeme.txt E:\\`.',
      explicacion:
        '`xcopy` muestra la ruta de cada fichero que copia y termina con `1 archivo(s) copiado(s)`. Con un solo fichero hace lo mismo que `copy`; su ventaja está en las carpetas, que es lo que viene ahora.',
      comandoSugerido: 'xcopy C:\\Proyecto\\leeme.txt E:\\',
      validador: { t: 'fs', asserts: [{ existe: 'E:\\leeme.txt' }] },
    },
    {
      id: 'm07-t2',
      texto:
        'Ojo con dos detalles. (1) `xcopy Proyecto destino` copia **el contenido** de `Proyecto`, no la carpeta en sí: el destino ya debe llevar el nombre que quieras. (2) Si el destino no existe, `xcopy` pregunta si es un archivo (`F`) o un directorio (`D`). Prueba `xcopy C:\\Proyecto E:\\Prueba` y responde `D`.',
      explicacion:
        'Como `E:\\Prueba` no existía, `xcopy` no sabía si querías un fichero con ese nombre o una carpeta, y preguntó `(F = archivo, D = directorio)`. Al responder `D` creó la carpeta y copió dentro `leeme.txt`. Solo ese: las subcarpetas no se copiaron.',
      comandoSugerido: 'xcopy C:\\Proyecto E:\\Prueba',
      solucion: { comandos: ["xcopy C:\\Proyecto E:\\Prueba"], respuestas: ["D"] },
      validador: { t: 'fs', asserts: [{ existe: 'E:\\Prueba\\leeme.txt' }] },
    },
    {
      id: 'm07-t3',
      texto:
        'Fíjate: solo ha copiado `leeme.txt`. Sin modificadores, `xcopy` no entra en subcarpetas. `/s` copia las subcarpetas **que tienen algo**; `/e` copia **también las vacías**. `/i` evita la pregunta F/D (da por hecho que es carpeta). Escribe `xcopy C:\\Proyecto E:\\Prueba2 /s /i` y mira con `tree E:\\Prueba2 /f` qué falta.',
      explicacion:
        'Esta vez salen 4 ficheros: también los de `docs`, `src` y `src\\util`, y no hubo pregunta gracias a `/i`. Pero en el árbol de `tree` faltan `vacia` e `img\\iconos`: con `/s`, las carpetas vacías se quedan fuera.',
      comandoSugerido: 'xcopy C:\\Proyecto E:\\Prueba2 /s /i',
      solucion: { comandos: ['xcopy C:\\Proyecto E:\\Prueba2 /s /i', 'tree E:\\Prueba2 /f'] },
      validador: {
        t: 'all',
        items: [
          { nombre: 'Copia en E:\\Prueba2', t: 'fs', asserts: [{ existe: 'E:\\Prueba2\\src\\util\\ayuda.txt' }, { noExiste: 'E:\\Prueba2\\vacia' }] },
          { nombre: 'Comprobado con tree', t: 'out', regex: r`^Listado de rutas[\s\S]*ayuda\.txt$`, noContiene: 'vacia', ambito: 'cualquiera' },
        ],
      },
    },
    {
      id: 'm07-t4',
      texto: 'Ahora con `/e`: `xcopy C:\\Proyecto E:\\Prueba3 /e /i`. Esta vez aparecen `vacia` e `img\\iconos`.',
      explicacion:
        'El mensaje dice lo mismo, 4 ficheros, porque las carpetas vacías no tienen ficheros que contar. La diferencia está en el destino: ahora `E:\\Prueba3` tiene también `vacia` e `img\\iconos`. Para una copia de seguridad completa, usa `/e`.',
      comandoSugerido: 'xcopy C:\\Proyecto E:\\Prueba3 /e /i',
      validador: { t: 'fs', asserts: [{ esCarpeta: 'E:\\Prueba3\\vacia' }, { esCarpeta: 'E:\\Prueba3\\img\\iconos' }] },
    },
    {
      id: 'm07-t5',
      texto:
        'Si copias otra vez sobre el mismo destino, `xcopy` pregunta antes de sobrescribir cada fichero (`¿Desea sobrescribir C:\\ruta\\fichero (Sí/No/Todo)?`, se responde con S, N o T). Con `/y` no pregunta. Repite la copia: `xcopy C:\\Proyecto E:\\Prueba3 /e /i /y`.',
      explicacion:
        '`E:\\Prueba3` ya tenía esos ficheros, pero gracias a `/y` no hubo ninguna pregunta: `xcopy` los sobrescribió todos. Es lo que quieres en una copia de seguridad que se repite cada día, sobre todo dentro de un script.',
      comandoSugerido: 'xcopy C:\\Proyecto E:\\Prueba3 /e /i /y',
      validador: { t: 'ran', patron: r`^xcopy\s.*/y`, flags: 'i' },
    },
  ],
  retos: [
    {
      id: 'm07-r1',
      titulo: 'Primera copia',
      enunciado: 'Copia `C:\\Proyecto\\docs\\manual.txt` a la raíz del pendrive `E:\\` usando `xcopy`.',
      validador: {
        t: 'all',
        items: [
          { nombre: 'Usar xcopy', t: 'ran', patron: r`^xcopy\s`, flags: 'i' },
          { nombre: 'manual.txt copiado en E:\\', t: 'fs', asserts: [{ contenido: 'E:\\manual.txt', contiene: 'Manual de usuario' }] },
        ],
      },
      pista1: '`xcopy origen destino`, igual que `copy`. El destino puede ser la raíz de la unidad.',
      pista2: 'Escribe `xcopy C:\\Proyecto\\docs\\manual.txt E:\\`.',
      solucion: { comandos: ['xcopy C:\\Proyecto\\docs\\manual.txt E:\\'] },
    },
    {
      id: 'm07-r2',
      titulo: 'Con subcarpetas',
      enunciado: 'Copia **el contenido** de `C:\\Proyecto` a `E:\\Backup`, incluidas sus subcarpetas con ficheros.',
      validador: {
        t: 'fs',
        asserts: [
          { existe: 'E:\\Backup\\leeme.txt' },
          { existe: 'E:\\Backup\\src\\main.bat' },
          { existe: 'E:\\Backup\\src\\util\\ayuda.txt' },
          { existe: 'E:\\Backup\\docs\\manual.txt' },
        ],
      },
      pista1: 'Sin modificadores, `xcopy` no entra en las subcarpetas. Y si `E:\\Backup` no existe, te preguntará si es archivo o directorio.',
      pista2: 'Escribe `xcopy C:\\Proyecto E:\\Backup /s /i`.',
      solucion: { comandos: ['xcopy C:\\Proyecto E:\\Backup /s /i'] },
    },
    {
      id: 'm07-r3',
      titulo: 'Nada se queda atrás',
      enunciado: 'Haz la misma copia a `E:\\Backup`, pero esta vez deben aparecer **también las carpetas vacías** (`vacia` e `img\\iconos`).',
      validador: {
        t: 'fs',
        asserts: [
          { existe: 'E:\\Backup\\src\\util\\ayuda.txt' },
          { esCarpeta: 'E:\\Backup\\vacia' },
          { esCarpeta: 'E:\\Backup\\img\\iconos' },
        ],
      },
      pista1: '`/s` se salta las carpetas vacías. Hay otro modificador que las incluye.',
      pista2: 'Escribe `xcopy C:\\Proyecto E:\\Backup /e /i`.',
      solucion: { comandos: ['xcopy C:\\Proyecto E:\\Backup /e /i'] },
    },
    {
      id: 'm07-r4',
      titulo: 'Actualizar sin preguntas',
      enunciado:
        'En `E:\\Backup` hay una copia antigua. Vuelve a copiar `C:\\Proyecto` encima (con subcarpetas, también vacías) **sin que `xcopy` pregunte** al sobrescribir.',
      setup: {
        E: { Backup: { 'leeme.txt': 'Proyecto Zion v1. Versión antigua.', docs: { 'manual.txt': 'Manual viejo' } } },
      },
      validador: {
        t: 'all',
        items: [
          { nombre: 'Sin preguntas al sobrescribir', t: 'ran', patron: r`^xcopy\s.*/y`, flags: 'i' },
          {
            nombre: 'Copia actualizada en E:\\Backup',
            t: 'fs',
            asserts: [
              { contenido: 'E:\\Backup\\leeme.txt', contiene: 'Versión nueva' },
              { contenido: 'E:\\Backup\\docs\\manual.txt', contiene: 'Manual de usuario' },
              { esCarpeta: 'E:\\Backup\\vacia' },
            ],
          },
        ],
      },
      pista1: 'Hay un modificador que responde "sí" a todas las preguntas de sobrescribir.',
      pista2: 'Escribe `xcopy C:\\Proyecto E:\\Backup /e /i /y`.',
      solucion: { comandos: ['xcopy C:\\Proyecto E:\\Backup /e /i /y'] },
    },
    {
      id: 'm07-r6',
      titulo: 'Dos entregas',
      enunciado:
        'Hay que llevar al pendrive dos partes de `C:\\Proyecto`, cada una por separado:\n1. Lo que hay en `docs`, a `E:\\Docs`.\n2. Lo que hay en `src`, **con su subcarpeta**, a `E:\\Codigo`.\n\nNo copies nada más.',
      validador: {
        t: 'all',
        items: [
          { nombre: 'docs en E:\\Docs', t: 'fs', asserts: [{ arbolIgual: 'E:\\Docs', esperado: PROYECTO.docs }, { noExiste: 'E:\\leeme.txt' }] },
          { nombre: 'src en E:\\Codigo', t: 'fs', asserts: [{ arbolIgual: 'E:\\Codigo', esperado: PROYECTO.src }, { noExiste: 'E:\\leeme.txt' }] },
        ],
      },
      pista1: 'Son dos órdenes `xcopy`, cada una con su origen y su destino. Una de las dos necesita además copiar subcarpetas.',
      pista2: '`xcopy C:\\Proyecto\\docs E:\\Docs /i` y `xcopy C:\\Proyecto\\src E:\\Codigo /s /i`.',
      solucion: { comandos: ['xcopy C:\\Proyecto\\docs E:\\Docs /i', 'xcopy C:\\Proyecto\\src E:\\Codigo /s /i'] },
    },
    {
      id: 'm07-r7',
      titulo: 'La copia incompleta',
      explorar: true,
      enunciado:
        'La copia de `C:\\Proyecto` en `E:\\Backup` se cortó y le faltan **dos carpetas**.\n1. Compara los dos árboles y averigua cuáles son.\n2. Añádelas, con lo que tengan dentro.\n3. No repitas la copia entera: Trinity ha escrito una nota en `E:\\Backup\\leeme.txt` y se perdería.',
      setup: {
        E: { Backup: { 'leeme.txt': 'Proyecto Zion v2. Nota de Trinity: revisar el manual.', src: PROYECTO.src, vacia: {}, img: {} } },
      },
      validador: {
        t: 'all',
        items: [
          {
            nombre: 'Carpeta con ficheros, recuperada',
            t: 'fs',
            asserts: [
              { arbolIgual: 'E:\\Backup\\docs', esperado: PROYECTO.docs },
              { contenido: 'E:\\Backup\\leeme.txt', contiene: 'Nota de Trinity' },
            ],
          },
          {
            nombre: 'Carpeta vacía, recuperada',
            t: 'fs',
            asserts: [{ esCarpeta: 'E:\\Backup\\img\\iconos' }, { contenido: 'E:\\Backup\\leeme.txt', contiene: 'Nota de Trinity' }],
          },
        ],
      },
      pista1: 'Usa `tree` con ficheros en las dos carpetas. De las que faltan, una tiene un fichero y la otra está vacía: a esa le basta con `md`.',
      pista2: 'Faltan `docs` e `img\\iconos`: `xcopy C:\\Proyecto\\docs E:\\Backup\\docs /i` y `md E:\\Backup\\img\\iconos`.',
      solucion: {
        comandos: ['tree C:\\Proyecto /f', 'tree E:\\Backup /f', 'xcopy C:\\Proyecto\\docs E:\\Backup\\docs /i', 'md E:\\Backup\\img\\iconos'],
      },
    },
    {
      id: 'm07-r8',
      titulo: 'Entrega final',
      enunciado:
        '1. Copia `C:\\Proyecto` completo, también las carpetas vacías, en `E:\\Entrega`.\n2. En la copia, cambia el nombre de `leeme.txt` a `portada.txt`.\n3. Pon `portada.txt` como solo lectura. El proyecto original no debe cambiar.',
      validador: {
        t: 'all',
        items: [
          {
            nombre: 'Copia completa en E:\\Entrega',
            t: 'fs',
            asserts: [
              { arbolIgual: 'E:\\Entrega\\src', esperado: PROYECTO.src },
              { arbolIgual: 'E:\\Entrega\\docs', esperado: PROYECTO.docs },
              { arbolIgual: 'E:\\Entrega\\img', esperado: PROYECTO.img },
              { esCarpeta: 'E:\\Entrega\\vacia' },
              { arbolIgual: 'C:\\Proyecto', esperado: PROYECTO },
            ],
          },
          {
            nombre: 'portada.txt en la copia',
            t: 'fs',
            asserts: [{ esFichero: 'E:\\Entrega\\portada.txt' }, { noExiste: 'E:\\Entrega\\leeme.txt' }],
          },
          {
            nombre: 'portada.txt de solo lectura',
            t: 'fs',
            asserts: [{ attrs: 'E:\\Entrega\\portada.txt', r: true }, { attrs: 'C:\\Proyecto\\leeme.txt', r: false }],
          },
        ],
      },
      pista1: 'Son tres órdenes: una de esta misión, una de la 4 y una de la 6. En `ren`, el nombre nuevo va sin ruta.',
      pista2: '`xcopy C:\\Proyecto E:\\Entrega /e /i`, `ren E:\\Entrega\\leeme.txt portada.txt` y `attrib +r E:\\Entrega\\portada.txt`.',
      solucion: {
        comandos: ['xcopy C:\\Proyecto E:\\Entrega /e /i', 'ren E:\\Entrega\\leeme.txt portada.txt', 'attrib +r E:\\Entrega\\portada.txt'],
      },
    },
    {
      id: 'm07-r5',
      titulo: 'Jefe: copia completa',
      jefe: true,
      enunciado:
        'Haz una copia de seguridad **completa** de `C:\\Proyecto` en `E:\\Backup\\Proyecto`: mismo árbol, mismos ficheros y mismas carpetas vacías. Empiezas en `C:\\Users\\Alumno`.',
      cwd: 'C:\\Users\\Alumno',
      validador: { t: 'fs', asserts: [{ arbolIgual: 'E:\\Backup\\Proyecto', esperado: PROYECTO }] },
      pista1: 'Recuerda que `xcopy` copia el contenido: el destino debe terminar en `\\Proyecto`. Necesitas carpetas vacías y evitar la pregunta F/D.',
      pista2: 'Escribe `xcopy C:\\Proyecto E:\\Backup\\Proyecto /e /i`.',
      solucion: { comandos: ['xcopy C:\\Proyecto E:\\Backup\\Proyecto /e /i'] },
    },
  ],
};
