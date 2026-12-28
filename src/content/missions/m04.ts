import { type MissionDef, r } from './types';

// Misión 4 · Archivos (GDD 11.5)
export const m04: MissionDef = {
  id: 'm04',
  numero: 4,
  titulo: 'Archivos',
  introduccion: 'Las carpetas están listas. Ahora toca manejar lo que guardan: leer, copiar, renombrar, mover y borrar.',
  comandosNuevos: ['type', 'copy', 'ren', 'rename', 'move', 'del', 'erase'],
  cwdInicial: 'C:\\Trabajo',
  baseFs: {
    C: {
      Users: { Alumno: { Documents: {}, Pictures: {}, Desktop: {} } },
      Trabajo: {
        'nota.txt': 'Reunión el lunes a las 10.',
        'secreto.txt': 'La contraseña de Zion es: sigue al conejo blanco.',
        'plano.txt': 'Plano de la nave: sala de máquinas al fondo.',
        'viejo.txt': 'Documento del año pasado.',
        'informe.txt': 'Informe mensual: todo en orden.',
        'basura.txt': 'Esto no sirve para nada.',
        'borrador.txt': 'Versión casi terminada del manual.',
        Backup: {},
        Archivo: {},
      },
    },
  },
  tutorial: [
    {
      id: 'm04-t1',
      texto: '`type` muestra en pantalla lo que hay escrito dentro de un fichero de texto, sin abrir ningún programa. Sirve para leer una nota o comprobar qué guardaste. Escribe `type nota.txt`.',
      explicacion:
        'En pantalla ha salido justo lo que hay escrito dentro de `nota.txt`, sin nada más. `type` solo **lee**: no cambia el fichero. Sirve para ficheros de texto; con un programa o una imagen saldrían símbolos sin sentido.',
      comandoSugerido: 'type nota.txt',
      validador: { t: 'out', contiene: 'Reunión el lunes a las 10.', ambito: 'ultimo' },
    },
    {
      id: 'm04-t2',
      texto: '`copy origen destino` hace una **copia**: el original se queda donde estaba y aparece otro igual en el destino. Sirve para tener un duplicado antes de cambiar algo o para llevar un fichero a otro disco. Escribe `copy nota.txt copia.txt` y mira el mensaje `1 archivo(s) copiado(s).`',
      explicacion:
        'El mensaje `1 archivo(s) copiado(s).` confirma la copia. Ahora tienes dos ficheros iguales: `nota.txt` (el original, que sigue ahí) y `copia.txt`. Si el destino ya existiera, CMD te preguntaría antes de sobrescribirlo.',
      comandoSugerido: 'copy nota.txt copia.txt',
      validador: { t: 'fs', asserts: [{ existe: 'C:\\Trabajo\\copia.txt' }, { existe: 'C:\\Trabajo\\nota.txt' }] },
    },
    {
      id: 'm04-t3',
      texto:
        '`ren` (*rename*) cambia el nombre de un fichero sin moverlo de sitio. El nombre nuevo va **sin ruta**, solo el nombre: `ren copia.txt nuevo.txt`. `ren` también sirve para renombrar carpetas.',
      explicacion:
        '`ren` no escribe nada si funciona: `copia.txt` ahora se llama `nuevo.txt` y sigue en la misma carpeta, con el mismo contenido. Por eso el nombre nuevo va sin ruta: `ren` nunca mueve, solo cambia el nombre.',
      comandoSugerido: 'ren copia.txt nuevo.txt',
      validador: { t: 'fs', asserts: [{ existe: 'C:\\Trabajo\\nuevo.txt' }, { noExiste: 'C:\\Trabajo\\copia.txt' }] },
    },
    {
      id: 'm04-t4',
      texto:
        '`move` lleva un fichero a otra carpeta, como arrastrarlo en el Explorador. A diferencia de `copy`, el original **desaparece** de donde estaba. Escribe `move nuevo.txt Archivo` y comprueba con `dir` y `dir Archivo`.',
      explicacion:
        '`Se han movido 1 archivos.` significa que `nuevo.txt` ya está dentro de `Archivo` y **no** en la carpeta actual: `dir` ya no lo enseña y `dir Archivo` sí. Esa es la diferencia con `copy`: después de mover, solo hay un fichero, en su sitio nuevo.',
      comandoSugerido: 'move nuevo.txt Archivo',
      solucion: { comandos: ['move nuevo.txt Archivo', 'dir', 'dir Archivo'] },
      validador: {
        t: 'all',
        items: [
          { nombre: 'nuevo.txt movido a Archivo', t: 'fs', asserts: [{ existe: 'C:\\Trabajo\\Archivo\\nuevo.txt' }, { noExiste: 'C:\\Trabajo\\nuevo.txt' }] },
          { nombre: 'Comprobado con dir', t: 'out', regex: r`Directorio de C:\\Trabajo$`, flags: 'i', noContiene: 'nuevo.txt', ambito: 'cualquiera' },
          { nombre: 'Comprobado con dir Archivo', t: 'out', regex: r`Directorio de C:\\Trabajo\\Archivo$[\s\S]*\snuevo\.txt$`, flags: 'i', ambito: 'cualquiera' },
        ],
      },
    },
    {
      id: 'm04-t5',
      texto:
        '`del` (*delete*) borra ficheros (no carpetas), para quitar los que sobran. Cuidado: no pasan por la papelera y no se pueden recuperar. Borra el que acabas de mover: `del Archivo\\nuevo.txt`.',
      explicacion:
        '`del` tampoco escribe nada si funciona: `nuevo.txt` ha desaparecido de `Archivo`. Fíjate en que le diste una **ruta** (`Archivo\\nuevo.txt`): casi todas las órdenes aceptan rutas, así que puedes trabajar con un fichero sin entrar en su carpeta.',
      comandoSugerido: 'del Archivo\\nuevo.txt',
      validador: { t: 'fs', asserts: [{ noExiste: 'C:\\Trabajo\\Archivo\\nuevo.txt' }] },
    },
  ],
  retos: [
    {
      id: 'm04-r1',
      titulo: 'Leer el secreto',
      enunciado: 'Muestra en pantalla el contenido de `secreto.txt`.',
      validador: { t: 'out', contiene: 'sigue al conejo blanco', ambito: 'cualquiera' },
      pista1: 'Hay un comando que "escribe" en pantalla lo que tiene un fichero de texto.',
      pista2: 'Escribe `type secreto.txt`.',
      solucion: { comandos: ['type secreto.txt'] },
    },
    {
      id: 'm04-r2',
      titulo: 'Copia de seguridad',
      enunciado: 'Copia `plano.txt` dentro de la carpeta `Backup`. El original debe seguir donde está.',
      validador: {
        t: 'fs',
        asserts: [
          { contenido: 'C:\\Trabajo\\Backup\\plano.txt', contiene: 'Plano de la nave' },
          { existe: 'C:\\Trabajo\\plano.txt' },
        ],
      },
      pista1: 'Si el destino es una carpeta, la copia se guarda dentro con el mismo nombre.',
      pista2: 'Escribe `copy plano.txt Backup`.',
      solucion: { comandos: ['copy plano.txt Backup'] },
    },
    {
      id: 'm04-r3',
      titulo: 'Nombre nuevo',
      enunciado: 'Cambia el nombre de `viejo.txt` a `actual.txt`.',
      validador: {
        t: 'fs',
        asserts: [{ existe: 'C:\\Trabajo\\actual.txt' }, { noExiste: 'C:\\Trabajo\\viejo.txt' }],
      },
      pista1: 'Hay un comando de tres letras para renombrar. Recuerda: el nombre nuevo va sin ruta.',
      pista2: 'Escribe `ren viejo.txt actual.txt`.',
      solucion: { comandos: ['ren viejo.txt actual.txt'] },
    },
    {
      id: 'm04-r4',
      titulo: 'Al archivo',
      enunciado: 'Mueve `informe.txt` a la carpeta `Archivo`. No debe quedar en `C:\\Trabajo`.',
      validador: {
        t: 'fs',
        asserts: [{ existe: 'C:\\Trabajo\\Archivo\\informe.txt' }, { noExiste: 'C:\\Trabajo\\informe.txt' }],
      },
      pista1: 'Si usas `copy`, el original se queda. Necesitas el comando que lo "traslada".',
      pista2: 'Escribe `move informe.txt Archivo`.',
      solucion: { comandos: ['move informe.txt Archivo'] },
    },
    {
      id: 'm04-r5',
      titulo: 'Sacar la basura',
      enunciado: 'Elimina el fichero `basura.txt`.',
      validador: {
        t: 'fs',
        asserts: [{ noExiste: 'C:\\Trabajo\\basura.txt' }, { existe: 'C:\\Trabajo\\nota.txt' }],
      },
      pista1: 'El comando para borrar ficheros tiene tres letras (o `erase`).',
      pista2: 'Escribe `del basura.txt`.',
      solucion: { comandos: ['del basura.txt'] },
    },
    {
      id: 'm04-r7',
      titulo: 'Dos copias para Trinity',
      enunciado:
        'Trinity quiere llevarse dos ficheros. Deja `C:\\Trabajo` así:\n1. En `Backup` hay una copia de `nota.txt`, con el mismo nombre.\n2. En `Backup` hay una copia de `plano.txt` llamada `plano_copia.txt`.\n3. Los dos originales siguen en su sitio.\n4. `viejo.txt` ya no existe.',
      validador: {
        t: 'all',
        items: [
          {
            nombre: 'Copia de nota.txt en Backup',
            t: 'fs',
            asserts: [{ contenido: 'C:\\Trabajo\\Backup\\nota.txt', contiene: 'Reunión el lunes' }, { existe: 'C:\\Trabajo\\nota.txt' }],
          },
          {
            nombre: 'plano_copia.txt en Backup',
            t: 'fs',
            asserts: [{ contenido: 'C:\\Trabajo\\Backup\\plano_copia.txt', contiene: 'Plano de la nave' }, { existe: 'C:\\Trabajo\\plano.txt' }],
          },
          { nombre: 'viejo.txt borrado', t: 'fs', asserts: [{ noExiste: 'C:\\Trabajo\\viejo.txt' }] },
        ],
      },
      pista1: 'El destino de `copy` puede ser una carpeta (mismo nombre) o una carpeta y un nombre nuevo.',
      pista2: '`copy nota.txt Backup`, `copy plano.txt Backup\\plano_copia.txt` y `del viejo.txt`.',
      solucion: { comandos: ['copy nota.txt Backup', 'copy plano.txt Backup\\plano_copia.txt', 'del viejo.txt'] },
    },
    {
      id: 'm04-r8',
      titulo: 'Fichas mezcladas',
      explorar: true,
      enunciado:
        'En `Naves` solo debe haber fichas de naves y en `Personas`, solo de tripulantes. Hay **una ficha equivocada en cada carpeta** y por el nombre no se distinguen. Lee las fichas, averigua cuáles son y pon cada una en su sitio.',
      setup: {
        C: {
          Trabajo: {
            Naves: { 'ficha1.txt': 'Nave: Logos', 'ficha2.txt': 'Tripulante: Switch' },
            Personas: { 'ficha3.txt': 'Tripulante: Apoc', 'ficha4.txt': 'Nave: Icaro' },
          },
        },
      },
      validador: {
        t: 'all',
        items: [
          {
            nombre: 'Solo naves en Naves',
            t: 'fs',
            asserts: [
              { arbolIgual: 'C:\\Trabajo\\Naves', esperado: { 'ficha1.txt': '', 'ficha4.txt': '' } },
              { contenido: 'C:\\Trabajo\\Naves\\ficha1.txt', contiene: 'Logos' },
              { contenido: 'C:\\Trabajo\\Naves\\ficha4.txt', contiene: 'Icaro' },
            ],
          },
          {
            nombre: 'Solo tripulantes en Personas',
            t: 'fs',
            asserts: [
              { arbolIgual: 'C:\\Trabajo\\Personas', esperado: { 'ficha2.txt': '', 'ficha3.txt': '' } },
              { contenido: 'C:\\Trabajo\\Personas\\ficha2.txt', contiene: 'Switch' },
              { contenido: 'C:\\Trabajo\\Personas\\ficha3.txt', contiene: 'Apoc' },
            ],
          },
        ],
      },
      pista1: 'Lee cada ficha con `type` y su ruta, por ejemplo `type Naves\\ficha1.txt`. Después, traslada las dos que no encajan.',
      pista2: 'Las equivocadas son `ficha2.txt` y `ficha4.txt`: `move Naves\\ficha2.txt Personas` y `move Personas\\ficha4.txt Naves`.',
      solucion: {
        comandos: [
          'type Naves\\ficha1.txt',
          'type Naves\\ficha2.txt',
          'type Personas\\ficha3.txt',
          'type Personas\\ficha4.txt',
          'move Naves\\ficha2.txt Personas',
          'move Personas\\ficha4.txt Naves',
        ],
      },
    },
    {
      id: 'm04-r9',
      titulo: 'Mudanza',
      enunciado:
        '1. Crea en `C:\\Trabajo` la carpeta `Proyecto` y, dentro, `Textos` y `Planos`.\n2. Mueve `informe.txt` a `Textos` y `plano.txt` a `Planos`.\n3. Borra la carpeta `Antigua` con todo lo que tiene dentro.',
      setup: { C: { Trabajo: { Antigua: { 'resto.txt': 'Restos del proyecto anterior.' } } } },
      validador: {
        t: 'all',
        items: [
          {
            nombre: 'Carpetas del proyecto',
            t: 'fs',
            asserts: [{ esCarpeta: 'C:\\Trabajo\\Proyecto\\Textos' }, { esCarpeta: 'C:\\Trabajo\\Proyecto\\Planos' }],
          },
          {
            nombre: 'Los dos ficheros en su carpeta',
            t: 'fs',
            asserts: [
              { esFichero: 'C:\\Trabajo\\Proyecto\\Textos\\informe.txt' },
              { esFichero: 'C:\\Trabajo\\Proyecto\\Planos\\plano.txt' },
              { noExiste: 'C:\\Trabajo\\informe.txt' },
              { noExiste: 'C:\\Trabajo\\plano.txt' },
            ],
          },
          { nombre: 'Antigua borrada', t: 'fs', asserts: [{ noExiste: 'C:\\Trabajo\\Antigua' }] },
        ],
      },
      pista1: 'Crea primero las carpetas, después mueve y al final borra. `Antigua` no está vacía: `rd` necesita una opción.',
      pista2: '`md Proyecto\\Textos`, `md Proyecto\\Planos`, `move informe.txt Proyecto\\Textos`, `move plano.txt Proyecto\\Planos` y `rd /s Antigua`.',
      solucion: {
        comandos: ['md Proyecto\\Textos', 'md Proyecto\\Planos', 'move informe.txt Proyecto\\Textos', 'move plano.txt Proyecto\\Planos', 'rd /s Antigua'],
        respuestas: ['S'],
      },
    },
    {
      id: 'm04-r6',
      titulo: 'Jefe: poner orden',
      jefe: true,
      enunciado:
        'Deja `C:\\Trabajo` así:\n1. En `Archivo` hay una **copia** de `plano.txt` llamada `plano_v1.txt` (el original sigue en su sitio).\n2. `borrador.txt` pasa a llamarse `final.txt` y está **dentro de `Backup`** (no queda en `C:\\Trabajo`).\n3. `basura.txt` ya no existe.',
      validador: {
        t: 'all',
        items: [
          {
            nombre: 'Copia plano_v1.txt en Archivo',
            t: 'fs',
            asserts: [
              { contenido: 'C:\\Trabajo\\Archivo\\plano_v1.txt', contiene: 'Plano de la nave' },
              { existe: 'C:\\Trabajo\\plano.txt' },
            ],
          },
          {
            nombre: 'final.txt dentro de Backup',
            t: 'fs',
            asserts: [
              { contenido: 'C:\\Trabajo\\Backup\\final.txt', contiene: 'Versión casi terminada' },
              { noExiste: 'C:\\Trabajo\\borrador.txt' },
              { noExiste: 'C:\\Trabajo\\final.txt' },
            ],
          },
          { nombre: 'basura.txt borrado', t: 'fs', asserts: [{ noExiste: 'C:\\Trabajo\\basura.txt' }] },
        ],
      },
      pista1: 'Hazlo paso a paso: una copia con nombre nuevo, un cambio de nombre, un traslado y un borrado. Comprueba con `dir` entre medias.',
      pista2: '`copy plano.txt Archivo\\plano_v1.txt`, `ren borrador.txt final.txt`, `move final.txt Backup`, `del basura.txt`.',
      solucion: {
        comandos: ['copy plano.txt Archivo\\plano_v1.txt', 'ren borrador.txt final.txt', 'move final.txt Backup', 'del basura.txt'],
      },
    },
  ],
};
