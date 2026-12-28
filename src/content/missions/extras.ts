// Retos extra: uno por misión, opcional y más difícil, para quien ya la ha completado. Solo piden
// lo aprendido hasta esa misión, sin tutorial ni pistas. Dan una estrella extra (no dan XP).
// El enunciado dice qué se pide y qué se comprueba, nunca cómo hacerlo ni con qué orden (salvo que se valide).

import { type ExtraDef, r } from './types';

const DESCARGA = {
  'cam1_2024.jpg': 'JPG',
  'cam2_2024.jpg': 'JPG',
  'cam12_2024.jpg': 'JPG',
  'cam1_2025.jpg': 'JPG',
  'cam7_2025.jpg': 'JPG',
  'cam10_2025.jpg': 'JPG',
  'cam25_2025.jpg': 'JPG',
  'acta_2024.doc': 'Acta de 2024',
  'acta_2025.doc': 'Acta de 2025',
  Antiguo: {},
  Puerta: {},
};

/** Por id de misión. El id del reto es siempre `<misión>-extra`. */
export const EXTRAS: Record<string, ExtraDef> = {
  m01: {
    id: 'm01-extra',
    titulo: 'Identidad encubierta',
    enunciado:
      'Todo en este orden:\n1. Cambia el prompt para que se vea **exactamente** así, con la carpeta en la que estés:\n\n```\nNeo [C:\\Users\\Alumno]>\n```\n2. Con ese disfraz puesto, muestra la **versión** de Windows, la **fecha** y la **hora**, sin cambiarlas.\n3. No dejes huellas: vuelve al **prompt original** y, por último, **limpia** la pantalla.',
    validador: {
      t: 'seq',
      items: [
        { nombre: 'Prompt de Neo', t: 'prompt', igual: 'Neo [$P]$G' },
        { nombre: 'Versión de Windows', t: 'ran', patron: r`^ver$`, flags: 'i' },
        { nombre: 'Fecha', t: 'ran', patron: r`^date\s*/t$`, flags: 'i' },
        { nombre: 'Hora', t: 'ran', patron: r`^time\s*/t$`, flags: 'i' },
        { nombre: 'Prompt original', t: 'prompt', igual: '$P$G' },
        { nombre: 'Pantalla limpia', t: 'ran', patron: r`^cls$`, flags: 'i' },
      ],
    },
    solucion: { comandos: ['prompt Neo [$P]$G', 'ver', 'date /t', 'time /t', 'prompt', 'cls'] },
  },

  m02: {
    id: 'm02-extra',
    titulo: 'Salto sin red',
    enunciado:
      'Estás en `C:\\Matrix\\Nivel1\\Nivel2\\Tesoro`. En este orden:\n1. Con **una sola orden** y una **ruta relativa**, llega a `C:\\Users\\Alumno\\Documents\\Apuntes de clase`.\n2. Con **una sola orden**, salta a `D:\\Datos\\Fotos`.\n3. Vuelve a los apuntes escribiendo **solo dos caracteres**.\n4. Sin moverte de ahí, lista el contenido de `E:\\Trabajos`.',
    cwd: r`C:\Matrix\Nivel1\Nivel2\Tesoro`,
    validador: {
      t: 'seq',
      items: [
        { nombre: 'Llegar a los apuntes', t: 'ran', patron: r`^(cd|chdir)\s*"?(\.\.\\){4}users\\alumno\\documents\\"?apuntes de clase\\?"?$`, flags: 'i' },
        { nombre: 'Saltar a D:\\Datos\\Fotos', t: 'ran', patron: r`^(cd|chdir)\s+/d\s+"?d:\\datos\\fotos\\?"?$`, flags: 'i' },
        { nombre: 'Volver con dos caracteres', t: 'ran', patron: r`^c:$`, flags: 'i' },
        {
          nombre: 'Listar E:\\Trabajos sin moverte',
          t: 'all',
          items: [
            { t: 'cwd', ruta: r`C:\Users\Alumno\Documents\Apuntes de clase` },
            { t: 'ran', patron: r`^dir\s+"?e:\\trabajos\\?"?$`, flags: 'i' },
            { t: 'out', contiene: 'practica1.txt', ambito: 'ultimo' },
          ],
        },
      ],
    },
    solucion: {
      comandos: [r`cd "..\..\..\..\Users\Alumno\Documents\Apuntes de clase"`, r`cd /d D:\Datos\Fotos`, 'C:', r`dir E:\Trabajos`],
    },
  },

  m03: {
    id: 'm03-extra',
    titulo: 'Plano maestro',
    enunciado:
      'Estás en `C:\\Users\\Alumno` y no te vas a mover: **no puedes usar** `cd` (ni `chdir`) en todo el reto. Si lo usas, pulsa «Reiniciar escenario».\n\nDeja `C:\\Taller` **exactamente** con este árbol (9 carpetas).\n\n```\nC:\\Taller\n└───Sector 7\n    ├───Muelle\n    │   ├───Norte\n    │   └───Sur\n    ├───Nave\n    │   ├───Cabina\n    │   └───Sala de motores\n    └───Refugio\n        └───Agua\n```',
    cwd: r`C:\Users\Alumno`,
    setup: {
      C: {
        Taller: {
          'Sector 5': { Ruinas: { 'restos.txt': 'Restos' } },
          'Sector 7': { Muelle: { Norte: {}, Oeste: { 'grua.txt': 'Fuera de servicio' } }, Nave: {}, Almacen: {} },
        },
      },
    },
    validador: {
      t: 'all',
      items: [
        {
          nombre: 'Árbol de carpetas',
          t: 'fs',
          asserts: [
            {
              arbolIgual: r`C:\Taller`,
              esperado: {
                'Sector 7': { Muelle: { Norte: {}, Sur: {} }, Nave: { Cabina: {}, 'Sala de motores': {} }, Refugio: { Agua: {} } },
              },
            },
          ],
        },
        { nombre: 'Sin usar cd', t: 'nunca', patron: r`^(cd|chdir)\b`, flags: 'i' },
      ],
    },
    solucion: {
      comandos: [
        r`tree C:\Taller /f`,
        r`rd /s /q "C:\Taller\Sector 5"`,
        r`rd /s /q "C:\Taller\Sector 7\Muelle\Oeste"`,
        r`rd "C:\Taller\Sector 7\Almacen"`,
        r`md "C:\Taller\Sector 7\Muelle\Sur"`,
        r`md "C:\Taller\Sector 7\Nave\Cabina"`,
        r`md "C:\Taller\Sector 7\Nave\Sala de motores"`,
        r`md "C:\Taller\Sector 7\Refugio\Agua"`,
      ],
    },
  },

  m04: {
    id: 'm04-extra',
    titulo: 'El cambiazo',
    enunciado:
      'Alguien ha **intercambiado los nombres** de `norte.txt` y `sur.txt`.\n1. Haz que cada fichero tenga el nombre que le corresponde por su contenido.\n2. Guarda en `Backup` una copia de los dos, ya corregidos, con los nombres `norte_ok.txt` y `sur_ok.txt`.\n3. No dejes en `C:\\Trabajo` ningún fichero de más ni pierdas ninguno de los que había.',
    setup: {
      C: { Trabajo: { 'norte.txt': 'Informe del sector SUR: dos centinelas.', 'sur.txt': 'Informe del sector NORTE: todo tranquilo.' } },
    },
    validador: {
      t: 'all',
      items: [
        {
          nombre: 'Nombres corregidos',
          t: 'fs',
          asserts: [
            { contenido: r`C:\Trabajo\norte.txt`, contiene: 'sector NORTE' },
            { contenido: r`C:\Trabajo\sur.txt`, contiene: 'sector SUR' },
          ],
        },
        {
          nombre: 'Copias en Backup',
          t: 'fs',
          asserts: [
            { contenido: r`C:\Trabajo\Backup\norte_ok.txt`, contiene: 'sector NORTE' },
            { contenido: r`C:\Trabajo\Backup\sur_ok.txt`, contiene: 'sector SUR' },
          ],
        },
        {
          nombre: 'Nada de más ni de menos',
          t: 'fs',
          asserts: [
            {
              arbolIgual: r`C:\Trabajo`,
              esperado: {
                'nota.txt': '',
                'secreto.txt': '',
                'plano.txt': '',
                'viejo.txt': '',
                'informe.txt': '',
                'basura.txt': '',
                'borrador.txt': '',
                'norte.txt': '',
                'sur.txt': '',
                Backup: { 'norte_ok.txt': '', 'sur_ok.txt': '' },
                Archivo: {},
              },
            },
          ],
        },
      ],
    },
    solucion: {
      comandos: [
        'type norte.txt',
        'type sur.txt',
        'ren norte.txt temporal.txt',
        'ren sur.txt norte.txt',
        'ren temporal.txt sur.txt',
        r`copy norte.txt Backup\norte_ok.txt`,
        r`copy sur.txt Backup\sur_ok.txt`,
      ],
    },
  },

  m05: {
    id: 'm05-extra',
    titulo: 'Filtro de precisión',
    enunciado:
      'En `C:\\Descarga` hay fotos de cámaras (`cam` + número + `_` + año) y actas. Ordénalas **solo con comodines**: no puedes escribir el nombre completo de ningún fichero (si lo haces, pulsa «Reiniciar escenario»).\n1. Mueve a `Antiguo` **todo** lo de 2024, sea foto o acta.\n2. Mueve a `Puerta` las fotos de 2025 de las cámaras con número de **una sola cifra**.\n3. Borra las demás fotos. `acta_2025.doc` se queda donde está.',
    cwd: r`C:\Descarga`,
    setup: { C: { Descarga: DESCARGA } },
    validador: {
      t: 'all',
      items: [
        {
          nombre: 'Lo de 2024 en Antiguo',
          t: 'fs',
          asserts: [
            {
              arbolIgual: r`C:\Descarga\Antiguo`,
              esperado: { 'cam1_2024.jpg': '', 'cam2_2024.jpg': '', 'cam12_2024.jpg': '', 'acta_2024.doc': '' },
            },
          ],
        },
        { nombre: 'Fotos de 2025 en Puerta', t: 'fs', asserts: [{ arbolIgual: r`C:\Descarga\Puerta`, esperado: { 'cam1_2025.jpg': '', 'cam7_2025.jpg': '' } }] },
        {
          nombre: 'Demás fotos borradas',
          t: 'fs',
          asserts: [
            { existe: r`C:\Descarga\acta_2025.doc` },
            { noExiste: r`C:\Descarga\cam10_2025.jpg` },
            { noExiste: r`C:\Descarga\cam25_2025.jpg` },
          ],
        },
        { nombre: 'Sin escribir nombres completos', t: 'nunca', patron: r`(cam\d+|acta)_\d{4}\.(jpg|doc)`, flags: 'i' },
      ],
    },
    solucion: { comandos: ['move *_2024.* Antiguo', 'move cam?_2025.jpg Puerta', 'del *.jpg'] },
  },

  m06: {
    id: 'm06-extra',
    titulo: 'Segunda infección',
    enunciado:
      'El virus ha vuelto a `E:\\` y se ha extendido a `Fotos`, donde además ha **escondido** las fotos de Trinity.\n1. Elimina **todos** los ficheros del virus: los `.exe` y los `.inf`, en `E:\\` y en `Fotos`.\n2. Deja **visibles** las dos fotos.\n3. Protege el diario: `secreto.txt` debe quedar **oculto y de solo lectura**.\n4. `plano.txt` debe seguir siendo de solo lectura e `informe.txt`, seguir igual.',
    cwd: r`C:\Users\Alumno`,
    setup: {
      E: {
        'copia.exe': { contenido: 'MZ...', attrs: 'hs', exe: 'Te he infectado.' },
        Fotos: {
          'vacaciones.jpg': { contenido: 'JPG', attrs: 'hs' },
          'nave.jpg': { contenido: 'JPG', attrs: 'h' },
          'foto.exe': { contenido: 'MZ...', attrs: 'rhs', exe: 'Te he infectado.' },
          'autorun.inf': { contenido: '[autorun]\nopen=foto.exe', attrs: 'rh' },
        },
      },
    },
    validador: {
      t: 'all',
      items: [
        {
          nombre: 'Virus eliminado',
          t: 'fs',
          asserts: [
            { noExiste: r`E:\virus.exe` },
            { noExiste: r`E:\copia.exe` },
            { noExiste: r`E:\autorun.inf` },
            { noExiste: r`E:\Fotos\foto.exe` },
            { noExiste: r`E:\Fotos\autorun.inf` },
          ],
        },
        {
          nombre: 'Fotos visibles',
          t: 'fs',
          asserts: [
            { attrs: r`E:\Fotos\vacaciones.jpg`, h: false, s: false },
            { attrs: r`E:\Fotos\nave.jpg`, h: false, s: false },
          ],
        },
        { nombre: 'Diario protegido', t: 'fs', asserts: [{ attrs: r`E:\secreto.txt`, h: true, r: true }] },
        {
          nombre: 'plano.txt e informe.txt, igual',
          t: 'fs',
          asserts: [
            { attrs: r`E:\plano.txt`, r: true, h: false },
            { attrs: r`E:\informe.txt`, r: false, h: false },
          ],
        },
      ],
    },
    solucion: {
      comandos: [
        'E:',
        'attrib',
        'attrib -r -h -s *.exe',
        'attrib -r -h -s *.inf',
        'del *.exe',
        'del *.inf',
        'attrib +h +r secreto.txt',
        'cd Fotos',
        'attrib -r -h -s *.*',
        'del *.exe',
        'del *.inf',
      ],
    },
  },

  m07: {
    id: 'm07-extra',
    titulo: 'Dos copias, dos criterios',
    enunciado:
      'Trabaja desde `C:\\Users\\Alumno`, **sin usar** `cd` (si lo usas, pulsa «Reiniciar escenario»). En el pendrive hay una copia vieja en `E:\\Completa`.\n1. `E:\\Completa` debe quedar **idéntica** a `C:\\Proyecto`: mismos ficheros, mismas carpetas y **nada de más**.\n2. En `E:\\Textos`, copia **solo los `.txt`** de `C:\\Proyecto`, cada uno en su subcarpeta y **sin carpetas vacías**.\n3. Marca `E:\\Completa\\leeme.txt` como **solo lectura**.',
    cwd: r`C:\Users\Alumno`,
    setup: {
      E: { Completa: { 'leeme.txt': 'Proyecto Zion v1. Versión antigua.', 'obsoleto.txt': 'Esto ya no sirve', viejo: { 'plan.txt': 'Plan antiguo' } } },
    },
    validador: {
      t: 'all',
      items: [
        {
          nombre: 'E:\\Completa idéntica',
          t: 'fs',
          asserts: [
            {
              arbolIgual: r`E:\Completa`,
              esperado: {
                'leeme.txt': '',
                src: { 'main.bat': '', util: { 'ayuda.txt': '' } },
                docs: { 'manual.txt': '' },
                vacia: {},
                img: { iconos: {} },
              },
            },
            { contenido: r`E:\Completa\leeme.txt`, contiene: 'Versión nueva' },
          ],
        },
        {
          nombre: 'Solo los .txt en E:\\Textos',
          t: 'fs',
          asserts: [
            {
              arbolIgual: r`E:\Textos`,
              esperado: { 'leeme.txt': '', src: { util: { 'ayuda.txt': '' } }, docs: { 'manual.txt': '' } },
            },
          ],
        },
        { nombre: 'leeme.txt de solo lectura', t: 'fs', asserts: [{ attrs: r`E:\Completa\leeme.txt`, r: true }] },
        { nombre: 'Sin usar cd', t: 'nunca', patron: r`^(cd|chdir)\b`, flags: 'i' },
      ],
    },
    solucion: {
      comandos: [
        r`rd /s /q E:\Completa`,
        r`xcopy C:\Proyecto E:\Completa /e /i`,
        r`xcopy C:\Proyecto\*.txt E:\Textos /s /i`,
        r`attrib +r E:\Completa\leeme.txt`,
      ],
    },
  },

  m08: {
    id: 'm08-extra',
    titulo: 'La agenda de Madrid',
    enunciado:
      'Crea `madrid.txt` a partir de `agenda.txt`, sin escribir los contactos a mano:\n1. La primera línea debe ser `CONTACTOS DE MADRID`.\n2. Debajo, **solo** los contactos de Madrid (esté escrito como esté), en **orden alfabético**.\n3. La última línea debe ser `FIN`.\n\nNo puede quedar en `C:\\Datos` ningún otro fichero nuevo.',
    validador: {
      t: 'all',
      items: [
        {
          nombre: 'Contenido de madrid.txt',
          t: 'fs',
          asserts: [
            {
              contenido: r`C:\Datos\madrid.txt`,
              lineas: ['CONTACTOS DE MADRID', 'Niobe - Madrid - 600111222', 'Seraph - madrid - 600555666', 'Switch - Madrid - 600999000', 'FIN'],
            },
          ],
        },
        {
          nombre: 'Ningún otro fichero nuevo',
          t: 'fs',
          asserts: [
            { arbolIgual: r`C:\Datos`, esperado: { 'nombres.txt': '', 'agenda.txt': '', 'largo.txt': '', 'madrid.txt': '' } },
          ],
        },
        { nombre: 'Contactos no escritos a mano', t: 'nunca', patron: r`^echo\b.*\b600\d`, flags: 'i' },
      ],
    },
    setup: {
      C: {
        Datos: {
          'agenda.txt': [
            'Switch - Madrid - 600999000',
            'Link - Sevilla - 600333444',
            'Seraph - madrid - 600555666',
            'Dozer - Valencia - 600777888',
            'Niobe - Madrid - 600111222',
          ].join('\n'),
        },
      },
    },
    solucion: {
      comandos: ['echo CONTACTOS DE MADRID > madrid.txt', 'type agenda.txt | find /i "madrid" | sort >> madrid.txt', 'echo FIN >> madrid.txt'],
    },
  },

  m09: {
    id: 'm09-extra',
    titulo: 'Cierre del turno',
    enunciado:
      'Crea `cierre.bat` en `C:\\Scripts`. La carpeta `Cierre` ya existe. Al ejecutarlo:\n1. Mueve a `Cierre` **todos** los `.log` que haya en ese momento.\n2. Crea `Cierre\\resumen.txt`: en la primera línea, `CIERRE DEL TURNO`; después, la **fecha** y el **listado** de la carpeta `Cierre`.\n3. En pantalla se ve **solo** `Turno cerrado`.\n\nSe probará con ficheros `.log` distintos y ejecutándolo más de una vez.',
    setup: { C: { Scripts: { Cierre: {}, 'red.log': 'Red estable', 'nave.log': 'Motores en marcha' } } },
    validador: {
      t: 'script',
      ruta: r`C:\Scripts\cierre.bat`,
      casos: [
        {
          fsAdicional: { C: { Scripts: { 'red.log': 'Red estable', 'nave.log': 'Motores en marcha' } } },
          salidaEsperada: ['Turno cerrado'],
          modo: 'igual',
          efectosFs: [
            { noExiste: r`C:\Scripts\red.log` },
            { noExiste: r`C:\Scripts\nave.log` },
            { existe: r`C:\Scripts\Cierre\red.log` },
            { contenido: r`C:\Scripts\Cierre\resumen.txt`, regex: r`^CIERRE DEL TURNO\s*\n\s*04/12/2026[\s\S]*nave\.log[\s\S]*red\.log` },
          ],
        },
        {
          fsAdicional: {
            C: { Scripts: { 'motor.log': 'Motor 3 averiado', Cierre: { 'resumen.txt': 'RESUMEN DE AYER\n' } } },
          },
          salidaEsperada: ['Turno cerrado'],
          modo: 'igual',
          efectosFs: [
            { noExiste: r`C:\Scripts\motor.log` },
            { contenido: r`C:\Scripts\Cierre\resumen.txt`, regex: r`^CIERRE DEL TURNO\s*\n\s*04/12/2026[\s\S]*motor\.log` },
          ],
        },
      ],
    },
    solucion: {
      comandos: ['notepad cierre.bat', 'cierre'],
      ficheros: {
        [r`C:\Scripts\cierre.bat`]: [
          '@echo off',
          'move *.log Cierre > nul',
          r`echo CIERRE DEL TURNO > Cierre\resumen.txt`,
          r`date /t >> Cierre\resumen.txt`,
          r`dir Cierre >> Cierre\resumen.txt`,
          'echo Turno cerrado',
        ].join('\n'),
      },
    },
  },

  m10: {
    id: 'm10-extra',
    titulo: 'Oficina de reclutamiento',
    enunciado:
      'Crea `recluta.bat`, que recibe **dos parámetros**: un nombre y una nave. Por ejemplo, `recluta Neo Logos`:\n1. Pregunta `Rango: ` y espera la respuesta.\n2. Crea la carpeta de la nave y dentro un fichero con el nombre del recluta (`Logos\\Neo.txt`) con **tres líneas**: `Nombre: Neo`, `Nave: Logos` y `Rango: ` con el rango escrito.\n3. **Añade** a `registro.txt` la línea `Neo - Logos`, sin borrar lo que ya hubiera.\n4. Termina mostrando `Alta de Neo completada`.',
    validador: {
      t: 'script',
      ruta: r`C:\Fabrica\recluta.bat`,
      casos: [
        {
          args: ['Neo', 'Logos'],
          stdin: ['Piloto'],
          salidaEsperada: ['Alta de Neo completada'],
          modo: 'contiene',
          efectosFs: [
            { contenido: r`C:\Fabrica\Logos\Neo.txt`, lineas: ['Nombre: Neo', 'Nave: Logos', 'Rango: Piloto'] },
            { contenido: r`C:\Fabrica\registro.txt`, contiene: 'Neo - Logos' },
          ],
        },
        {
          args: ['Niobe', 'Nabucodonosor'],
          stdin: ['Capitana de nave'],
          fsAdicional: { C: { Fabrica: { 'registro.txt': 'Morfeo - Zion\n' } } },
          salidaEsperada: ['Alta de Niobe completada'],
          modo: 'contiene',
          efectosFs: [
            {
              contenido: r`C:\Fabrica\Nabucodonosor\Niobe.txt`,
              lineas: ['Nombre: Niobe', 'Nave: Nabucodonosor', 'Rango: Capitana de nave'],
            },
            { contenido: r`C:\Fabrica\registro.txt`, lineas: ['Morfeo - Zion', 'Niobe - Nabucodonosor'] },
          ],
        },
      ],
    },
    solucion: {
      comandos: ['notepad recluta.bat', 'recluta Neo Logos'],
      respuestas: ['Piloto'],
      ficheros: {
        [r`C:\Fabrica\recluta.bat`]: [
          '@echo off',
          'set /p rango=Rango: ',
          'md %2',
          r`echo Nombre: %1 > %2\%1.txt`,
          r`echo Nave: %2 >> %2\%1.txt`,
          r`echo Rango: %rango% >> %2\%1.txt`,
          'echo %1 - %2 >> registro.txt',
          'echo Alta de %1 completada',
        ].join('\n'),
      },
    },
  },

  m11: {
    id: 'm11-extra',
    titulo: 'Copia a prueba de fallos',
    enunciado:
      'Crea `guarda.bat`, que copia en la carpeta `Copias` (ya existe) el fichero que recibe como parámetro. Debe estar preparado para todo:\n1. Sin parámetro, muestra `Uso: guarda fichero`.\n2. Si el fichero no existe, muestra `No existe` y su nombre.\n3. Si **ya hay una copia** con ese nombre, pregunta `Sobrescribir (s/n): `. Solo con `s` o `S` se copia; con cualquier otra respuesta, o si solo se pulsa Enter, muestra `Cancelado` y no toca la copia.\n4. Si copia, muestra `Guardado`.\n\nEn cada caso se ve **solo** su mensaje (además de la pregunta).',
    setup: { C: { Scripts: { Copias: {} } } },
    validador: {
      t: 'all',
      items: [
        { nombre: 'Pregunta Sobrescribir (s/n)', t: 'fs', asserts: [{ contenido: r`C:\Scripts\guarda.bat`, regex: r`set\s+/p\s+\w+=\s*Sobrescribir \(s/n\):` }] },
        {
          nombre: 'Responde bien en cada caso',
          t: 'script',
          ruta: r`C:\Scripts\guarda.bat`,
          casos: [
            { salidaEsperada: ['Uso: guarda fichero'], modo: 'igual' },
            { args: ['fantasma.txt'], salidaEsperada: ['No existe fantasma.txt'], modo: 'igual' },
            {
              args: ['mapa.txt'],
              fsAdicional: { C: { Scripts: { 'mapa.txt': 'Mapa nuevo' } } },
              salidaEsperada: ['Guardado'],
              modo: 'igual',
              efectosFs: [{ contenido: r`C:\Scripts\Copias\mapa.txt`, igual: 'Mapa nuevo' }],
            },
            ...['s', 'S'].map((tecla) => ({
              args: ['plan.txt'],
              stdin: [tecla],
              fsAdicional: { C: { Scripts: { 'plan.txt': 'Plan nuevo', Copias: { 'plan.txt': 'Plan viejo' } } } },
              salidaEsperada: ['Guardado'],
              modo: 'contiene' as const,
              noContiene: ['Cancelado', 'copiado'],
              efectosFs: [{ contenido: r`C:\Scripts\Copias\plan.txt`, igual: 'Plan nuevo' }],
            })),
            ...['n', ''].map((respuesta) => ({
              args: ['plan.txt'],
              stdin: [respuesta],
              fsAdicional: { C: { Scripts: { 'plan.txt': 'Plan nuevo', Copias: { 'plan.txt': 'Plan viejo' } } } },
              salidaEsperada: ['Cancelado'],
              modo: 'contiene' as const,
              noContiene: ['Guardado', 'copiado'],
              efectosFs: [{ contenido: r`C:\Scripts\Copias\plan.txt`, igual: 'Plan viejo' }],
            })),
          ],
        },
      ],
    },
    solucion: {
      comandos: ['notepad guarda.bat', 'guarda leeme.txt'],
      ficheros: {
        [r`C:\Scripts\guarda.bat`]: [
          '@echo off',
          'if "%1"=="" goto uso',
          'if not exist %1 goto falta',
          r`if not exist Copias\%1 goto copiar`,
          'set /p r=Sobrescribir (s/n): ',
          'if /i "%r%"=="s" goto copiar',
          'echo Cancelado',
          'goto fin',
          ':copiar',
          'copy %1 Copias > nul',
          'echo Guardado',
          'goto fin',
          ':uso',
          'echo Uso: guarda fichero',
          'goto fin',
          ':falta',
          'echo No existe %1',
          ':fin',
        ].join('\n'),
      },
    },
  },

  m12: {
    id: 'm12-extra',
    titulo: 'El cartero de Zion',
    enunciado:
      'En `Buzon` hay mensajes `.txt` mezclados. Reparte el correo con **dos scripts** en `C:\\Scripts`:\n1. `reparte.bat` recorre con `for` **todos** los `.txt` de `Buzon` y, para cada uno, llama a `clasifica.bat`. Al final muestra `Correo repartido`.\n2. `clasifica.bat` recibe un fichero: si contiene la palabra `Zion` (escrita como sea), lo **mueve** a la carpeta `Zion`; si no, a `Otros`.\n\nLas carpetas ya existen. En pantalla se ve **solo** `Correo repartido`. Se probará con mensajes que no conoces.',
    setup: {
      C: {
        Scripts: {
          Buzon: {
            'carta1.txt': 'Reunión en Zion a medianoche.',
            'carta2.txt': 'Compra pilas para la nave.',
            'carta3.txt': 'Las puertas de ZION se cierran a las diez.',
          },
          Zion: {},
          Otros: {},
        },
      },
    },
    validador: {
      t: 'all',
      items: [
        {
          nombre: 'for que llama a clasifica.bat',
          t: 'fs',
          asserts: [
            { contenido: r`C:\Scripts\reparte.bat`, regex: r`for\s+%%[a-z]\s+in\s+\([^)]*\*` },
            { contenido: r`C:\Scripts\reparte.bat`, regex: r`call\s+"?(\.\\)?clasifica(\.bat)?"?\s+"?%%[a-z]` },
          ],
        },
        {
          nombre: 'Correo bien repartido',
          t: 'script',
          ruta: r`C:\Scripts\reparte.bat`,
          casos: [
            {
              fsAdicional: {
                C: { Scripts: { Buzon: { 'aviso.txt': 'Nos vemos en zion.', 'lista.txt': 'Cables y tornillos.', 'dibujo.md': 'Zion' } } },
              },
              salidaEsperada: ['Correo repartido'],
              modo: 'igual',
              efectosFs: [
                { existe: r`C:\Scripts\Zion\aviso.txt` },
                { noExiste: r`C:\Scripts\Buzon\aviso.txt` },
                { existe: r`C:\Scripts\Otros\lista.txt` },
                { noExiste: r`C:\Scripts\Buzon\lista.txt` },
                { existe: r`C:\Scripts\Zion\carta1.txt` },
                { existe: r`C:\Scripts\Otros\carta2.txt` },
                { existe: r`C:\Scripts\Zion\carta3.txt` },
                { existe: r`C:\Scripts\Buzon\dibujo.md` },
              ],
            },
          ],
        },
      ],
    },
    solucion: {
      comandos: ['notepad clasifica.bat', 'notepad reparte.bat', 'reparte'],
      ficheros: {
        [r`C:\Scripts\clasifica.bat`]: [
          '@echo off',
          'find /i "zion" %1 > nul',
          'if errorlevel 1 goto otros',
          'move %1 Zion > nul',
          'goto fin',
          ':otros',
          'move %1 Otros > nul',
          ':fin',
        ].join('\n'),
        [r`C:\Scripts\reparte.bat`]: ['@echo off', r`for %%i in (Buzon\*.txt) do call clasifica.bat %%i`, 'echo Correo repartido'].join('\n'),
      },
    },
  },

  m13: {
    id: 'm13-extra',
    titulo: 'Protocolo Zion',
    enunciado:
      'Crea `protocolo.bat` en `C:\\Zion`, que al ejecutarlo:\n1. Con `for`, haga `ping` (1 mensaje) a `nabucodonosor`, `oraculo` y `logos`, en ese orden, y muestre **solo** una línea por cada una: `nabucodonosor: en linea` o `oraculo: sin respuesta`, según contesten.\n2. Cree `informe.txt` con el **nombre del equipo** en la primera línea y, debajo, todas las líneas con la palabra **alerta** (escrita como sea) de los ficheros de `Registros`.\n3. Pregunte `Cerrar agentes` y acepte **S** o **N**, en mayúscula o en minúscula. Con **S**, cierre por la fuerza todos los procesos que empiecen por `agente` y muestre `Agentes cerrados`; con **N**, muestre `Agentes vigilados`.\n\nAparte de la pregunta y de esos mensajes, no debe verse nada más.',
    validador: {
      t: 'all',
      items: [
        {
          nombre: 'for y cierre por la fuerza',
          t: 'fs',
          asserts: [
            { contenido: r`C:\Zion\protocolo.bat`, regex: r`for\s+%%[a-z]\s+in\s+\(` },
            { contenido: r`C:\Zion\protocolo.bat`, regex: r`taskkill(?=[^\n]*/f)(?=[^\n]*/im\s+"?agente)` },
          ],
        },
        {
          nombre: 'El script hace todo lo pedido',
          t: 'script',
          ruta: r`C:\Zion\protocolo.bat`,
          casos: [
            {
              stdin: ['s'],
              fsAdicional: { C: { Zion: { Registros: { 'jueves.txt': '09:00 Todo en orden\n09:10 aLeRtA: centinelas\n' } } } },
              salidaEsperada: ['nabucodonosor: en linea', 'oraculo: sin respuesta', 'logos: en linea', 'Agentes cerrados'],
              modo: 'contiene',
              noContiene: ['Agentes vigilados', 'Haciendo ping', 'Correcto:', 'Paquetes'],
              efectosFs: [
                {
                  contenido: r`C:\Zion\informe.txt`,
                  regex: r`^AULA-PC\s*\n(?![\s\S]*Todo en orden)(?=[\s\S]*agente en logos)(?=[\s\S]*puerta trasera)(?=[\s\S]*rastreador)(?=[\s\S]*centinelas)`,
                },
              ],
            },
            {
              stdin: ['n'],
              salidaEsperada: ['nabucodonosor: en linea', 'oraculo: sin respuesta', 'logos: en linea', 'Agentes vigilados'],
              modo: 'contiene',
              noContiene: ['Agentes cerrados', 'Haciendo ping', 'Correcto:'],
            },
          ],
        },
      ],
    },
    solucion: {
      comandos: ['notepad protocolo.bat', 'protocolo'],
      respuestas: ['s'],
      ficheros: {
        [r`C:\Zion\protocolo.bat`]: [
          '@echo off',
          'for %%n in (nabucodonosor oraculo logos) do ping -n 1 %%n > nul && echo %%n: en linea || echo %%n: sin respuesta',
          'hostname > informe.txt',
          r`findstr /i alerta Registros\*.txt >> informe.txt`,
          'choice /c sn /m "Cerrar agentes"',
          'if errorlevel 2 goto no',
          'taskkill /im agente* /f > nul',
          'echo Agentes cerrados',
          'goto fin',
          ':no',
          'echo Agentes vigilados',
          ':fin',
        ].join('\n'),
      },
    },
  },
};
