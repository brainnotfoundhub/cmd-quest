import { type MissionDef, r } from './types';

// Misión 13 · Operador de red (GDD 11.14)
// Red, procesos y sistema: hostname, whoami, ipconfig, ping, tasklist, taskkill, findstr,
// robocopy, choice y shutdown. El equipo, la red y los procesos son ficticios
// (src/engine/sistema/maquina.ts): AULA-PC 192.168.10.25; responden zion, nabucodonosor,
// logos y router; oraculo no responde. Intrusos: centinela.exe y agente_smith/brown/jones.exe.

const REGISTRO = [
  '08:00 Conexion de nabucodonosor',
  '08:02 Todo en orden',
  '08:15 ALERTA agente detectado en logos',
  '08:20 Error de red en el sector 7',
  '08:31 Todo en orden',
  '08:45 ALERTA agente detectado en zion',
  '09:00 Conexion de Trinity',
].join('\n') + '\n';

export const m13: MissionDef = {
  id: 'm13',
  numero: 13,
  titulo: 'Operador de red',
  introduccion:
    'Los agentes se han colado en los equipos de Zion. Como operador, tienes que mirar la red, ver quién responde, cazar los procesos intrusos y poner a salvo los datos antes de que sea tarde.',
  comandosNuevos: ['hostname', 'whoami', 'ipconfig', 'ping', 'tasklist', 'taskkill', 'findstr', 'robocopy', 'choice', 'shutdown'],
  cwdInicial: 'C:\\Zion',
  baseFs: {
    C: {
      Users: { Alumno: { Documents: {}, Pictures: {}, Desktop: {} } },
      Zion: {
        'registro.txt': REGISTRO,
        Registros: {
          'lunes.txt': '10:00 Todo en orden\n10:15 ALERTA: agente en logos\n10:30 Todo en orden\n',
          'martes.txt': '11:00 Todo en orden\n11:20 alerta: puerta trasera abierta\n',
          'miercoles.txt': '12:00 Todo en orden\n12:40 Alerta: rastreador en la red\n12:55 Todo en orden\n',
        },
        Datos: {
          'planos.txt': 'Planos de los tuneles de Zion\n',
          'rutas.txt': 'Ruta segura: sector 3, sector 7, muelle\n',
          Mensajes: { 'morfeo.txt': 'Confia en el operador.\n', 'trinity.txt': 'Nos vemos en el muelle.\n' },
          Vacia: {},
        },
      },
    },
  },
  tutorial: [
    {
      id: 'm13-t0',
      titulo: 'Red y direcciones IP',
      informativo: true,
      texto:
        'Cada equipo de una red tiene una **dirección IP**, como `192.168.10.25`: cuatro números del 0 al 255 separados por puntos. Es como el número de su casa en la red. En esta misión vas a mirar tu red, comprobar quién responde, vigilar los programas en marcha y proteger los datos de Zion. Todo está **simulado**: no se toca la red ni los programas del ordenador de verdad.',
    },
    {
      id: 'm13-t1',
      texto:
        'Empieza por ti. `hostname` muestra el **nombre del equipo** y `whoami` con qué usuario has entrado, con el formato `equipo\\usuario`. Es lo primero que te pide un técnico para saber de qué PC le hablas. Escribe `hostname` y después `whoami`.',
      explicacion:
        '`hostname` respondió `AULA-PC`, el nombre del equipo en la red. `whoami` respondió `aula-pc\\alumno`: primero el equipo y, tras la barra, tu usuario. Con estos dos datos, un técnico sabe exactamente de qué PC y de qué cuenta le hablas.',
      comandoSugerido: 'whoami',
      solucion: { comandos: ['hostname', 'whoami'] },
      validador: {
        t: 'seq',
        items: [
          { nombre: 'Nombre del equipo', t: 'ran', patron: r`^hostname$`, flags: 'i' },
          { nombre: 'Tu usuario', t: 'ran', patron: r`^whoami$`, flags: 'i' },
        ],
      },
    },
    {
      id: 'm13-t2',
      texto:
        'Cuando un equipo no tiene internet, lo primero que se mira es `ipconfig`, que muestra la configuración de red: la **Dirección IPv4** (la tuya), la **Máscara de subred** (qué parte de la IP es la red) y la **Puerta de enlace** (el router por el que se sale a otras redes). Con `ipconfig /all` sale todo, también la **dirección física** (MAC) de la tarjeta. Escribe `ipconfig`.',
      explicacion:
        'Tu equipo tiene la IP `192.168.10.25`, con máscara `255.255.255.0`: todos los equipos que empiezan por `192.168.10.` están en tu misma red. La puerta de enlace, `192.168.10.1`, es el router por el que sales hacia fuera. Si un PC no tiene IPv4 o no tiene puerta de enlace, ahí está el problema.',
      comandoSugerido: 'ipconfig',
      validador: { t: 'ran', patron: r`^ipconfig(\s+/all)?$`, flags: 'i' },
    },
    {
      id: 'm13-t3',
      texto:
        '`ping` sirve para comprobar si otro equipo está encendido y conectado, o si llegas a internet: le manda 4 mensajes y espera su respuesta. Si responde, ves cuánto **tarda** (en milisegundos) y al final un resumen: enviados, recibidos y perdidos. Prueba `ping zion`.',
      explicacion:
        '`zion` respondió a los 4 mensajes, cada uno en unos pocos milisegundos, y el resumen dice `perdidos = 0`. Eso significa que el equipo está encendido y que la red entre los dos funciona. Fíjate en que `ping` también te dio su IP: `192.168.10.2`.',
      comandoSugerido: 'ping zion',
      validador: {
        t: 'all',
        items: [
          { nombre: 'Hacer ping a zion', t: 'ran', patron: r`^ping\s+zion$`, flags: 'i' },
          { nombre: '4 respuestas recibidas', t: 'out', contiene: 'recibidos = 4', ambito: 'ultimo' },
        ],
      },
    },
    {
      id: 'm13-t4',
      texto:
        'No todos responden. Con `-n` eliges cuántos mensajes mandar. Prueba `ping -n 2 oraculo`: cada mensaje sin respuesta da **Tiempo de espera agotado**. (Y `ping -t` no para nunca: se corta con **Ctrl+C**).',
      explicacion:
        'Los dos mensajes acabaron en `Tiempo de espera agotado` y el resumen dice `100% perdidos`: `oraculo` no contesta. Puede estar apagado, desconectado o con un cortafuegos que bloquea el ping. Saber esto ya acota mucho dónde buscar el fallo.',
      comandoSugerido: 'ping -n 2 oraculo',
      validador: { t: 'out', contiene: 'perdidos = 2', ambito: 'ultimo' },
    },
    {
      id: 'm13-t5',
      texto:
        'Cada programa en marcha es un **proceso**, con un número que lo identifica: el **PID**. `tasklist` los muestra todos, como el Administrador de tareas. Escribe `tasklist` y busca alguno que no debería estar ahí…',
      explicacion:
        'Cada fila es un proceso: su nombre, su **PID** y la memoria que usa. Muchos son de Windows (`System`, `svchost.exe`…) y no hay que tocarlos. Más abajo hay uno que no debería estar ahí; lo vas a cerrar dentro de un momento.',
      comandoSugerido: 'tasklist',
      validador: { t: 'ran', patron: r`^tasklist$`, flags: 'i' },
    },
    {
      id: 'm13-t6',
      texto:
        'La lista es larga. Para ver solo uno, filtra con `/fi`: `tasklist /fi "imagename eq notepad.exe"`. También vale lo que ya sabes: `tasklist | find "notepad"`.',
      explicacion:
        'De toda la lista solo quedó `notepad.exe`, con su PID, `7340`. El filtro `/fi` es como el `find` que ya conoces, pero dentro de `tasklist`. Con el PID ya podrías cerrarlo por número.',
      comandoSugerido: 'tasklist /fi "imagename eq notepad.exe"',
      validador: { t: 'out', contiene: 'notepad.exe', noContiene: 'explorer.exe', ambito: 'ultimo' },
    },
    {
      id: 'm13-t7',
      texto:
        '`taskkill` cierra un programa que se ha colgado o que no debería estar en marcha. `taskkill /im nombre` lo cierra por su nombre, con su `.exe`. También por número: `taskkill /pid 7340`. Cierra el Bloc de notas: `taskkill /im notepad.exe`.',
      explicacion:
        'El mensaje `Correcto: se envío la señal de término…` confirma que el Bloc de notas ha recibido la orden de cerrarse, y te recuerda su PID. Es como pulsar la X de su ventana: el programa se cierra de forma normal.',
      comandoSugerido: 'taskkill /im notepad.exe',
      validador: { t: 'out', regex: r`^Correcto: .*PID 7340\.`, ambito: 'ultimo' },
    },
    {
      id: 'm13-t8',
      texto:
        'Hay un intruso: `centinela.exe`. Prueba `taskkill /im centinela.exe` y verás que no obedece. Hay que **forzarlo** con `/f`. Ciérralo. (Los procesos de Windows, como `System`, no se dejan: **Acceso denegado**).',
      explicacion:
        'Con `/f` el mensaje cambia: `se terminó el proceso`. Ya no se lo pide amablemente: lo cierra a la fuerza, sin dejarle guardar nada. Úsalo solo cuando un programa no responde o no debería estar en marcha.',
      comandoSugerido: 'taskkill /im centinela.exe /f',
      validador: { t: 'out', regex: r`^Correcto: se terminó el proceso ("centinela\.exe" )?con PID 8086\.`, ambito: 'cualquiera' },
    },
    {
      id: 'm13-t9',
      texto:
        '`findstr` busca texto en ficheros, como `find`, pero es su hermano mayor: no necesita comillas para una palabra y busca **varias a la vez**. Prueba `findstr ALERTA registro.txt`.',
      explicacion:
        'Salieron solo las dos líneas que contienen `ALERTA`, sin comillas y sin la cabecera con el nombre del fichero que pone `find`. Igual que `find`, distingue mayúsculas si no le dices lo contrario.',
      comandoSugerido: 'findstr ALERTA registro.txt',
      validador: {
        t: 'all',
        items: [
          { nombre: 'Usar findstr', t: 'ran', patron: r`^findstr\s`, flags: 'i' },
          { nombre: 'Alertas en pantalla', t: 'out', contiene: 'agente detectado en zion', ambito: 'ultimo' },
        ],
      },
    },
    {
      id: 'm13-t10',
      texto:
        'Varias palabras entre comillas = **cualquiera** de ellas. `/i` no distingue mayúsculas y `/n` numera las líneas. Prueba `findstr /i /n "alerta error" registro.txt`. Para una frase con espacios se usa `/c:"frase"`.',
      explicacion:
        'Salieron las líneas con «alerta» **o** con «error», escritas de cualquier forma gracias a `/i`. El número de delante, como `3:`, es la línea del fichero en la que está, gracias a `/n`. Así sabes dónde mirar si abres el fichero.',
      comandoSugerido: 'findstr /i /n "alerta error" registro.txt',
      validador: { t: 'out', contiene: '4:08:20 Error de red', ambito: 'ultimo' },
    },
    {
      id: 'm13-t11',
      texto:
        '`robocopy` es la orden de los profesionales para las copias de seguridad. `robocopy origen destino` copia una carpeta entera y es **listo**: si lo repites, solo copia lo que ha cambiado. Con `/e` incluye las subcarpetas, también las vacías. Pon a salvo los datos: `robocopy Datos C:\\Copia /e`. (`/mir` deja el destino **idéntico** y borra lo que sobra: cuidado).',
      explicacion:
        '`robocopy` empieza con una cabecera (origen, destino y opciones) y luego lista lo que copia: `Nuevo dir` para cada carpeta y `Nuevo arch` para cada fichero, incluida la carpeta `Vacia` gracias a `/e`. Al final hay una tabla con el resumen. Si lo repites, verás que ya no copia nada, porque nada ha cambiado.',
      comandoSugerido: 'robocopy Datos C:\\Copia /e',
      validador: {
        t: 'fs',
        asserts: [{ esFichero: r`C:\Copia\Mensajes\morfeo.txt` }, { esCarpeta: r`C:\Copia\Vacia` }],
      },
    },
    {
      id: 'm13-t12',
      texto:
        '`choice` sirve para que un script haga una pregunta de opciones, como ¿Continuar? (S/N). Espera una tecla y deja en **ERRORLEVEL** el número de la elegida: 1 la primera, 2 la segunda… Prueba `choice /c abc /m "Elige"`, pulsa una letra y luego `echo %errorlevel%`.',
      explicacion:
        '`choice` mostró las opciones `[a,b,c]` y esperó una tecla. `echo %errorlevel%` dijo qué posición ocupa la que pulsaste: 1 para `a`, 2 para `b`, 3 para `c`. Un script usa ese número con `if errorlevel` para decidir qué hacer.',
      comandoSugerido: 'choice /c abc /m "Elige"',
      solucion: { comandos: ['choice /c abc /m "Elige"', 'echo %errorlevel%'], respuestas: ['b'] },
      validador: {
        t: 'seq',
        items: [
          { nombre: 'Usar choice', t: 'ran', patron: r`^choice(\s|$)`, flags: 'i' },
          { nombre: 'Ver %errorlevel%', t: 'ran', patron: r`^echo\s+%errorlevel%$`, flags: 'i' },
        ],
      },
    },
    {
      id: 'm13-t13',
      texto:
        'Por último, `shutdown` apaga o reinicia el equipo con una orden, por ejemplo para programar que se apague más tarde. `shutdown /s /t 60` apagaría el equipo dentro de 60 segundos (`/r` lo reiniciaría) y `shutdown /a` lo anula. Aquí es **simulado**. Prueba los dos, en ese orden.',
      explicacion:
        'Con `/s /t 60` el apagado quedó programado para dentro de 60 segundos, y `shutdown /a` lo anuló. En un PC de verdad el aviso sale en una notificación, no en la consola. Ten siempre a mano `shutdown /a`, por si te equivocas.',
      comandoSugerido: 'shutdown /s /t 60',
      solucion: { comandos: ['shutdown /s /t 60', 'shutdown /a'] },
      validador: {
        t: 'seq',
        items: [
          { nombre: 'Programar el apagado', t: 'ran', patron: r`^shutdown\s+/[sr]\s+/t\s+\d+$`, flags: 'i' },
          { nombre: 'Anularlo', t: 'ran', patron: r`^shutdown\s+/a$`, flags: 'i' },
        ],
      },
    },
  ],
  retos: [
    {
      id: 'm13-r1',
      titulo: '¿Quién está en línea?',
      enunciado: 'Comprueba si la nave `nabucodonosor` responde, enviando **solo 2** mensajes.',
      validador: {
        t: 'all',
        items: [
          { nombre: 'ping a nabucodonosor', t: 'ran', patron: r`^ping\s.*nabucodonosor`, flags: 'i' },
          { nombre: 'Solo 2 mensajes, respondidos', t: 'out', contiene: 'enviados = 2, recibidos = 2', ambito: 'cualquiera' },
        ],
      },
      pista1: '`ping` manda 4 mensajes si no le dices otra cosa. Hay una opción para cambiar cuántos.',
      pista2: '`ping -n 2 nabucodonosor`.',
      solucion: { comandos: ['ping -n 2 nabucodonosor'] },
    },
    {
      id: 'm13-r2',
      titulo: 'Ficha del equipo',
      enunciado:
        'Crea `ficha.txt` en `C:\\Zion` con el **nombre del equipo** en la primera línea y, debajo, **toda** la configuración de red (la que incluye la dirección física).',
      validador: {
        t: 'fs',
        asserts: [
          { contenido: r`C:\Zion\ficha.txt`, regex: r`^AULA-PC\n[\s\S]*Direcci.n f.sica[\s\S]*3C-7C-3F-1A-2B-3C` },
        ],
      },
      pista1: 'Dos órdenes: una crea el fichero con `>` y la otra añade al final con `>>`.',
      pista2: '`hostname > ficha.txt` y después `ipconfig /all >> ficha.txt`.',
      solucion: { comandos: ['hostname > ficha.txt', 'ipconfig /all >> ficha.txt'] },
    },
    {
      id: 'm13-r3',
      titulo: 'Caza de agentes',
      enunciado:
        'Tres agentes se han infiltrado y sus procesos empiezan por `agente`. Ciérralos **todos**. No se dejan cerrar por las buenas.',
      validador: {
        t: 'all',
        items: [
          { nombre: 'Agente Smith cerrado', t: 'out', regex: r`^Correcto: se terminó el proceso ("agente_smith\.exe" )?con PID 6660\.`, ambito: 'cualquiera' },
          { nombre: 'Agente Brown cerrado', t: 'out', regex: r`^Correcto: se terminó el proceso ("agente_brown\.exe" )?con PID 6661\.`, ambito: 'cualquiera' },
          { nombre: 'Agente Jones cerrado', t: 'out', regex: r`^Correcto: se terminó el proceso ("agente_jones\.exe" )?con PID 6662\.`, ambito: 'cualquiera' },
        ],
      },
      pista1: 'Búscalos con `tasklist`. En `taskkill /im` vale el comodín `*`, y para los que no obedecen hace falta una opción.',
      pista2: '`taskkill /im agente* /f`.',
      solucion: { comandos: ['taskkill /im agente* /f'] },
    },
    {
      id: 'm13-r4',
      titulo: 'Informe de alertas',
      enunciado:
        'En `Registros` hay un fichero por día. Guarda en `C:\\Zion\\alertas.txt` todas las líneas que contengan la palabra **alerta**, esté escrita como esté (`ALERTA`, `alerta`, `Alerta`…), de **todos** los ficheros.',
      validador: {
        t: 'fs',
        asserts: [
          { contenido: r`C:\Zion\alertas.txt`, contiene: 'agente en logos' },
          { contenido: r`C:\Zion\alertas.txt`, contiene: 'puerta trasera' },
          { contenido: r`C:\Zion\alertas.txt`, contiene: 'rastreador en la red' },
          { contenido: r`C:\Zion\alertas.txt`, regex: r`^(?![\s\S]*Todo en orden)` },
        ],
      },
      pista1: '`findstr` acepta comodines en el nombre del fichero y tiene una opción para no distinguir mayúsculas. Después, redirige con `>`.',
      pista2: '`findstr /i alerta Registros\\*.txt > alertas.txt`.',
      solucion: { comandos: [r`findstr /i alerta Registros\*.txt > alertas.txt`] },
    },
    {
      id: 'm13-r5',
      titulo: 'Jefe: el guardián de Zion',
      jefe: true,
      enunciado:
        'Crea `guardia.bat` en `C:\\Zion` que:\n1. Pregunte con `choice` (opciones S y N) `Copiar los datos`.\n2. Con **S**, copie `C:\\Zion\\Datos` en `C:\\Copia` con `robocopy`, subcarpetas incluidas, y muestre `Copia hecha`.\n3. Con **N**, muestre `Cancelado` y no copie nada.',
      validador: {
        t: 'script',
        ruta: r`C:\Zion\guardia.bat`,
        casos: [
          {
            stdin: ['s'],
            salidaEsperada: ['Copia hecha'],
            modo: 'contiene',
            noContiene: ['Cancelado'],
            efectosFs: [{ esFichero: r`C:\Copia\Mensajes\trinity.txt` }],
          },
          {
            // Un fichero nuevo en Datos que no debe llegar a C:\Copia (puede existir de antes).
            stdin: ['n'],
            fsAdicional: { C: { Zion: { Datos: { 'nuevo.txt': 'No me copies.\n' } } } },
            salidaEsperada: ['Cancelado'],
            modo: 'contiene',
            noContiene: ['Copia hecha'],
            efectosFs: [{ noExiste: r`C:\Copia\nuevo.txt` }],
          },
        ],
      },
      pista1: '`choice` deja 1 si eliges la primera opción y 2 si eliges la segunda. Comprueba primero el número más alto: `if errorlevel 2` es "2 o más".',
      pista2:
        'Esquema: `choice /c sn /m "Copiar los datos"`, `if errorlevel 2 goto no`, `robocopy C:\\Zion\\Datos C:\\Copia /e > nul`, `echo Copia hecha`, `goto fin`, `:no`, `echo Cancelado`, `:fin`.',
      solucion: {
        comandos: ['notepad guardia.bat', 'guardia'],
        respuestas: ['s'],
        ficheros: {
          'C:\\Zion\\guardia.bat': [
            '@echo off',
            'choice /c sn /m "Copiar los datos"',
            'if errorlevel 2 goto no',
            'robocopy C:\\Zion\\Datos C:\\Copia /e > nul',
            'echo Copia hecha',
            'goto fin',
            ':no',
            'echo Cancelado',
            ':fin',
          ].join('\n'),
        },
      },
    },
  ],
};
