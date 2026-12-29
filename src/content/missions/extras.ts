// Retos extra: uno por misión, opcional y más difícil, para quien ya la ha completado. Solo piden
// lo aprendido hasta esa misión, sin tutorial ni pistas. Dan una estrella extra (no dan XP).
// El enunciado dice qué se pide y qué se comprueba, nunca cómo hacerlo ni con qué orden (salvo que se valide).

import { type ExtraDef, type SeedNode, r } from './types';

/** Bytes de relleno: en estos ficheros importa el tamaño que enseña `dir`, no lo que dicen. */
const bytes = (n: number) => 'x'.repeat(n);

const llave = (mtime: string) => ({ 'llave.txt': { contenido: 'Llave', mtime } });

/** Expresión para un prompt exacto. Los signos que CMD admite tal cual valen escritos a mano o con su código. */
function disfraz(formato: string): string {
  const signos: Record<string, string> = { ' ': r`(\s|\$[Ss])`, $Q: r`(\$[Qq]|=)`, $C: r`(\$[Cc]|\()`, $F: r`(\$[Ff]|\))` };
  const codigo = (p: string) => r`\$` + (/[A-Z]/.test(p[1]) ? `[${p[1]}${p[1].toLowerCase()}]` : p[1].replace('$', r`\$`));
  const partes = formato.match(/\$.|[^$]/g) ?? [];
  return r`^[Pp][Rr][Oo][Mm][Pp][Tt]\s+` + partes.map((p) => signos[p] ?? (p[0] === '$' ? codigo(p) : p.replace(/[[\]]/, r`\$&`))).join('') + '$';
}

const ayudaDe = (orden: string) => r`^(help\s+${orden}|${orden}\s*/\?)$`;

const DESCARGA = {
  ...Object.fromEntries(
    ['1_2024', '2_2024', '12_2024', '3_2023', '14_2023', '1_2025', '7_2025', '10_2025', '25_2025', '101_2025', '330_2025'].map((n) => [`cam${n}.jpg`, 'JPG']),
  ),
  'acta_2023.doc': 'Acta de 2023',
  'acta_2024.doc': 'Acta de 2024',
  'acta_2025.doc': 'Acta de 2025',
  'log_ene01.txt': 'Enero, día 1',
  'log_ene15.txt': 'Enero, día 15',
  'log_ene_resumen.txt': 'Resumen de enero',
  'log_feb02.txt': 'Febrero, día 2',
  'web_inicio.htm': '<h1>Inicio</h1>',
  'web_mapa.htm': '<h1>Mapa</h1>',
  'portada.htm': '<h1>Portada</h1>',
  't1.tmp': '',
  't2.tmp': '',
  't15.tmp': 'No borrar',
  't_final.tmp': 'No borrar',
  Antiguo: {},
  Puerta: {},
  Patio: {},
};

const FICHAS = [
  ['Logos', 'Switch', 'activo'],
  ['Icaro', 'Apoc', 'activo'],
  ['Logos', 'Dozer', 'baja'],
  ['Osiris', 'Link', 'activo'],
  ['Icaro', 'Niobe', 'activo'],
  ['Osiris', 'Cypher', 'baja'],
  ['Logos', 'Seraph', 'activo'],
];

/** Carpetas de m03 que hay que repetir en otro disco, sin sus ficheros. */
const MODELO = {
  Puente: { Timon: { 'rumbo.txt': 'Zion' }, Radar: { Antena: {} } },
  Bodega: { 'Carga pesada': { 'cajas.txt': 'Doce cajas' }, Frio: {}, 'lista.txt': 'Lista' },
  'Sala de maquinas': { Motor: { Izquierdo: {}, Derecho: { 'averia.txt': 'Revisar' } } },
};

/** m07: copia de Trinity (versiones antiguas y tres novedades) y cómo queda C:\Proyecto con esas novedades. */
const RED = { 'conexion.bat': '@echo off\necho Conectando con Zion', 'equipos.txt': 'Logos, Icaro, Osiris' };
const EQUIPO = {
  'leeme.txt': 'Proyecto Zion v1. Copia de Trinity.',
  src: { 'main.bat': '@echo off\necho Version vieja', util: { 'ayuda.txt': 'Ayuda antigua' }, red: RED },
  docs: { 'manual.txt': 'Manual viejo', 'plano.txt': 'Plano de la nave' },
  img: { iconos: { 'logo.ico': 'ICO' } },
};
const AMPLIADO = { ...EQUIPO, vacia: {} };

const AGENDA = [
  'Switch - Madrid - 600999000',
  'Link - Sevilla - 600333444',
  'Seraph - madrid - 600555666',
  'Dozer - Valencia - 600777888',
  'Apoc - MADRID - 600121212',
  'Tanque - Bilbao - 600343434',
  'Niobe - Madrid - 600111222',
  'Cypher - Sevilla - 600565656',
];

/** m09: borra lo que ya había escrito, no encuentra a todos, no ordena y tiene órdenes mal escritas. */
const INFORME_ROTO = [
  'echo off',
  'rme Informe de la nave',
  'echo INFORME DE LA NAVE > informe.txt',
  'date /t > informe.txt',
  'type tripulacion.txt | find "activo" > informe.txt',
  'echo Informe guardado > informe.txt',
  'pausa',
].join('\n');

const MADRID = ['CONTACTOS DE MADRID', 'Apoc - MADRID - 600121212', 'Niobe - Madrid - 600111222', 'Seraph - madrid - 600555666', 'Switch - Madrid - 600999000', 'FIN'];
const INTRUSOS = [
  '02:41 Smith ACCESO DENEGADO',
  '05:12 smith Acceso denegado',
  '11:30 Smith Acceso denegado',
  '19:08 SMITH ACCESO DENEGADO',
];
const REGISTRO = [
  '08:15 Trinity Acceso permitido',
  INTRUSOS[2],
  '09:02 Morfeo Acceso denegado',
  INTRUSOS[0],
  '10:44 Smith Acceso permitido',
  '12:00 Niobe Acceso permitido',
  INTRUSOS[3],
  '03:33 Brown ACCESO DENEGADO',
  '07:21 Tanque Acceso permitido',
  INTRUSOS[1],
  '16:50 smith Acceso permitido',
  '21:17 Jones Acceso denegado',
];
/** Expresión para esas líneas, una detrás de otra (valen espacios al final de cada una). */
const enLineas = (ls: readonly string[]) => ls.map((l) => l + r`[ \t]*\r?\n`).join('');

/** Por id de misión. El id del reto es siempre `<misión>-extra`. Están pensados para unos 15 minutos o más. */
export const EXTRAS: Record<string, ExtraDef> = {
  m01: {
    id: 'm01-extra',
    titulo: 'Identidad encubierta',
    enunciado:
      'Todo en este orden:\n\n1. Muestra la ayuda **de cada una** de estas tres órdenes, que tendrás que identificar: la que dibuja la **estructura de carpetas** de una unidad, la que **ordena** la salida y la que **suspende** un archivo por lotes.\n\n2. Ponte estos cinco disfraces, uno detrás de otro. El prompt debe quedar **exactamente** así:\n\n```\nNeo [C:\\Users\\Alumno]>\n```\n```\n<Smith> (C)>\n```\n```\nZion | 29/12/2026 | 10:15:30,25>\n```\n```\nSaldo = 100$>\n```\n```\nTrinity & Neo\nC:\\Users\\Alumno>\n```\nLa carpeta, la letra de la unidad, la fecha y la hora tienen que **cambiar solas**.\n\n3. Con el último disfraz puesto, muestra la **versión** de Windows, la **fecha** y la **hora**, sin cambiarlas.\n\n4. No dejes huellas: vuelve al **prompt original** y, por último, **limpia** la pantalla.',
    validador: {
      t: 'seq',
      items: [
        { nombre: 'Ayuda: estructura de carpetas', t: 'ran', patron: ayudaDe('tree'), flags: 'i' },
        { nombre: 'Ayuda: ordenar la salida', t: 'ran', patron: ayudaDe('sort'), flags: 'i' },
        { nombre: 'Ayuda: suspender un lote', t: 'ran', patron: ayudaDe('pause'), flags: 'i' },
        { nombre: 'Disfraz de Neo', t: 'ran', patron: disfraz('Neo [$P]$G') },
        { nombre: 'Disfraz de Smith', t: 'ran', patron: disfraz('$LSmith$G $C$N$F$G') },
        { nombre: 'Disfraz de Zion', t: 'ran', patron: disfraz('Zion $B $D $B $T$G') },
        { nombre: 'Disfraz del saldo', t: 'ran', patron: disfraz('Saldo $Q 100$$$G') },
        { nombre: 'Disfraz de dos líneas', t: 'ran', patron: disfraz('Trinity $A Neo$_$P$G') },
        { nombre: 'Versión de Windows', t: 'ran', patron: r`^ver$`, flags: 'i' },
        { nombre: 'Fecha', t: 'ran', patron: r`^date\s*/t$`, flags: 'i' },
        { nombre: 'Hora', t: 'ran', patron: r`^time\s*/t$`, flags: 'i' },
        { nombre: 'Prompt original', t: 'prompt', igual: '$P$G' },
        { nombre: 'Pantalla limpia', t: 'ran', patron: r`^cls$`, flags: 'i' },
      ],
    },
    solucion: {
      comandos: [
        'help',
        'help tree',
        'help sort',
        'help pause',
        'prompt /?',
        'prompt Neo [$P]$G',
        'prompt $LSmith$G ($N)$G',
        'prompt Zion $B $D $B $T$G',
        'prompt Saldo = 100$$$G',
        'prompt Trinity $A Neo$_$P$G',
        'ver',
        'date /t',
        'time /t',
        'prompt',
        'cls',
      ],
    },
  },

  m02: {
    id: 'm02-extra',
    titulo: 'Salto sin red',
    enunciado:
      'Estás en `C:\\Matrix\\Nivel1\\Nivel2\\Tesoro`. En este orden:\n\n1. Con **una sola orden** y una **ruta relativa**, llega aquí:\n\n```\nC:\\Users\\Alumno\\Documents\\Apuntes de clase\n```\n\n2. Con **una sola orden**, salta a `D:\\Datos\\Fotos`.\n\n3. Vuelve a los apuntes escribiendo **solo dos caracteres**.\n\n4. Sin moverte de ahí, lista el contenido de `E:\\Trabajos`.\n\n5. Dentro de `D:\\Rastro` hay seis carpetas con un `clave.txt`. El bueno es el que **más ocupa**. Entra en su carpeta y, estando en ella, muestra la **hora** sin cambiarla.\n\n6. En esa carpeta, el nombre del otro fichero te dice a qué carpeta de `E:\\` tienes que ir. Allí hay tres cofres con una `llave.txt`. La buena es la **más antigua**. Entra en su cofre y, estando en él, muestra la **fecha** sin cambiarla.\n\n7. Desde el cofre, con **una sola orden** y una **ruta relativa**, llega a `E:\\Musica\\Nave vieja`.\n\n8. Vuelve a los apuntes escribiendo **solo dos caracteres** y, con **una sola orden** y una **ruta relativa**, sube a `C:\\Users`.',
    cwd: r`C:\Matrix\Nivel1\Nivel2\Tesoro`,
    setup: {
      D: {
        Rastro: {
          Rojo: {
            Norte: { 'clave.txt': bytes(1240), 'sigue_en_Pozos.txt': 'Pista' },
            Sur: { 'clave.txt': bytes(986), 'sigue_en_Cofres.txt': 'Pista' },
          },
          Verde: {
            Norte: { 'clave.txt': bytes(1024), 'sigue_en_Torres.txt': 'Pista' },
            Sur: { 'clave.txt': bytes(1402), 'sigue_en_Torres.txt': 'Pista' },
          },
          Azul: {
            Norte: { 'clave.txt': bytes(1420), 'sigue_en_Pozos.txt': 'Pista' },
            Sur: { 'clave.txt': bytes(142), 'sigue_en_Cofres.txt': 'Pista' },
          },
        },
      },
      E: {
        Cofres: { 'Cofre 1': llave('2017-02-11T09:00:00'), 'Cofre 2': llave('2018-05-20T09:00:00'), 'Cofre 3': llave('2016-10-01T09:00:00') },
        Pozos: { 'Cofre 1': llave('2021-03-02T09:00:00'), 'Cofre 2': llave('2019-11-28T09:00:00'), 'Cofre 3': llave('2019-12-05T09:00:00') },
        Torres: { 'Cofre 1': llave('2015-01-30T09:00:00'), 'Cofre 2': llave('2022-08-14T09:00:00'), 'Cofre 3': llave('2020-06-09T09:00:00') },
        Musica: { 'Nave vieja': { 'himno.mp3': 'MP3' }, 'Nave nueva': {} },
      },
    },
    validador: {
      t: 'seq',
      items: [
        { nombre: 'Llegar a los apuntes', t: 'ran', patron: r`^(cd|chdir)\s*"?(\.\.\\){4}users\\alumno\\documents\\"?apuntes de clase\\?"?$`, flags: 'i' },
        { nombre: 'Saltar a D:\\Datos\\Fotos', t: 'ran', patron: r`^(cd|chdir)\s+/d\s+"?d:\\datos\\fotos\\?"?$`, flags: 'i' },
        { nombre: 'Volver con dos caracteres', t: 'ran', patron: r`^c:$`, flags: 'i', en: r`C:\Users\Alumno\Documents\Apuntes de clase` },
        {
          nombre: 'Listar E:\\Trabajos sin moverte',
          t: 'all',
          items: [
            { t: 'ran', patron: r`^dir\s+"?e:\\trabajos\\?"?$`, flags: 'i', en: r`C:\Users\Alumno\Documents\Apuntes de clase` },
            { t: 'out', contiene: 'practica1.txt', ambito: 'cualquiera' },
          ],
        },
        { nombre: 'Hora junto a la clave buena', t: 'ran', patron: r`^time\s*/t$`, flags: 'i', en: r`D:\Rastro\Azul\Norte` },
        { nombre: 'Fecha junto a la llave buena', t: 'ran', patron: r`^date\s*/t$`, flags: 'i', en: r`E:\Pozos\Cofre 2` },
        { nombre: 'Del cofre a Nave vieja', t: 'ran', patron: r`^(cd|chdir)\s*"?\.\.\\\.\.\\musica\\"?nave vieja\\?"?$`, flags: 'i', en: r`E:\Musica\Nave vieja` },
        { nombre: 'Otra vez a los apuntes', t: 'ran', patron: r`^c:$`, flags: 'i', en: r`C:\Users\Alumno\Documents\Apuntes de clase` },
        { nombre: 'Subir a C:\\Users', t: 'ran', patron: r`^(cd|chdir)\s*"?\.\.\\\.\.\\\.\.\\?"?$`, flags: 'i', en: r`C:\Users` },
      ],
    },
    solucion: {
      comandos: [
        r`cd "..\..\..\..\Users\Alumno\Documents\Apuntes de clase"`,
        r`cd /d D:\Datos\Fotos`,
        'C:',
        r`dir E:\Trabajos`,
        r`dir D:\Rastro`,
        ...['Rojo', 'Verde', 'Azul'].flatMap((c) => ['Norte', 'Sur'].map((s) => `dir D:\\Rastro\\${c}\\${s}`)),
        r`cd /d D:\Rastro\Azul\Norte`,
        'time /t',
        r`dir E:\Pozos`,
        r`dir "E:\Pozos\Cofre 1"`,
        r`dir "E:\Pozos\Cofre 2"`,
        r`dir "E:\Pozos\Cofre 3"`,
        r`cd /d "E:\Pozos\Cofre 2"`,
        'date /t',
        r`cd "..\..\Musica\Nave vieja"`,
        'C:',
        r`cd ..\..\..`,
      ],
    },
  },

  m03: {
    id: 'm03-extra',
    titulo: 'Plano maestro',
    enunciado:
      'Estás en `C:\\Users\\Alumno` y no te vas a mover: **no puedes usar** `cd` (ni `chdir`) en todo el reto. Si lo usas, pulsa «Reiniciar escenario».\n\n1. Deja `C:\\Taller` **exactamente** con este árbol (9 carpetas).\n\n```\nC:\\Taller\n└───Sector 7\n    ├───Muelle\n    │   ├───Norte\n    │   └───Sur\n    ├───Nave\n    │   ├───Cabina\n    │   └───Sala de motores\n    └───Refugio\n        └───Agua\n```\n\n2. En `D:\\Almacen`, borra **todas** las carpetas que no guarden ningún fichero, ni directamente ni en sus subcarpetas. Las que sí guardan alguno se quedan, y los ficheros no se tocan.\n\n3. Crea `E:\\Copia` con **las mismas carpetas** que hay dentro de `C:\\Modelo`, con los mismos nombres y en el mismo sitio, pero **sin ficheros**. `C:\\Modelo` no debe cambiar.',
    cwd: r`C:\Users\Alumno`,
    setup: {
      C: {
        Taller: {
          'Sector 5': { Ruinas: { 'restos.txt': 'Restos' } },
          'Sector 7': { Muelle: { Norte: {}, Oeste: { 'grua.txt': 'Fuera de servicio' } }, Nave: {}, Almacen: {} },
        },
        Modelo: MODELO,
      },
      D: {
        Almacen: {
          Nave1: { Caja: {}, Estante: { Alto: {}, Bajo: { 'tornillos.txt': 'Tornillos' } } },
          Nave2: { Rincon: { Fondo: {} } },
          Nave3: { 'inventario.txt': 'Inventario', Zona: { A: {}, B: {} } },
          Nave4: { Pasillo: { Puerta: { 'llave.txt': 'Llave' }, Ventana: {} } },
        },
      },
      E: {},
    },
    validador: {
      t: 'all',
      items: [
        {
          nombre: 'Árbol de C:\\Taller',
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
        {
          nombre: 'D:\\Almacen sin carpetas vacías',
          t: 'fs',
          asserts: [
            {
              arbolIgual: r`D:\Almacen`,
              esperado: {
                Nave1: { Estante: { Bajo: { 'tornillos.txt': '' } } },
                Nave3: { 'inventario.txt': '' },
                Nave4: { Pasillo: { Puerta: { 'llave.txt': '' } } },
              },
            },
          ],
        },
        {
          nombre: 'Carpetas de C:\\Modelo en E:\\Copia',
          t: 'fs',
          asserts: [
            {
              arbolIgual: r`E:\Copia`,
              esperado: {
                Puente: { Timon: {}, Radar: { Antena: {} } },
                Bodega: { 'Carga pesada': {}, Frio: {} },
                'Sala de maquinas': { Motor: { Izquierdo: {}, Derecho: {} } },
              },
            },
            { arbolIgual: r`C:\Modelo`, esperado: MODELO },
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
        r`tree D:\Almacen /f`,
        r`rd D:\Almacen\Nave1\Caja`,
        r`rd D:\Almacen\Nave1\Estante\Alto`,
        r`rd /s /q D:\Almacen\Nave2`,
        r`rd /s /q D:\Almacen\Nave3\Zona`,
        r`rd D:\Almacen\Nave4\Pasillo\Ventana`,
        r`tree C:\Modelo /f`,
        r`md E:\Copia\Puente\Timon`,
        r`md E:\Copia\Puente\Radar\Antena`,
        r`md "E:\Copia\Bodega\Carga pesada"`,
        r`md E:\Copia\Bodega\Frio`,
        r`md "E:\Copia\Sala de maquinas\Motor\Izquierdo"`,
        r`md "E:\Copia\Sala de maquinas\Motor\Derecho"`,
        r`tree E:\Copia /f`,
      ],
    },
  },

  m04: {
    id: 'm04-extra',
    titulo: 'El cambiazo',
    enunciado:
      'Alguien ha revuelto los ficheros de `C:\\Trabajo`. Los nombres mienten: manda lo que hay escrito dentro.\n\n1. `norte.txt`, `sur.txt` y `este.txt` tienen **los nombres cambiados** entre sí. Haz que cada uno tenga el que le corresponde por su contenido.\n\n2. Guarda en `Backup` una copia de los tres, ya corregidos: `norte_ok.txt`, `sur_ok.txt` y `este_ok.txt`.\n\n3. En `Registro` hay siete fichas de tripulantes. Crea dentro una carpeta **por cada nave** y mueve a ella las fichas de sus tripulantes en **activo**, cada una con el **nombre del tripulante** (por ejemplo, `Registro\\Nabuco\\Tanque.txt`). Borra las fichas de quienes estén de **baja**.\n\n4. Morfeo ha dejado instrucciones en `Archivo\\orden.txt`. Cúmplelas.\n\n5. No dejes en `C:\\Trabajo` ningún fichero ni carpeta de más, ni pierdas nada de lo que había.',
    setup: {
      C: {
        Trabajo: {
          'norte.txt': 'Informe del sector SUR: dos centinelas.',
          'sur.txt': 'Informe del sector ESTE: la puerta está abierta.',
          'este.txt': 'Informe del sector NORTE: todo tranquilo.',
          Archivo: {
            'orden.txt':
              'Orden de Morfeo:\n- Borra basura.txt.\n- viejo.txt debe llamarse historia.txt y estar en Archivo.\n- Deja en Archivo una copia de plano.txt con el nombre plano_2026.txt.\n- No borres esta orden.\n',
          },
          Registro: Object.fromEntries(FICHAS.map(([nave, nombre, estado], i) => [`ficha${i + 1}.txt`, `Nave: ${nave}\nTripulante: ${nombre}\nEstado: ${estado}\n`])),
        },
      },
    },
    validador: {
      t: 'all',
      items: [
        {
          nombre: 'Nombres corregidos',
          t: 'fs',
          asserts: ['norte', 'sur', 'este'].map((n) => ({ contenido: r`C:\Trabajo` + `\\${n}.txt`, contiene: `sector ${n.toUpperCase()}` })),
        },
        {
          nombre: 'Copias en Backup',
          t: 'fs',
          asserts: ['norte', 'sur', 'este'].map((n) => ({ contenido: r`C:\Trabajo\Backup` + `\\${n}_ok.txt`, contiene: `sector ${n.toUpperCase()}` })),
        },
        {
          nombre: 'Fichas en la carpeta de su nave',
          t: 'fs',
          asserts: [
            {
              arbolIgual: r`C:\Trabajo\Registro`,
              esperado: { Logos: { 'Switch.txt': '', 'Seraph.txt': '' }, Icaro: { 'Apoc.txt': '', 'Niobe.txt': '' }, Osiris: { 'Link.txt': '' } },
            },
            ...FICHAS.filter(([, , estado]) => estado === 'activo').map(([nave, nombre]) => ({
              contenido: r`C:\Trabajo\Registro` + `\\${nave}\\${nombre}.txt`,
              contiene: `Tripulante: ${nombre}`,
            })),
          ],
        },
        {
          nombre: 'Orden de Morfeo cumplida',
          t: 'fs',
          asserts: [
            { noExiste: r`C:\Trabajo\basura.txt` },
            { noExiste: r`C:\Trabajo\viejo.txt` },
            { contenido: r`C:\Trabajo\Archivo\historia.txt`, contiene: 'Documento del año pasado' },
            { contenido: r`C:\Trabajo\Archivo\plano_2026.txt`, contiene: 'Plano de la nave' },
            { existe: r`C:\Trabajo\Archivo\orden.txt` },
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
                'informe.txt': '',
                'borrador.txt': '',
                'norte.txt': '',
                'sur.txt': '',
                'este.txt': '',
                Backup: { 'norte_ok.txt': '', 'sur_ok.txt': '', 'este_ok.txt': '' },
                Archivo: { 'orden.txt': '', 'historia.txt': '', 'plano_2026.txt': '' },
                Registro: { Logos: { 'Switch.txt': '', 'Seraph.txt': '' }, Icaro: { 'Apoc.txt': '', 'Niobe.txt': '' }, Osiris: { 'Link.txt': '' } },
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
        'type este.txt',
        'ren norte.txt temporal.txt',
        'ren este.txt norte.txt',
        'ren sur.txt este.txt',
        'ren temporal.txt sur.txt',
        r`copy norte.txt Backup\norte_ok.txt`,
        r`copy sur.txt Backup\sur_ok.txt`,
        r`copy este.txt Backup\este_ok.txt`,
        ...FICHAS.map((_, i) => r`type Registro\ficha` + `${i + 1}.txt`),
        ...['Logos', 'Icaro', 'Osiris'].map((n) => `md Registro\\${n}`),
        ...FICHAS.map(([nave, nombre, estado], i) =>
          estado === 'baja' ? `del Registro\\ficha${i + 1}.txt` : `move Registro\\ficha${i + 1}.txt Registro\\${nave}\\${nombre}.txt`,
        ),
        r`type Archivo\orden.txt`,
        'del basura.txt',
        r`move viejo.txt Archivo\historia.txt`,
        r`copy plano.txt Archivo\plano_2026.txt`,
      ],
    },
  },

  m05: {
    id: 'm05-extra',
    titulo: 'Filtro de precisión',
    enunciado:
      'En `C:\\Descarga` hay fotos de cámaras (`cam` + número + `_` + año), actas, registros, páginas y temporales. Ordénalo todo **solo con comodines**: no puedes escribir el nombre de **ningún fichero**, ni siquiera sin su extensión (si lo haces, pulsa «Reiniciar escenario»).\n\n1. Crea dentro de `Antiguo` las carpetas `2023` y `2024` y mueve a cada una **todo** lo de su año, sea foto o acta.\n\n2. De las fotos de 2025, mueve a `Puerta` las de cámaras con número de **una cifra** y a `Patio` las de **dos cifras**. Borra las de **tres cifras**.\n\n3. Crea la carpeta `Enero` y **copia** en ella los registros `log_ene` que acaban en **dos cifras**. Los originales se quedan.\n\n4. Cambia la extensión de las páginas que empiezan por `web_`: de `.htm` a `.html`.\n\n5. Borra los `.tmp` cuyo nombre es una `t` y **una sola cifra**.\n\n6. Todo lo demás se queda como está.',
    cwd: r`C:\Descarga`,
    setup: { C: { Descarga: DESCARGA } },
    validador: {
      t: 'all',
      items: [
        {
          nombre: 'Años 2023 y 2024 en Antiguo',
          t: 'fs',
          asserts: [
            {
              arbolIgual: r`C:\Descarga\Antiguo`,
              esperado: {
                '2023': { 'cam3_2023.jpg': '', 'cam14_2023.jpg': '', 'acta_2023.doc': '' },
                '2024': { 'cam1_2024.jpg': '', 'cam2_2024.jpg': '', 'cam12_2024.jpg': '', 'acta_2024.doc': '' },
              },
            },
          ],
        },
        {
          nombre: 'Fotos de 2025 repartidas',
          t: 'fs',
          asserts: [
            { arbolIgual: r`C:\Descarga\Puerta`, esperado: { 'cam1_2025.jpg': '', 'cam7_2025.jpg': '' } },
            { arbolIgual: r`C:\Descarga\Patio`, esperado: { 'cam10_2025.jpg': '', 'cam25_2025.jpg': '' } },
            { noExiste: r`C:\Descarga\cam101_2025.jpg` },
            { noExiste: r`C:\Descarga\cam330_2025.jpg` },
          ],
        },
        {
          nombre: 'Registros copiados en Enero',
          t: 'fs',
          asserts: [
            { arbolIgual: r`C:\Descarga\Enero`, esperado: { 'log_ene01.txt': '', 'log_ene15.txt': '' } },
            { existe: r`C:\Descarga\log_ene01.txt` },
            { existe: r`C:\Descarga\log_ene15.txt` },
          ],
        },
        {
          nombre: 'Páginas web_ con extensión .html',
          t: 'fs',
          asserts: [{ existe: r`C:\Descarga\web_inicio.html` }, { existe: r`C:\Descarga\web_mapa.html` }, { existe: r`C:\Descarga\portada.htm` }],
        },
        {
          nombre: 'Temporales de una cifra borrados',
          t: 'fs',
          asserts: [
            { noExiste: r`C:\Descarga\t1.tmp` },
            { noExiste: r`C:\Descarga\t2.tmp` },
            { existe: r`C:\Descarga\t15.tmp` },
            { existe: r`C:\Descarga\t_final.tmp` },
          ],
        },
        {
          nombre: 'Todo lo demás, como estaba',
          t: 'fs',
          asserts: [
            { existe: r`C:\Descarga\acta_2025.doc` },
            { existe: r`C:\Descarga\log_ene_resumen.txt` },
            { existe: r`C:\Descarga\log_feb02.txt` },
            { existe: r`C:\Descarga\portada.htm` },
            { existe: r`C:\Descarga\t15.tmp` },
            { existe: r`C:\Descarga\t_final.tmp` },
          ],
        },
        {
          nombre: 'Sin escribir nombres de ficheros',
          t: 'nunca',
          patron: r`(cam\d+|acta)_\d{4}|log_ene(\d\d|_resumen)|log_feb\d\d|web_(inicio|mapa)|portada|\bt(\d+|_final)\b`,
          flags: 'i',
        },
      ],
    },
    solucion: {
      comandos: [
        'dir',
        r`md Antiguo\2023`,
        r`md Antiguo\2024`,
        r`move *_2023.* Antiguo\2023`,
        r`move *_2024.* Antiguo\2024`,
        'move cam?_2025.jpg Puerta',
        'move cam??_2025.jpg Patio',
        'del cam???_2025.jpg',
        'md Enero',
        'dir log_ene??.txt',
        'copy log_ene??.txt Enero',
        'ren web_*.htm *.html',
        'dir t?.tmp',
        'del t?.tmp',
        'dir',
      ],
    },
  },

  m06: {
    id: 'm06-extra',
    titulo: 'Segunda infección',
    enunciado:
      'El virus ha vuelto al pendrive, y esta vez se disfraza. Hay un `autorun.inf` escondido en `E:\\`, en `Fotos`, en `Musica` y en `Trabajos`. En cada uno, la línea `open=` dice **qué fichero de su carpeta es el virus**, se llame como se llame.\n\n1. Elimina los **cuatro** ficheros del virus.\n\n2. Guarda una prueba: el `autorun.inf` de `Trabajos` debe quedar en `C:\\Pruebas` (créala) con el nombre `prueba.txt`, **oculto y de solo lectura**. Los otros tres, elimínalos. En el pendrive no puede quedar ninguno.\n\n3. El virus ha **escondido** las tres fotos de Trinity. Déjalas **visibles**.\n\n4. Protege el diario: `secreto.txt` debe quedar **oculto y de solo lectura**.\n\n5. Todo lo demás es de Trinity y debe seguir ahí. `plano.txt` e `instalador.exe` tienen que seguir siendo de solo lectura, e `informe.txt`, seguir igual.',
    cwd: r`C:\Users\Alumno`,
    setup: {
      E: {
        Fotos: {
          'vacaciones.jpg': { contenido: 'JPG', attrs: 'hs' },
          'nave.jpg': { contenido: 'JPG', attrs: 'h' },
          'zion.jpg': { contenido: 'JPG', attrs: 'rhs' },
          'playa.jpg': { contenido: 'MZ...', attrs: 'rh' },
          'autorun.inf': { contenido: '[autorun]\nopen=playa.jpg\n', attrs: 'rh' },
        },
        Musica: {
          'intro.mp3': 'MP3',
          'himno.mp3': { contenido: 'MZ...', attrs: 'rhs' },
          'final.mp3': 'MP3',
          'autorun.inf': { contenido: '[autorun]\nopen=himno.mp3\n', attrs: 'hs' },
        },
        Trabajos: {
          'practica.txt': 'Práctica de Trinity',
          'instalador.exe': { contenido: 'MZ', attrs: 'r', exe: 'Instalador del aula.' },
          'apuntes.txt': { contenido: 'MZ...', attrs: 'r' },
          'autorun.inf': { contenido: '[autorun]\nopen=apuntes.txt\n', attrs: 'rhs' },
        },
      },
    },
    validador: {
      t: 'all',
      items: [
        {
          nombre: 'Los cuatro virus, eliminados',
          t: 'fs',
          asserts: [
            { noExiste: r`E:\virus.exe` },
            { noExiste: r`E:\Fotos\playa.jpg` },
            { noExiste: r`E:\Musica\himno.mp3` },
            { noExiste: r`E:\Trabajos\apuntes.txt` },
          ],
        },
        {
          nombre: 'Pendrive sin autorun.inf',
          t: 'fs',
          asserts: [
            { noExiste: r`E:\autorun.inf` },
            { noExiste: r`E:\Fotos\autorun.inf` },
            { noExiste: r`E:\Musica\autorun.inf` },
            { noExiste: r`E:\Trabajos\autorun.inf` },
          ],
        },
        {
          nombre: 'Prueba guardada y protegida',
          t: 'fs',
          asserts: [
            { contenido: r`C:\Pruebas\prueba.txt`, contiene: 'open=apuntes.txt' },
            { attrs: r`C:\Pruebas\prueba.txt`, h: true, r: true },
          ],
        },
        {
          nombre: 'Fotos visibles',
          t: 'fs',
          asserts: ['vacaciones', 'nave', 'zion'].map((f) => ({ attrs: r`E:\Fotos` + `\\${f}.jpg`, h: false, s: false })),
        },
        { nombre: 'Diario protegido', t: 'fs', asserts: [{ attrs: r`E:\secreto.txt`, h: true, r: true }] },
        {
          nombre: 'Lo demás de Trinity, en su sitio',
          t: 'fs',
          asserts: [
            { attrs: r`E:\plano.txt`, r: true, h: false },
            { attrs: r`E:\informe.txt`, r: false, h: false },
            { attrs: r`E:\Trabajos\instalador.exe`, r: true, h: false },
            { existe: r`E:\Trabajos\practica.txt` },
            { existe: r`E:\Musica\intro.mp3` },
            { existe: r`E:\Musica\final.mp3` },
          ],
        },
      ],
    },
    solucion: {
      comandos: [
        'E:',
        'attrib',
        'type autorun.inf',
        'attrib -r -h -s virus.exe',
        'attrib -h autorun.inf',
        'del virus.exe',
        'del autorun.inf',
        'attrib +h +r secreto.txt',
        'cd Fotos',
        'attrib',
        'type autorun.inf',
        'attrib -r -h -s *.*',
        'del playa.jpg',
        'del autorun.inf',
        r`cd ..\Musica`,
        'attrib',
        'type autorun.inf',
        'attrib -r -h -s himno.mp3',
        'attrib -h -s autorun.inf',
        'del himno.mp3',
        'del autorun.inf',
        r`cd ..\Trabajos`,
        'attrib',
        'type autorun.inf',
        'attrib -r apuntes.txt',
        'del apuntes.txt',
        'attrib -r -h -s autorun.inf',
        r`md C:\Pruebas`,
        r`move autorun.inf C:\Pruebas\prueba.txt`,
        r`attrib +h +r C:\Pruebas\prueba.txt`,
      ],
    },
  },

  m07: {
    id: 'm07-extra',
    titulo: 'Dos copias, dos criterios',
    enunciado:
      'Trabaja desde `C:\\Users\\Alumno`, **sin usar** `cd` (si lo usas, pulsa «Reiniciar escenario»).\n\n1. `E:\\Equipo` es la copia de Trinity: sus versiones son **antiguas**, pero tiene ficheros que **no están** en `C:\\Proyecto`. Averigua cuáles son y añádelos a `C:\\Proyecto`, cada uno en su sitio, **sin cambiar** ninguno de los que ya había. `E:\\Equipo` se queda como está.\n\n2. En `E:\\Completa` hay una copia vieja. Guarda su `leeme.txt` como `E:\\Historico\\leeme_v1.txt`.\n\n3. Después, `E:\\Completa` debe quedar **idéntica** a `C:\\Proyecto` ya ampliado: mismos ficheros, mismas carpetas, también las vacías, y **nada de más**.\n\n4. En `E:\\Textos`, copia **solo** los `.txt` de `C:\\Proyecto`, cada uno en su subcarpeta y **sin carpetas vacías**.\n\n5. En `E:\\Programas`, lo mismo, pero **solo** los `.bat`.\n\n6. Marca `E:\\Completa\\leeme.txt` como **solo lectura**.',
    cwd: r`C:\Users\Alumno`,
    setup: {
      E: {
        Completa: { 'leeme.txt': 'Proyecto Zion v1. Versión antigua.', 'obsoleto.txt': 'Esto ya no sirve', viejo: { 'plan.txt': 'Plan antiguo' } },
        Equipo: EQUIPO,
      },
    },
    validador: {
      t: 'all',
      items: [
        {
          nombre: 'C:\\Proyecto ampliado',
          t: 'fs',
          asserts: [
            { arbolIgual: r`C:\Proyecto`, esperado: AMPLIADO },
            { contenido: r`C:\Proyecto\leeme.txt`, contiene: 'Versión nueva' },
            { contenido: r`C:\Proyecto\docs\manual.txt`, contiene: 'Manual de usuario' },
            { contenido: r`C:\Proyecto\src\main.bat`, contiene: 'Arrancando Zion' },
            { contenido: r`C:\Proyecto\src\util\ayuda.txt`, contiene: 'Ayuda del proyecto' },
            { arbolIgual: r`E:\Equipo`, esperado: EQUIPO },
          ],
        },
        { nombre: 'leeme.txt antiguo en Historico', t: 'fs', asserts: [{ contenido: r`E:\Historico\leeme_v1.txt`, contiene: 'Versión antigua' }] },
        {
          nombre: 'E:\\Completa idéntica',
          t: 'fs',
          asserts: [
            { arbolIgual: r`E:\Completa`, esperado: AMPLIADO },
            { contenido: r`E:\Completa\leeme.txt`, contiene: 'Versión nueva' },
            { contenido: r`E:\Completa\docs\manual.txt`, contiene: 'Manual de usuario' },
          ],
        },
        {
          nombre: 'Solo los .txt en E:\\Textos',
          t: 'fs',
          asserts: [
            {
              arbolIgual: r`E:\Textos`,
              esperado: { 'leeme.txt': '', src: { util: { 'ayuda.txt': '' }, red: { 'equipos.txt': '' } }, docs: { 'manual.txt': '', 'plano.txt': '' } },
            },
          ],
        },
        { nombre: 'Solo los .bat en E:\\Programas', t: 'fs', asserts: [{ arbolIgual: r`E:\Programas`, esperado: { src: { 'main.bat': '', red: { 'conexion.bat': '' } } } }] },
        { nombre: 'leeme.txt de solo lectura', t: 'fs', asserts: [{ attrs: r`E:\Completa\leeme.txt`, r: true }] },
        { nombre: 'Sin usar cd', t: 'nunca', patron: r`^(cd|chdir)\b`, flags: 'i' },
      ],
    },
    solucion: {
      comandos: [
        r`tree C:\Proyecto /f`,
        r`tree E:\Equipo /f`,
        r`xcopy E:\Equipo\src\red C:\Proyecto\src\red /i`,
        r`copy E:\Equipo\docs\plano.txt C:\Proyecto\docs`,
        r`copy E:\Equipo\img\iconos\logo.ico C:\Proyecto\img\iconos`,
        r`tree C:\Proyecto /f`,
        r`md E:\Historico`,
        r`copy E:\Completa\leeme.txt E:\Historico\leeme_v1.txt`,
        r`rd /s /q E:\Completa`,
        r`xcopy C:\Proyecto E:\Completa /e /i`,
        r`xcopy C:\Proyecto\*.txt E:\Textos /s /i`,
        r`xcopy C:\Proyecto\*.bat E:\Programas /s /i`,
        r`attrib +r E:\Completa\leeme.txt`,
        r`tree E:\ /f`,
      ],
    },
  },

  m08: {
    id: 'm08-extra',
    titulo: 'La agenda de Madrid',
    enunciado:
      'Prepara la entrega para Morfeo sin escribir a mano ningún dato de los ficheros. En ningún fichero puede haber líneas vacías.\n\n1. `madrid.txt`: la primera línea es `CONTACTOS DE MADRID`; debajo, **solo** los contactos de Madrid de `agenda.txt` (esté escrito como esté), en **orden alfabético**; la última línea es `FIN`.\n\n2. `intrusos.txt`: las líneas de `registro.log` en las que a **Smith** se le ha **denegado** el acceso (estén escritas como estén), ordenadas **por hora**.\n\n3. `memoria.txt`: **todas** las líneas de la información del sistema que hablan de la memoria.\n\n4. `informe.txt`, en este orden: la línea `INFORME DE ZION`, la **fecha** de hoy, el contenido de `madrid.txt`, el de `intrusos.txt` y, al final, la **versión** de Windows que muestra `ver`.\n\n5. Crea la carpeta `Entrega` y deja en ella los cuatro ficheros. En `C:\\Datos` no puede quedar ningún otro fichero nuevo, y los que había deben seguir igual.',
    validador: {
      t: 'all',
      items: [
        { nombre: 'Contenido de madrid.txt', t: 'fs', asserts: [{ contenido: r`C:\Datos\Entrega\madrid.txt`, lineas: MADRID }] },
        { nombre: 'Contenido de intrusos.txt', t: 'fs', asserts: [{ contenido: r`C:\Datos\Entrega\intrusos.txt`, lineas: INTRUSOS }] },
        {
          nombre: 'Contenido de memoria.txt',
          t: 'fs',
          asserts: [{ contenido: r`C:\Datos\Entrega\memoria.txt`, regex: r`^([^\n]*memoria[^\n]*\n){5}$` }],
        },
        {
          nombre: 'Contenido de informe.txt',
          t: 'fs',
          asserts: [
            {
              contenido: r`C:\Datos\Entrega\informe.txt`,
              regex: '^' + enLineas(['INFORME DE ZION', r`\d\d/\d\d/\d{4}`, ...MADRID, ...INTRUSOS]) + r`Microsoft Windows \[[^\]]*\]\s*$`,
            },
          ],
        },
        {
          nombre: 'Solo la entrega como novedad',
          t: 'fs',
          asserts: [
            {
              arbolIgual: r`C:\Datos`,
              esperado: {
                'nombres.txt': '',
                'agenda.txt': '',
                'largo.txt': '',
                'registro.log': '',
                Entrega: { 'madrid.txt': '', 'intrusos.txt': '', 'memoria.txt': '', 'informe.txt': '' },
              },
            },
            { contenido: r`C:\Datos\agenda.txt`, lineas: AGENDA },
            { contenido: r`C:\Datos\registro.log`, lineas: REGISTRO },
          ],
        },
        { nombre: 'Datos no escritos a mano', t: 'nunca', patron: r`^echo\b.*(\b600\d|smith|memoria|microsoft|\d\d/\d\d/\d{4})`, flags: 'i' },
      ],
    },
    setup: { C: { Datos: { 'agenda.txt': AGENDA.join('\n') + '\n', 'registro.log': REGISTRO.join('\n') + '\n' } } },
    solucion: {
      comandos: [
        'type agenda.txt',
        'type registro.log',
        'md Entrega',
        r`echo CONTACTOS DE MADRID > Entrega\madrid.txt`,
        r`type agenda.txt | find /i "madrid" | sort >> Entrega\madrid.txt`,
        r`echo FIN >> Entrega\madrid.txt`,
        r`type registro.log | find /i "smith" | find /i "denegado" | sort > Entrega\intrusos.txt`,
        r`systeminfo | find /i "memoria" > Entrega\memoria.txt`,
        r`echo INFORME DE ZION > Entrega\informe.txt`,
        r`date /t >> Entrega\informe.txt`,
        r`type Entrega\madrid.txt >> Entrega\informe.txt`,
        r`type Entrega\intrusos.txt >> Entrega\informe.txt`,
        r`ver | find "Windows" >> Entrega\informe.txt`,
        r`type Entrega\informe.txt`,
      ],
    },
  },

  m09: {
    id: 'm09-extra',
    titulo: 'Cierre del turno',
    enunciado:
      'Deja listos **tres scripts** en `C:\\Scripts`. Se probarán con otros datos y ejecutándolos más de una vez.\n\n1. `cierre.bat` (créalo). La carpeta `Cierre` ya existe.\n- Mueve a `Cierre` **todos** los `.log` que haya en ese momento.\n- Crea `Cierre\\resumen.txt`: en la primera línea, `CIERRE DEL TURNO`; después, la **fecha** y el **listado** de la carpeta `Cierre`.\n- En pantalla se ve **solo** `Turno cerrado`.\n\n2. `abre.bat` (créalo). La carpeta `Turno` ya existe y puede tener cosas del turno anterior.\n- Deja `Turno` **solo** con dos carpetas, `Entrada` y `Salida`, y una copia de `plantilla.txt` dentro de `Entrada` con el nombre `parte.txt`.\n- **Añade** la fecha al final de `parte.txt`. `plantilla.txt` no cambia.\n- En pantalla se ve **solo** `TURNO ABIERTO`, una línea en blanco y `Buena guardia`.\n\n3. `informe.bat` (ya existe, pero tiene **varios errores**). Repáralo.\n- Crea `informe.txt`: `INFORME DE LA NAVE`, la **fecha** y los tripulantes de `tripulacion.txt` en **activo** (esté escrito como esté), en **orden alfabético**.\n- En pantalla se ve **solo** `Informe guardado` y se queda esperando a que se pulse una tecla.',
    setup: {
      C: {
        Scripts: {
          Cierre: {},
          'red.log': 'Red estable',
          'nave.log': 'Motores en marcha',
          Turno: { 'viejo.txt': 'Parte de ayer', Entrada: { 'aviso.txt': 'Aviso de ayer' } },
          'plantilla.txt': 'PARTE DE GUARDIA\nSin novedad\n',
          'tripulacion.txt': 'Switch - activo\nCypher - baja\nApoc - Activo\nNiobe - ACTIVO\n',
          'informe.bat': INFORME_ROTO,
        },
      },
    },
    validador: {
      t: 'all',
      items: [
        {
          nombre: 'cierre.bat',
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
        {
          nombre: 'abre.bat',
          t: 'script',
          ruta: r`C:\Scripts\abre.bat`,
          casos: ([
            { 'plantilla.txt': 'PARTE DE GUARDIA\nSin novedad\n', Turno: { 'viejo.txt': 'Parte de ayer', Entrada: { 'aviso.txt': 'Aviso' } } },
            { 'plantilla.txt': 'PARTE DE NOCHE\nDos centinelas\n', Turno: { Salida: { 'parte.txt': 'Otro' }, Restos: { Mas: {} } } },
          ] as { 'plantilla.txt': string; Turno: SeedNode }[]).map((scripts) => ({
            fsAdicional: { C: { Scripts: scripts } },
            salidaEsperada: ['TURNO ABIERTO', '', 'Buena guardia'],
            modo: 'igual' as const,
            efectosFs: [
              { arbolIgual: r`C:\Scripts\Turno`, esperado: { Entrada: { 'parte.txt': '' }, Salida: {} } },
              {
                contenido: r`C:\Scripts\Turno\Entrada\parte.txt`,
                lineas: [...scripts['plantilla.txt'].trimEnd().split('\n'), '04/12/2026'],
              },
              { contenido: r`C:\Scripts\plantilla.txt`, igual: scripts['plantilla.txt'] },
            ],
          })),
        },
        {
          nombre: 'informe.bat reparado',
          t: 'script',
          ruta: r`C:\Scripts\informe.bat`,
          casos: [
            { datos: 'Switch - activo\nCypher - baja\nApoc - Activo\nNiobe - ACTIVO\n', activos: ['Apoc - Activo', 'Niobe - ACTIVO', 'Switch - activo'] },
            { datos: 'Seraph - baja\nTanque - ACTIVO\nLink - activo\n', activos: ['Link - activo', 'Tanque - ACTIVO'] },
          ].map(({ datos, activos }) => ({
            stdin: [' '],
            fsAdicional: { C: { Scripts: { 'tripulacion.txt': datos, 'informe.txt': 'INFORME DE AYER\n' } } },
            salidaEsperada: ['Informe guardado', 'Presione una tecla para continuar . . .'],
            modo: 'igual' as const,
            efectosFs: [{ contenido: r`C:\Scripts\informe.txt`, lineas: ['INFORME DE LA NAVE', '04/12/2026', ...activos] }],
          })),
        },
      ],
    },
    solucion: {
      comandos: ['type informe.bat', 'notepad cierre.bat', 'cierre', 'notepad abre.bat', 'abre', 'notepad informe.bat', 'informe', 'type informe.txt'],
      respuestas: [' '],
      ficheros: {
        [r`C:\Scripts\cierre.bat`]: [
          '@echo off',
          'move *.log Cierre > nul',
          r`echo CIERRE DEL TURNO > Cierre\resumen.txt`,
          r`date /t >> Cierre\resumen.txt`,
          r`dir Cierre >> Cierre\resumen.txt`,
          'echo Turno cerrado',
        ].join('\n'),
        [r`C:\Scripts\abre.bat`]: [
          '@echo off',
          'rd /s /q Turno',
          r`md Turno\Entrada`,
          r`md Turno\Salida`,
          r`copy plantilla.txt Turno\Entrada\parte.txt > nul`,
          r`date /t >> Turno\Entrada\parte.txt`,
          'echo TURNO ABIERTO',
          'echo.',
          'echo Buena guardia',
        ].join('\n'),
        [r`C:\Scripts\informe.bat`]: [
          '@echo off',
          'rem Informe de la nave',
          'echo INFORME DE LA NAVE > informe.txt',
          'date /t >> informe.txt',
          'type tripulacion.txt | find /i "activo" | sort >> informe.txt',
          'echo Informe guardado',
          'pause',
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
