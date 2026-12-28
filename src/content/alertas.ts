// Alerta roja: retos cortos que toda la clase resuelve a la vez. Uno por misión; cada uno pide solo
// lo que enseña hasta esa misión y parte de su escenario, así que el profesor puede lanzar los de
// las misiones que ya tenga abiertas. El enunciado dice qué se pide, nunca cómo hacerlo.

import type { IdPersonaje } from '../ui/nave/historia';
import { type ExtraDef, r } from './missions/types';

export interface AlertaDef extends ExtraDef {
  /** Misión de la que toma el escenario y las órdenes. */
  mision: string;
  /** Duración propuesta; el profesor puede cambiarla al lanzarla. */
  minutos: number;
  quien: IdPersonaje;
  /** Qué está pasando, en una frase: se lee en el aviso y en el proyector. */
  aviso: string;
  /** Qué se practica, para la lista del panel. */
  practica: string;
}

export const ALERTAS: readonly AlertaDef[] = [
  {
    id: 'alerta-01',
    mision: 'm01',
    minutos: 3,
    quien: 'morfeo',
    titulo: 'Identidad falsa',
    aviso: 'Las máquinas buscan por dónde entrar. Cada consola tiene que identificarse como Zion.',
    practica: 'Ponerse el prompt Zion> y mostrar la versión',
    enunciado: 'Cambia el prompt para que se vea **exactamente** `Zion>` y, con ese disfraz puesto, muestra la **versión** de Windows.',
    validador: { t: 'seq', items: [{ nombre: 'Prompt Zion>', t: 'prompt', igual: 'Zion$G' }, { nombre: 'Versión con ese disfraz', t: 'all', items: [{ t: 'prompt', igual: 'Zion$G' }, { t: 'ran', patron: r`^ver$`, flags: 'i' }] }] },
    solucion: { comandos: ['prompt Zion$G', 'ver'] },
  },
  {
    id: 'alerta-02',
    mision: 'm02',
    minutos: 3,
    quien: 'tanque',
    titulo: 'Punto de encuentro',
    aviso: 'Las máquinas han abierto una brecha en la unidad C:. Toda la tripulación se reúne en D:.',
    practica: 'Llegar a D:\\Datos\\Fotos y listarla',
    enunciado: 'Ve a la carpeta `Fotos`, que está dentro de `D:\\Datos`, y **lista** lo que hay en ella.',
    validador: {
      t: 'all',
      items: [
        { nombre: 'Estar en Fotos', t: 'cwd', ruta: r`D:\Datos\Fotos` },
        { nombre: 'Listar lo que hay', t: 'out', contiene: 'playa.jpg', ambito: 'ultimo' },
      ],
    },
    solucion: { comandos: [r`cd /d D:\Datos\Fotos`, 'dir'] },
  },
  {
    id: 'alerta-03',
    mision: 'm03',
    minutos: 3,
    quien: 'switch',
    titulo: 'Refugio de emergencia',
    aviso: 'Las perforadoras están encima de Zion. Hace falta un refugio antes de que entren.',
    practica: 'Crear carpetas y comprobarlas con tree',
    enunciado: 'En `C:\\Taller`, crea la carpeta `Refugio` y, dentro de ella, `Agua` y `Armas`. Después, comprueba el resultado con `tree`.',
    validador: {
      t: 'all',
      items: [
        { nombre: 'Refugio, con Agua y Armas', t: 'fs', asserts: [{ arbolIgual: r`C:\Taller\Refugio`, esperado: { Agua: {}, Armas: {} } }] },
        { nombre: 'Comprobado con tree', t: 'ran', patron: r`^tree\b`, flags: 'i' },
      ],
    },
    solucion: { comandos: [r`md Refugio\Agua`, r`md Refugio\Armas`, 'tree'] },
  },
  {
    id: 'alerta-04',
    mision: 'm04',
    minutos: 3,
    quien: 'apoc',
    titulo: 'Salvar los planos',
    aviso: 'Los calamares buscan los planos de Zion. Los planos se salvan, el secreto desaparece.',
    practica: 'Copiar un fichero y borrar otro',
    enunciado: 'Deja una **copia** de `plano.txt` en la carpeta `Backup`, sin quitar el original, y **borra** `secreto.txt`.',
    validador: {
      t: 'all',
      items: [
        { nombre: 'Copia de plano.txt en Backup', t: 'fs', asserts: [{ existe: r`C:\Trabajo\plano.txt` }, { contenido: r`C:\Trabajo\Backup\plano.txt`, contiene: 'Plano de la nave' }] },
        { nombre: 'secreto.txt borrado', t: 'fs', asserts: [{ noExiste: r`C:\Trabajo\secreto.txt` }, { noExiste: r`C:\Trabajo\Backup\secreto.txt` }] },
      ],
    },
    solucion: { comandos: ['copy plano.txt Backup', 'del secreto.txt'] },
  },
  {
    id: 'alerta-05',
    mision: 'm05',
    minutos: 3,
    quien: 'mouse',
    titulo: 'Borrar las huellas',
    aviso: 'Hemos dejado temporales por todas partes y los calamares siguen el rastro hasta Zion.',
    practica: 'Borrar y mover en grupo con comodines',
    enunciado: 'En `C:\\Galeria`, borra **de una sola vez** todos los ficheros `.tmp` y mueve **de una sola vez** todos los `.jpg` a la carpeta `Fotos`.',
    validador: {
      t: 'all',
      items: [
        {
          nombre: 'Borrar los .tmp de una vez',
          t: 'all',
          items: [
            { t: 'ran', patron: r`^(del|erase)\s.*\*`, flags: 'i' },
            { t: 'fs', asserts: ['a', 'b', 'cache'].map((n) => ({ noExiste: `C:\\Galeria\\${n}.tmp` })) },
          ],
        },
        {
          nombre: 'Mover los .jpg de una vez',
          t: 'all',
          items: [
            { t: 'ran', patron: r`^move\s.*\*`, flags: 'i' },
            { t: 'fs', asserts: [{ arbolIgual: r`C:\Galeria\Fotos`, esperado: { 'foto1.jpg': '', 'foto2.jpg': '', 'foto10.jpg': '' } }] },
          ],
        },
      ],
    },
    solucion: { comandos: ['del *.tmp', 'move *.jpg Fotos'] },
  },
  {
    id: 'alerta-06',
    mision: 'm06',
    minutos: 4,
    quien: 'trinity',
    titulo: 'El rastreador oculto',
    aviso: 'Un rastreador escondido en el pendrive está guiando al enjambre hasta Zion.',
    practica: 'Encontrar y borrar un fichero oculto',
    enunciado: 'En `E:\\` hay escondido un `.exe` cuyo nombre empieza por `rastreador`. Encuéntralo y **bórralo**.',
    setup: { E: { 'rastreador_77.exe': { contenido: 'MZ...', attrs: 'rh', exe: 'Posición enviada a los agentes.' } } },
    validador: { t: 'fs', asserts: [{ noExiste: r`E:\rastreador_77.exe` }] },
    solucion: { comandos: ['dir /a:h', 'attrib -r -h rastreador_77.exe', 'del rastreador_77.exe'] },
  },
  {
    id: 'alerta-07',
    mision: 'm07',
    minutos: 3,
    quien: 'morfeo',
    titulo: 'Evacuar el proyecto',
    aviso: 'El muelle de Zion está a punto de caer. El proyecto entero tiene que salir en el pendrive.',
    practica: 'Copiar un árbol entero con xcopy',
    enunciado: 'Copia `C:\\Proyecto` **completo** en `E:\\Rescate`: todos los ficheros y todas las carpetas.',
    validador: {
      t: 'fs',
      asserts: [
        {
          arbolIgual: r`E:\Rescate`,
          esperado: { 'leeme.txt': '', src: { 'main.bat': '', util: { 'ayuda.txt': '' } }, docs: { 'manual.txt': '' }, vacia: {}, img: { iconos: {} } },
        },
      ],
    },
    solucion: { comandos: [r`xcopy C:\Proyecto E:\Rescate /e /i`] },
  },
  {
    id: 'alerta-08',
    mision: 'm08',
    minutos: 4,
    quien: 'tanque',
    titulo: 'Señal interceptada',
    aviso: 'Los agentes dirigen el ataque por radio. Tenemos su señal, pero viene mezclada con ruido.',
    practica: 'Filtrar líneas con find y guardarlas',
    enunciado: 'En `radio.txt` hay ruido y mensajes de los agentes. Guarda en `agentes.txt` **solo** las líneas que contengan la palabra `AGENTE`, sin escribirlas a mano.',
    setup: {
      C: {
        Datos: {
          'radio.txt': ['Ruido de fondo', 'AGENTE Smith en el sector 3', 'Ruido de fondo', 'Musica', 'AGENTE Brown en el muelle', 'AGENTE Jones sin novedad', 'Ruido de fondo'].join('\n'),
        },
      },
    },
    validador: {
      t: 'all',
      items: [
        {
          nombre: 'Líneas de AGENTE guardadas',
          t: 'fs',
          asserts: [
            { contenido: r`C:\Datos\agentes.txt`, contiene: 'AGENTE Smith en el sector 3' },
            { contenido: r`C:\Datos\agentes.txt`, contiene: 'AGENTE Brown en el muelle' },
            { contenido: r`C:\Datos\agentes.txt`, contiene: 'AGENTE Jones sin novedad' },
            { contenido: r`C:\Datos\agentes.txt`, regex: r`^(?![\s\S]*(Ruido|Musica))` },
          ],
        },
        { nombre: 'Sin escribirlas a mano', t: 'nunca', patron: r`^echo\b.*agente\s+(smith|brown|jones)`, flags: 'i' },
      ],
    },
    solucion: { comandos: ['find "AGENTE" radio.txt > agentes.txt'] },
  },
  {
    id: 'alerta-09',
    mision: 'm09',
    minutos: 5,
    quien: 'tanque',
    titulo: 'La baliza',
    aviso: 'El ataque ha dejado Zion sin radio. Cada consola tiene que emitir una señal de socorro.',
    practica: 'Escribir un .bat y ejecutarlo',
    enunciado: 'Crea en `C:\\Scripts` el script `baliza.bat` y ejecútalo. En pantalla debe verse **solo** `SOS Zion`.',
    validador: {
      t: 'all',
      items: [
        { nombre: 'El script muestra solo SOS Zion', t: 'script', ruta: r`C:\Scripts\baliza.bat`, casos: [{ salidaEsperada: ['SOS Zion'], modo: 'igual' }] },
        { nombre: 'Script ejecutado', t: 'out', contiene: 'SOS Zion', ambito: 'ultimo' },
      ],
    },
    solucion: { comandos: ['notepad baliza.bat', 'baliza'], ficheros: { [r`C:\Scripts\baliza.bat`]: '@echo off\necho SOS Zion' } },
  },
  {
    id: 'alerta-10',
    mision: 'm10',
    minutos: 5,
    quien: 'morfeo',
    titulo: 'Llamada a la tripulación',
    aviso: 'El enjambre se acerca y hay tripulantes fuera. Hay que llamarlos por su nombre, uno a uno.',
    practica: 'Un .bat con parámetro',
    enunciado:
      'Crea en `C:\\Fabrica` el script `llama.bat`, que recibe un nombre como **parámetro**. Con `llama Trinity` debe verse **solo** `Trinity, vuelve a la nave`. Se probará con otros nombres.',
    validador: {
      t: 'script',
      ruta: r`C:\Fabrica\llama.bat`,
      casos: ['Trinity', 'Apoc'].map((n) => ({ args: [n], salidaEsperada: [`${n}, vuelve a la nave`], modo: 'igual' as const })),
    },
    solucion: { comandos: ['notepad llama.bat', 'llama Trinity'], ficheros: { [r`C:\Fabrica\llama.bat`]: '@echo off\necho %1, vuelve a la nave' } },
  },
  {
    id: 'alerta-11',
    mision: 'm11',
    minutos: 5,
    quien: 'cypher',
    titulo: 'La compuerta',
    aviso: 'Las máquinas están ante la compuerta. Solo puede abrirse si hay llave.',
    practica: 'Un .bat que decide con if exist',
    enunciado:
      'Crea en `C:\\Scripts` el script `puerta.bat`. Si existe el fichero `llave.txt`, muestra **solo** `Abierta`; si no existe, **solo** `Cerrada`.',
    validador: {
      t: 'script',
      ruta: r`C:\Scripts\puerta.bat`,
      casos: [
        { salidaEsperada: ['Cerrada'], modo: 'igual' },
        { fsAdicional: { C: { Scripts: { 'llave.txt': 'Llave de Zion' } } }, salidaEsperada: ['Abierta'], modo: 'igual' },
      ],
    },
    solucion: {
      comandos: ['notepad puerta.bat', 'puerta'],
      ficheros: { [r`C:\Scripts\puerta.bat`]: '@echo off\nif exist llave.txt echo Abierta\nif not exist llave.txt echo Cerrada' },
    },
  },
  {
    id: 'alerta-12',
    mision: 'm12',
    minutos: 4,
    quien: 'mouse',
    titulo: 'Hangares de emergencia',
    aviso: 'Tres naves vuelven con los calamares detrás y no hay hangar para ninguna.',
    practica: 'Crear tres carpetas con un for',
    enunciado: 'En `C:\\Scripts`, crea las carpetas `Logos`, `Icaro` y `Vigilante` con **un solo** `for`, escrito en la consola.',
    validador: {
      t: 'all',
      items: [
        { nombre: 'Un solo for en la consola', t: 'ran', patron: r`^for\s+%[a-z]\s+in\s*\(.*\)\s*do\s+(md|mkdir)\b`, flags: 'i' },
        { nombre: 'Las tres carpetas creadas', t: 'fs', asserts: ['Logos', 'Icaro', 'Vigilante'].map((n) => ({ esCarpeta: `C:\\Scripts\\${n}` })) },
      ],
    },
    solucion: { comandos: ['for %i in (Logos Icaro Vigilante) do md %i'] },
  },
  {
    id: 'alerta-13',
    mision: 'm13',
    minutos: 4,
    quien: 'trinity',
    titulo: 'El topo',
    aviso: 'Cypher ha metido a un agente para abrir Zion a las máquinas. Hay que echarlo y avisar a Logos.',
    practica: 'Cerrar un proceso y hacer ping a una nave',
    enunciado: 'Cierra el proceso `agente_smith.exe`. Después, comprueba con `ping` que la nave `logos` responde.',
    validador: {
      t: 'all',
      items: [
        { nombre: 'agente_smith.exe cerrado', t: 'out', regex: r`^Correcto: se terminó el proceso ("agente_smith\.exe" )?con PID 6660\.`, ambito: 'cualquiera' },
        {
          nombre: 'logos responde al ping',
          t: 'all',
          items: [
            { t: 'ran', patron: r`^ping\s.*\blogos\b`, flags: 'i' },
            { t: 'out', regex: r`Respuesta desde 192\.168\.10\.8`, ambito: 'cualquiera' },
          ],
        },
      ],
    },
    solucion: { comandos: ['taskkill /im agente_smith.exe /f', 'ping logos'] },
  },
];
