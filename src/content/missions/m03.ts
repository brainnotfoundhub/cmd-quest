import { type MissionDef, r } from './types';

// Misión 3 · Constructor (GDD 11.4)
export const m03: MissionDef = {
  id: 'm03',
  numero: 3,
  titulo: 'Constructor',
  introduccion: 'Ya sabes moverte. Ahora vas a construir (y derribar) tu propio territorio.',
  comandosNuevos: ['md', 'mkdir', 'rd', 'rmdir', 'rd /s', 'rd /s /q', 'tree', 'tree /f'],
  cwdInicial: 'C:\\Taller',
  baseFs: {
    C: {
      Users: { Alumno: { Documents: {}, Pictures: {}, Desktop: {} } },
      Taller: {},
      Pruebas: {
        Clientes: { Madrid: { 'pedidos.txt': 'Pedido 1' }, Sevilla: {} },
        Proveedores: { 'lista.txt': 'Proveedor A' },
        'leeme.txt': 'Árbol de prueba para tree.',
      },
    },
  },
  tutorial: [
    {
      id: 'm03-t1',
      texto: '`md` (*make directory*) crea una carpeta nueva, como «Nueva carpeta» en el Explorador. Sirve para tener tus ficheros ordenados. Escribe `md Prueba` y compruébalo con `dir`.',
      explicacion:
        '`md` no escribe nada si todo va bien: la nueva carpeta solo se ve al hacer `dir`, donde aparece `Prueba` con `<DIR>`. Esto pasa con muchas órdenes de CMD: **si no hay mensaje, es que ha funcionado**. Los mensajes suelen ser de error.',
      comandoSugerido: 'md Prueba',
      solucion: { comandos: ['md Prueba', 'dir'] },
      validador: {
        t: 'all',
        items: [
          { nombre: 'Carpeta Prueba creada', t: 'fs', asserts: [{ esCarpeta: 'C:\\Taller\\Prueba' }] },
          { nombre: 'Comprobado con dir', t: 'out', regex: r`<DIR>\s+Prueba$`, flags: 'i', ambito: 'cualquiera' },
        ],
      },
    },
    {
      id: 'm03-t2',
      texto: '`md` puede crear varias carpetas una dentro de otra de golpe. Escribe `md a\\b\\c`: crea `a`, dentro `b` y dentro `c`.',
      explicacion:
        'Con una sola orden se han creado tres carpetas, una dentro de otra: `a`, `a\\b` y `a\\b\\c`. `md` crea todas las que falten en la ruta. Puedes comprobarlo con `dir a` y `dir a\\b`.',
      comandoSugerido: 'md a\\b\\c',
      validador: { t: 'fs', asserts: [{ esCarpeta: 'C:\\Taller\\a\\b\\c' }] },
    },
    {
      id: 'm03-t3',
      texto:
        '`rd` (*remove directory*) borra una carpeta **vacía**, para quitar las que ya no usas. Borra `Prueba` con `rd Prueba`. Después intenta `rd a`: verás `El directorio no está vacío.`, porque `a` tiene cosas dentro.',
      explicacion:
        '`rd Prueba` borró la carpeta sin decir nada porque estaba **vacía**. Con `rd a` salió `El directorio no está vacío.` y no se borró nada: es una protección para que no borres por error una carpeta con cosas dentro.',
      comandoSugerido: 'rd Prueba',
      solucion: { comandos: ["rd Prueba", "rd a"] },
      validador: {
        t: 'seq',
        items: [
          { nombre: 'Carpeta Prueba borrada', t: 'fs', asserts: [{ noExiste: 'C:\\Taller\\Prueba' }] },
          { nombre: 'Intento de borrar a', t: 'out', contiene: 'El directorio no está vacío.', ambito: 'ultimo' },
        ],
      },
    },
    {
      id: 'm03-t4',
      texto:
        'Para borrar una carpeta **con todo lo que tiene dentro** usa `rd /s a`. CMD te pregunta `¿Está seguro (S/N)?`: responde `S`. Con `rd /s /q` no pregunta, así que úsalo con mucho cuidado: no hay papelera.',
      explicacion:
        'Esta vez `a` desapareció entera, con `b` y `c` dentro. Antes CMD preguntó `¿Está seguro (S/N)?`, porque `/s` borra **todo** lo que hay dentro y no pasa por la papelera. Lee siempre la ruta antes de contestar `S`.',
      comandoSugerido: 'rd /s a',
      solucion: { comandos: ["rd /s a"], respuestas: ["S"] },
      validador: { t: 'fs', asserts: [{ noExiste: 'C:\\Taller\\a' }] },
    },
    {
      id: 'm03-t5',
      texto: '`tree` dibuja el árbol de carpetas: ves de un vistazo qué carpeta está dentro de cuál, algo que `dir` no enseña. `tree /f` añade los ficheros. Prueba `tree C:\\Pruebas /f`.',
      explicacion:
        '`tree` dibuja las carpetas con líneas: lo que está más a la derecha está **dentro** de lo que tiene encima. Aquí `Clientes` contiene `Madrid` y `Sevilla`, y con `/f` ves también los ficheros, como `pedidos.txt` dentro de `Madrid`. Es la forma más rápida de entender cómo está organizada una carpeta.',
      comandoSugerido: 'tree C:\\Pruebas /f',
      validador: { t: 'ran', patron: r`^tree(\s.*)?\s/f(\s.*)?$`, flags: 'i' },
    },
  ],
  retos: [
    {
      id: 'm03-r1',
      titulo: 'Los cimientos',
      enunciado: 'Crea la carpeta `Proyecto` dentro de `C:\\Taller`.',
      validador: { t: 'fs', asserts: [{ esCarpeta: 'C:\\Taller\\Proyecto' }] },
      pista1: 'El comando para crear carpetas tiene dos letras (o su versión larga, `mkdir`).',
      pista2: 'Escribe `md Proyecto`.',
      solucion: { comandos: ['md Proyecto'] },
    },
    {
      id: 'm03-r2',
      titulo: 'Tres pisos de golpe',
      enunciado: 'Crea `Proyecto\\src\\js` con **una sola orden** (ninguna de las tres carpetas existe todavía).',
      validador: {
        t: 'all',
        items: [
          { nombre: 'Carpetas creadas', t: 'fs', asserts: [{ esCarpeta: 'C:\\Taller\\Proyecto\\src\\js' }] },
          { nombre: 'Con una sola orden', t: 'ran', patron: r`^(md|mkdir)\s+"?(c:\\taller\\|\.\\)?proyecto\\src\\js\\?"?$`, flags: 'i' },
        ],
      },
      pista1: '`md` crea también las carpetas intermedias que falten si le das la ruta completa.',
      pista2: 'Escribe `md` y la ruta con las tres carpetas separadas por `\\`.',
      solucion: { comandos: ['md Proyecto\\src\\js'] },
    },
    {
      id: 'm03-r3',
      titulo: 'Derribo limpio',
      enunciado: 'Borra la carpeta vacía `Vacia`. No toques `Llena`.',
      setup: { C: { Taller: { Vacia: {}, Llena: { 'nota.txt': 'No me borres' } } } },
      validador: {
        t: 'fs',
        asserts: [{ noExiste: 'C:\\Taller\\Vacia' }, { existe: 'C:\\Taller\\Llena\\nota.txt' }],
      },
      pista1: 'Para borrar una carpeta vacía no necesitas ningún modificador.',
      pista2: 'Escribe `rd Vacia`.',
      solucion: { comandos: ['rd Vacia'] },
    },
    {
      id: 'm03-r4',
      titulo: 'Derribo total',
      enunciado: 'Borra la carpeta `Viejo` con todo lo que tiene dentro.',
      setup: { C: { Taller: { Viejo: { Restos: { 'x.txt': 'x' }, 'b.txt': 'b' }, 'conservar.txt': 'Sigo aquí' } } },
      validador: {
        t: 'fs',
        asserts: [{ noExiste: 'C:\\Taller\\Viejo' }, { existe: 'C:\\Taller\\conservar.txt' }],
      },
      pista1: '`rd` solo no puede con carpetas que tienen contenido. Necesita un modificador que borre "subcarpetas" también.',
      pista2: 'Escribe `rd /s Viejo` y responde `S`.',
      solucion: { comandos: ['rd /s Viejo'], respuestas: ['S'] },
    },
    {
      id: 'm03-r5',
      titulo: 'Jefe: reconstruir Matrix',
      jefe: true,
      enunciado:
        'Deja `C:\\Matrix` **exactamente** con este árbol (6 carpetas) y elimina la carpeta que sobra:\n\n```\nC:\\Matrix\n├───Nave\n│   └───Cabina\n├───Oraculo\n└───Zion\n    ├───Muelle\n    └───Templo\n```\nUsa `tree C:\\Matrix` para ver cómo está ahora.',
      cwd: 'C:\\Matrix',
      setup: {
        C: {
          Matrix: {
            Zion: { Muelle: {} },
            Nave: {},
            Sobrante: { 'restos.txt': 'Basura del sistema', Mas: {} },
          },
        },
      },
      validador: {
        t: 'fs',
        asserts: [
          {
            arbolIgual: 'C:\\Matrix',
            esperado: { Nave: { Cabina: {} }, Oraculo: {}, Zion: { Muelle: {}, Templo: {} } },
          },
        ],
      },
      pista1: 'Compara el árbol de `tree` con el que se pide: faltan tres carpetas y sobra una que tiene contenido.',
      pista2: 'Necesitas `md Zion\\Templo`, `md Nave\\Cabina`, `md Oraculo` y `rd /s Sobrante`.',
      solucion: {
        comandos: ['md Zion\\Templo', 'md Nave\\Cabina', 'md Oraculo', 'rd /s /q Sobrante'],
      },
    },
  ],
};
