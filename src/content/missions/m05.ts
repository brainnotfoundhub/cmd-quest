import { type MissionDef, r } from './types';

// Misión 5 · Comodines (GDD 11.6)
// [Suposición] No hay ficheros cuyo nombre sea más corto que el patrón con `?`
// (p. ej. no existe `foto.jpg` ni `log1.txt`). Así la simplificación del GDD 7.3
// ("? es exactamente un carácter") da el mismo resultado que Windows real, donde
// un `?` justo antes del punto también puede no coincidir con nada.
export const m05: MissionDef = {
  id: 'm05',
  numero: 5,
  titulo: 'Comodines',
  introduccion: 'Hay demasiados ficheros para ir de uno en uno. Los comodines te dejan trabajar con muchos a la vez.',
  comandosNuevos: ['*', '?'],
  cwdInicial: 'C:\\Galeria',
  baseFs: {
    C: {
      Users: { Alumno: { Documents: {}, Pictures: {}, Desktop: {} } },
      Galeria: {
        'foto1.jpg': 'JPG1',
        'foto2.jpg': 'JPG2',
        'foto10.jpg': 'JPG10',
        'informe1.doc': 'Informe 1',
        'informe2.doc': 'Informe 2',
        'informe10.doc': 'Informe 10',
        'log01.txt': 'Arranque correcto',
        'log02.txt': 'Conexión perdida',
        'log123.txt': 'Registro antiguo',
        'leeme.txt': 'Galería de pruebas',
        'a.tmp': '',
        'b.tmp': '',
        'cache.tmp': 'caché',
        Fotos: {},
        Docs: {},
        Archivo: {},
        Logs: {},
      },
    },
  },
  tutorial: [
    {
      id: 'm05-t1',
      texto: 'Los **comodines** sirven para trabajar con muchos ficheros a la vez sin escribir sus nombres uno a uno. El asterisco `*` significa "cualquier cosa" (cero o más caracteres). `dir *.txt` lista solo los ficheros que acaban en `.txt`. Pruébalo.',
      explicacion:
        'Solo han salido los 4 ficheros que acaban en `.txt`: `leeme.txt` y los tres `log`. Las fotos, los `.doc` y las carpetas no aparecen porque no encajan con el patrón `*.txt`. El resumen de abajo cuenta solo lo que se ha listado.',
      comandoSugerido: 'dir *.txt',
      validador: { t: 'ran', patron: r`^dir\s+\*\.txt$`, flags: 'i' },
    },
    {
      id: 'm05-t2',
      texto:
        'La interrogación `?` vale por **un solo carácter**. `dir foto?.jpg` muestra `foto1.jpg` y `foto2.jpg`, pero no `foto10.jpg` (ahí hay dos caracteres). Compruébalo.',
      explicacion:
        'Han salido `foto1.jpg` y `foto2.jpg`, pero **no** `foto10.jpg`: el `?` ocupa exactamente un carácter, y en `foto10` hay dos (`1` y `0`). Si quisieras las tres, usarías `foto*.jpg`.',
      comandoSugerido: 'dir foto?.jpg',
      validador: { t: 'ran', patron: r`^dir\s+foto\?\.jpg$`, flags: 'i' },
    },
    {
      id: 'm05-t3',
      texto: '`*.*` significa "todos los ficheros". Escribe `dir *.*`. Cuidado: con `del *.*` borrarías todo (por eso CMD pregunta antes).',
      explicacion:
        '`*.*` encaja con **todo**: ficheros de cualquier extensión y también las carpetas (`Archivo`, `Docs`, `Fotos`, `Logs`). Es lo mismo que escribir `dir` solo. Por eso es tan peligroso con `del`: no deja nada fuera.',
      comandoSugerido: 'dir *.*',
      validador: { t: 'ran', patron: r`^dir\s+\*\.\*$`, flags: 'i' },
    },
    {
      id: 'm05-t4',
      texto: 'Los comodines funcionan con `copy`, `move`, `del` y `ren`. Copia todas las fotos a la carpeta `Fotos`: `copy *.jpg Fotos`.',
      explicacion:
        'CMD lista cada fichero que copia (`foto1.jpg`, `foto10.jpg`, `foto2.jpg`) y al final dice cuántos: `3 archivo(s) copiado(s).` Con una sola orden has copiado los tres. Con cien fotos, la orden sería exactamente la misma.',
      comandoSugerido: 'copy *.jpg Fotos',
      validador: {
        t: 'fs',
        asserts: [
          { existe: 'C:\\Galeria\\Fotos\\foto1.jpg' },
          { existe: 'C:\\Galeria\\Fotos\\foto2.jpg' },
          { existe: 'C:\\Galeria\\Fotos\\foto10.jpg' },
        ],
      },
    },
    {
      id: 'm05-t5',
      texto: 'Con `ren` puedes cambiar la extensión de muchos ficheros a la vez: `ren *.tmp *.old`. Hazlo y mira el resultado con `dir`.',
      explicacion:
        '`ren` no escribe nada, pero `dir` lo confirma: `a.tmp`, `b.tmp` y `cache.tmp` ahora acaban en `.old`. El `*` del nombre nuevo significa «deja el nombre como estaba»; solo cambia la extensión.',
      comandoSugerido: 'ren *.tmp *.old',
      solucion: { comandos: ['ren *.tmp *.old', 'dir'] },
      validador: {
        t: 'all',
        items: [
          {
            nombre: 'Ficheros .tmp cambiados a .old',
            t: 'fs',
            asserts: [{ existe: 'C:\\Galeria\\a.old' }, { existe: 'C:\\Galeria\\cache.old' }, { noExiste: 'C:\\Galeria\\a.tmp' }],
          },
          { nombre: 'Comprobado con dir', t: 'out', regex: r`\bcache\.old$`, flags: 'i', ambito: 'cualquiera' },
        ],
      },
    },
  ],
  retos: [
    {
      id: 'm05-r1',
      titulo: 'Solo fotos',
      enunciado: 'Lista **solo** los ficheros `.jpg` de la carpeta.',
      validador: {
        t: 'all',
        items: [
          { nombre: 'Pedir solo los .jpg', t: 'ran', patron: r`^dir\s+"?[^"\s]*\*\.jpg"?$`, flags: 'i' },
          { nombre: 'Fotos en pantalla', t: 'out', contiene: 'foto10.jpg', ambito: 'ultimo' },
        ],
      },
      pista1: 'Con `*` delante de la extensión eliges todos los ficheros de un tipo.',
      pista2: 'Escribe `dir *.jpg`.',
      solucion: { comandos: ['dir *.jpg'] },
    },
    {
      id: 'm05-r2',
      titulo: 'Documentos al cajón',
      enunciado: 'Copia **todos** los `.doc` a la carpeta `Docs`.',
      validador: {
        t: 'fs',
        asserts: [
          { existe: 'C:\\Galeria\\Docs\\informe1.doc' },
          { existe: 'C:\\Galeria\\Docs\\informe2.doc' },
          { existe: 'C:\\Galeria\\Docs\\informe10.doc' },
          { existe: 'C:\\Galeria\\informe1.doc' },
        ],
      },
      pista1: 'Igual que en el tutorial con las fotos, pero cambiando la extensión y la carpeta.',
      pista2: 'Escribe `copy *.doc Docs`.',
      solucion: { comandos: ['copy *.doc Docs'] },
    },
    {
      id: 'm05-r3',
      titulo: 'Fuera temporales',
      enunciado: 'Borra todos los ficheros `.tmp` **sin tocar el resto**.',
      validador: {
        t: 'fs',
        asserts: [
          { noExiste: 'C:\\Galeria\\a.tmp' },
          { noExiste: 'C:\\Galeria\\b.tmp' },
          { noExiste: 'C:\\Galeria\\cache.tmp' },
          { existe: 'C:\\Galeria\\leeme.txt' },
          { existe: 'C:\\Galeria\\foto1.jpg' },
          { existe: 'C:\\Galeria\\informe1.doc' },
        ],
      },
      pista1: 'El comodín tiene que fijar la extensión para no llevarse por delante otros ficheros.',
      pista2: 'Escribe `del *.tmp`.',
      solucion: { comandos: ['del *.tmp'] },
    },
    {
      id: 'm05-r4',
      titulo: 'Un solo carácter',
      enunciado:
        'Mueve a `Archivo` los informes cuyo número tiene **exactamente una cifra** (`informe1.doc` e `informe2.doc`). `informe10.doc` se queda donde está.',
      validador: {
        t: 'fs',
        asserts: [
          { existe: 'C:\\Galeria\\Archivo\\informe1.doc' },
          { existe: 'C:\\Galeria\\Archivo\\informe2.doc' },
          { noExiste: 'C:\\Galeria\\informe1.doc' },
          { noExiste: 'C:\\Galeria\\informe2.doc' },
          { existe: 'C:\\Galeria\\informe10.doc' },
          { noExiste: 'C:\\Galeria\\Archivo\\informe10.doc' },
        ],
      },
      pista1: '`*` cogería también `informe10.doc`. Necesitas el comodín que vale por un solo carácter.',
      pista2: 'Escribe `move informe?.doc Archivo`.',
      solucion: { comandos: ['move informe?.doc Archivo'] },
    },
    {
      id: 'm05-r6',
      titulo: 'Informes en texto',
      enunciado:
        'El programa de Morfeo solo abre ficheros `.txt`.\n1. Con **una sola orden**, cambia la extensión de todos los `.doc` a `.txt`.\n2. Con **otra**, mueve los tres informes a `Docs`. Los demás `.txt` se quedan en `C:\\Galeria`.',
      validador: {
        t: 'all',
        items: [
          {
            nombre: 'Extensión cambiada con una orden',
            t: 'all',
            items: [
              { t: 'ran', patron: r`^(ren|rename)\s.*[*?]`, flags: 'i' },
              {
                t: 'fs',
                asserts: ['Galeria', 'Galeria\\Docs'].flatMap((c) => ['1', '2', '10'].map((n) => ({ noExiste: `C:\\${c}\\informe${n}.doc` }))),
              },
            ],
          },
          {
            nombre: 'Informes en Docs con una orden',
            t: 'all',
            items: [
              { t: 'ran', patron: r`^move\s.*[*?]`, flags: 'i' },
              {
                t: 'fs',
                asserts: [
                  { arbolIgual: 'C:\\Galeria\\Docs', esperado: { 'informe1.txt': '', 'informe2.txt': '', 'informe10.txt': '' } },
                  { existe: 'C:\\Galeria\\leeme.txt' },
                  { existe: 'C:\\Galeria\\log01.txt' },
                  { existe: 'C:\\Galeria\\log123.txt' },
                ],
              },
            ],
          },
        ],
      },
      pista1: '`ren` acepta comodines en los dos nombres. Para mover, el comodín debe coincidir solo con los informes, no con todos los `.txt`.',
      pista2: '`ren *.doc *.txt` y después `move informe*.txt Docs`.',
      solucion: { comandos: ['ren *.doc *.txt', 'move informe*.txt Docs'] },
    },
    {
      id: 'm05-r7',
      titulo: 'Fotos disfrazadas',
      explorar: true,
      enunciado:
        'Las fotos de la cámara (`cam1`, `cam2` y `cam15`) se han guardado con la extensión `.txt` por error. Si lees una, verás que dentro pone `JPG`.\n1. Devuélveles la extensión `.jpg` sin tocar los demás `.txt`.\n2. Mueve **solo las fotos de la cámara** a la carpeta `Fotos`.',
      setup: { C: { Galeria: { 'cam1.txt': 'JPG', 'cam2.txt': 'JPG', 'cam15.txt': 'JPG' } } },
      validador: {
        t: 'all',
        items: [
          {
            nombre: 'Extensión .jpg recuperada',
            t: 'fs',
            asserts: [
              ...['Galeria', 'Galeria\\Fotos'].flatMap((c) => ['1', '2', '15'].map((n) => ({ noExiste: `C:\\${c}\\cam${n}.txt` }))),
              { existe: 'C:\\Galeria\\leeme.txt' },
              { existe: 'C:\\Galeria\\log01.txt' },
              { existe: 'C:\\Galeria\\log123.txt' },
            ],
          },
          {
            nombre: 'Solo esas fotos en Fotos',
            t: 'fs',
            asserts: [{ arbolIgual: 'C:\\Galeria\\Fotos', esperado: { 'cam1.jpg': '', 'cam2.jpg': '', 'cam15.jpg': '' } }],
          },
        ],
      },
      pista1: 'Todas empiezan por `cam`: con esas letras y un `*` las separas de los demás ficheros, tanto para `ren` como para `move`.',
      pista2: '`ren cam*.txt *.jpg` y después `move cam*.jpg Fotos`.',
      solucion: { comandos: ['type cam1.txt', 'ren cam*.txt *.jpg', 'move cam*.jpg Fotos'] },
    },
    {
      id: 'm05-r8',
      titulo: 'Limpieza de copias',
      enunciado:
        'En `C:\\Galeria` sobran copias `.bak`.\n1. Borra **con una sola orden** las copias numeradas, `copia1.bak` y `copia2.bak`.\n2. Guarda en `Archivo` una **copia** de los `.bak` que quedan. Los originales siguen en su sitio.',
      setup: { C: { Galeria: { 'copia1.bak': 'Copia 1', 'copia2.bak': 'Copia 2', 'copia_final.bak': 'Copia final', 'plan.bak': 'Plan' } } },
      validador: {
        t: 'all',
        items: [
          {
            nombre: 'Numeradas borradas con una orden',
            t: 'all',
            items: [
              { t: 'ran', patron: r`^(del|erase)\s.*[*?]`, flags: 'i' },
              {
                t: 'fs',
                asserts: [
                  { noExiste: 'C:\\Galeria\\copia1.bak' },
                  { noExiste: 'C:\\Galeria\\copia2.bak' },
                  { existe: 'C:\\Galeria\\copia_final.bak' },
                  { existe: 'C:\\Galeria\\plan.bak' },
                ],
              },
            ],
          },
          {
            nombre: 'Copia de las demás en Archivo',
            t: 'fs',
            asserts: [
              { arbolIgual: 'C:\\Galeria\\Archivo', esperado: { 'copia_final.bak': '', 'plan.bak': '' } },
              { existe: 'C:\\Galeria\\copia_final.bak' },
              { existe: 'C:\\Galeria\\plan.bak' },
            ],
          },
        ],
      },
      pista1: 'Con `copia*.bak` borrarías también `copia_final.bak`. Usa el comodín que vale por un solo carácter.',
      pista2: '`del copia?.bak` y después `copy *.bak Archivo`.',
      solucion: { comandos: ['del copia?.bak', 'copy *.bak Archivo'] },
    },
    {
      id: 'm05-r9',
      titulo: 'Cada cosa en su carpeta',
      enunciado:
        '1. Crea en `C:\\Galeria` las carpetas `Imagenes` y `Textos`.\n2. Mueve todos los `.jpg` a la primera y todos los `.txt` a la segunda.\n3. Los demás ficheros se quedan donde están.',
      validador: {
        t: 'all',
        items: [
          {
            nombre: 'Fotos en Imagenes',
            t: 'fs',
            asserts: [
              { arbolIgual: 'C:\\Galeria\\Imagenes', esperado: { 'foto1.jpg': '', 'foto2.jpg': '', 'foto10.jpg': '' } },
              { noExiste: 'C:\\Galeria\\foto1.jpg' },
              { noExiste: 'C:\\Galeria\\foto2.jpg' },
              { noExiste: 'C:\\Galeria\\foto10.jpg' },
            ],
          },
          {
            nombre: 'Textos en Textos',
            t: 'fs',
            asserts: [
              { arbolIgual: 'C:\\Galeria\\Textos', esperado: { 'leeme.txt': '', 'log01.txt': '', 'log02.txt': '', 'log123.txt': '' } },
              { noExiste: 'C:\\Galeria\\leeme.txt' },
              { noExiste: 'C:\\Galeria\\log01.txt' },
              { noExiste: 'C:\\Galeria\\log02.txt' },
              { noExiste: 'C:\\Galeria\\log123.txt' },
              { existe: 'C:\\Galeria\\informe1.doc' },
              { existe: 'C:\\Galeria\\cache.tmp' },
            ],
          },
        ],
      },
      pista1: 'Crea primero las dos carpetas. Después basta una orden con comodín para cada tipo de fichero.',
      pista2: '`md Imagenes`, `md Textos`, `move *.jpg Imagenes` y `move *.txt Textos`.',
      solucion: { comandos: ['md Imagenes', 'md Textos', 'move *.jpg Imagenes', 'move *.txt Textos'] },
    },
    {
      id: 'm05-r5',
      titulo: 'Jefe: limpieza de registros',
      jefe: true,
      enunciado:
        'Deja en `Logs` **solo** los registros con nombre `log` + **dos cifras** + `.txt` (`log01.txt`, `log02.txt`), **movidos** (no copiados). `log123.txt` se queda en `C:\\Galeria`. Además, borra todos los `.tmp`.',
      validador: {
        t: 'all',
        items: [
          {
            nombre: 'Registros movidos a Logs',
            t: 'fs',
            asserts: [
              { existe: 'C:\\Galeria\\Logs\\log01.txt' },
              { existe: 'C:\\Galeria\\Logs\\log02.txt' },
              { noExiste: 'C:\\Galeria\\log01.txt' },
              { noExiste: 'C:\\Galeria\\log02.txt' },
              { existe: 'C:\\Galeria\\log123.txt' },
              { noExiste: 'C:\\Galeria\\Logs\\log123.txt' },
              { noExiste: 'C:\\Galeria\\Logs\\leeme.txt' },
            ],
          },
          {
            nombre: 'Ficheros .tmp borrados',
            t: 'fs',
            asserts: [
              { noExiste: 'C:\\Galeria\\a.tmp' },
              { noExiste: 'C:\\Galeria\\b.tmp' },
              { noExiste: 'C:\\Galeria\\cache.tmp' },
            ],
          },
        ],
      },
      pista1: 'Dos `?` seguidos valen por dos caracteres. Y recuerda: mover no es copiar.',
      pista2: '`move log??.txt Logs` y después `del *.tmp`.',
      solucion: { comandos: ['move log??.txt Logs', 'del *.tmp'] },
    },
  ],
};
