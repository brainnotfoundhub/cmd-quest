import { type Transparencias, consola, nota, pregunta, r, tarjetas } from './tipos';

export const t13: Transparencias = {
  mision: 13,
  objetivo: 'Hoy trabajáis como técnicos: redes, procesos y copias.',
  notasPortada: 'Pregunta para empezar: os llaman porque «**no va internet**». ¿**Qué miráis primero**? Hoy tenéis las órdenes que usa un técnico de verdad.\n\nTodo está **simulado**: no se toca la red ni los programas del aula.\n\n(Son **diez órdenes**: si lo ves largo, explica hasta los procesos, deja que jueguen y sigue otro día.)',
  diapos: [
    {
      titulo: '¿Quién soy?',
      cuerpo: [
        consola(r`$C:\Zion>hostname`, 'AULA-PC', r`$C:\Zion>whoami`, r`aula-pc\alumno`),
        tarjetas(['hostname', 'El nombre del equipo'], ['whoami', r`Equipo\usuario`, 'Con qué cuenta habéis entrado.']),
      ],
      notas: 'Es lo primero que pregunta un técnico por teléfono: ¿**desde qué equipo** llama y **con qué usuario**?',
    },
    {
      titulo: 'ipconfig: vuestro sitio en la red',
      cuerpo: [
        consola(r`$C:\Zion>ipconfig`, '…', '   Dirección IPv4. . . . . . . . . . . . . . : 192.168.10.25', '   Máscara de subred . . . . . . . . . . . . : 255.255.255.0', '   Puerta de enlace predeterminada . . . . . : 192.168.10.1', '…'),
        tarjetas(['', 'Dirección IPv4', 'Vuestro número en la red.'], ['', 'Máscara', 'Qué parte es la red y qué parte es el equipo.'], ['', 'Puerta de enlace', 'El router: la salida a internet.']),
      ],
      notas: 'La IP es como **el número de la casa** en una calle: con esta máscara, la calle es `192.168.10.` y la casa, el 25.\n\nSi un PC no tiene IPv4 o puerta de enlace, **ahí está el problema**.\n\n`ipconfig /all` lo enseña todo, también la **dirección física** (MAC).',
    },
    {
      titulo: 'ping: ¿hay alguien ahí?',
      cuerpo: [
        consola(
          r`$C:\Zion>ping zion`,
          '…',
          'Respuesta desde 192.168.10.2: bytes=32 tiempo=2ms TTL=128',
          '…',
          r`$C:\Zion>ping -n 2 oraculo`,
          '…',
          'Tiempo de espera agotado para esta solicitud.',
          '…',
        ),
        tarjetas(['Respuesta desde…', 'Está encendido y os oye'], ['Tiempo de espera agotado', 'Nadie contesta']),
        nota('Manda **4 mensajes**. Con `-n` elegís cuántos; con `-t` no para hasta Ctrl+C.'),
      ],
      notas: 'Es como **llamar a una puerta** y contar cuánto tardan en contestar.\n\nQue no responda no siempre significa que esté apagado: puede haber **un cortafuegos**.',
    },
    {
      titulo: 'tasklist: qué está en marcha',
      cuerpo: [
        consola(
          r`$C:\Zion>tasklist`,
          '…',
          'Nombre de imagen               PID Nombre de sesión Núm. de ses Uso de memor',
          '…',
          'explorer.exe                  4820 Console                    1   162.388 KB',
          'notepad.exe                   7340 Console                    1    18.452 KB',
          'centinela.exe                 8086 Console                    1    66.600 KB',
          '…',
        ),
        tarjetas(['PID', 'El número del proceso', 'Como un DNI: no se repite.'], ['/fi', 'Filtra la lista', 'Por ejemplo, `/fi "imagename eq notepad.exe"`']),
      ],
      notas: 'Es el **Administrador de tareas** en texto. Cada programa en marcha es un **proceso**.\n\nPregunta: ¿**cuál de estos tres** no debería estar ahí?',
    },
    {
      titulo: 'taskkill: cerrar un programa',
      cuerpo: [
        consola(
          r`$C:\Zion>taskkill /im centinela.exe`,
          'ERROR: no se puede terminar el proceso "centinela.exe" con PID 8086.',
          '…',
          r`$C:\Zion>taskkill /im centinela.exe /f`,
          'Correcto: se terminó el proceso "centinela.exe" con PID 8086.',
        ),
        tarjetas(['/im', 'Por su nombre', 'Con el .exe.'], ['/pid', 'Por su número'], ['/f', 'A la fuerza', 'Solo si no obedece.']),
      ],
      notas: 'Primero pedidlo **por las buenas**; `/f` **solo si no responde**, porque el programa no puede guardar nada.\n\n**No toquéis** los procesos de Windows.',
    },
    {
      titulo: 'findstr: buscar varias palabras',
      cuerpo: [
        consola(r`$C:\Zion>findstr /i /n "alerta error" registro.txt`, '3:08:15 ALERTA agente detectado en logos', '4:08:20 Error de red en el sector 7', '6:08:45 ALERTA agente detectado en zion'),
        tarjetas(['"alerta error"', 'Una u otra', 'Basta con que esté una.'], ['/i', 'Da igual la mayúscula'], ['/n', 'Número de línea', 'El 3, el 4 y el 6 del principio.']),
        nota('Para una frase entera, con sus espacios: `/c:"error de red"`'),
      ],
      notas: 'Diferencia con `find`: puede buscar **varias palabras** a la vez.\n\nPregunta: ¿**qué es el 3** del principio de la línea?',
    },
    {
      titulo: 'robocopy: la copia profesional',
      cuerpo: [
        consola(r`$C:\Zion>robocopy Datos C:\Copia /e`, '…', '               Total   Copiado   OmitidoNo coincidencia     ERROR    Extras', '…', ' Archivos:         4         4         0         0         0         0', '…'),
        tarjetas(['/e', 'Con subcarpetas', 'También las vacías.'], ['/mir', 'Copia exacta', 'Borra lo que sobra en el destino.']),
        nota('Si lo repetís, solo copia **lo que ha cambiado**.'),
      ],
      notas: 'Se parece a `xcopy`: hace lo mismo, pero **no pierde tiempo** con lo que ya está copiado.\n\nCuidado con `/mir`: **si os equivocáis de carpeta**, borra.',
    },
    {
      titulo: 'choice: preguntar con opciones',
      cuerpo: [
        consola(r`$C:\Zion>choice /c abc /m "Elige"`, 'Elige [a,b,c]?«b»', r`$C:\Zion>echo %errorlevel%`, '2'),
        tarjetas(['/c', 'Las teclas que valen'], ['/m', 'El texto de la pregunta']),
        pregunta('¿Por qué sale un 2?', 'Porque la **b** es la segunda opción de la lista.'),
      ],
      notas: 'Mejor que `set /p` **para menús**: no deja escribir una opción que no existe y **no hace falta pulsar Enter**.\n\nLa respuesta queda en `%errorlevel%`, que ya conocéis de la **misión 11**.',
    },
    {
      titulo: 'shutdown: apagar el equipo',
      cuerpo: [
        tarjetas(['/s', 'Apaga'], ['/r', 'Reinicia'], ['/t 60', 'Espera 60 segundos'], ['/a', 'Anula', 'Tenedla siempre a mano.']),
        consola(r`$C:\Zion>shutdown /s /t 60`, '…', r`$C:\Zion>shutdown /a`, '…'),
        nota('En el juego es **simulado**. En un PC de verdad, no.'),
      ],
      notas: 'Cuidado: en los equipos del aula **funciona de verdad**. Probadlo **solo dentro del juego**.\n\nUso real: dejar el PC haciendo algo y programar que **se apague después**.',
    },
  ],
  ordenes: {
    hostname: 'El nombre del equipo',
    whoami: 'Con qué usuario habéis entrado',
    ipconfig: 'La configuración de red',
    ping: 'Comprueba si otro equipo responde',
    tasklist: 'Los programas en marcha',
    taskkill: 'Cierra un programa',
    findstr: 'Busca varias palabras a la vez',
    robocopy: 'Copia carpetas, solo lo que cambia',
    choice: 'Pregunta con opciones',
    shutdown: 'Apaga o reinicia el equipo',
  },
  repaso: [
    ['Saber vuestra dirección IP', 'ipconfig'],
    ['Saber si el equipo zion responde', 'ping zion'],
    ['Ver los programas en marcha', 'tasklist'],
    ['Cerrar notepad.exe', 'taskkill /im notepad.exe'],
    ['Copiar Datos, con todo, en Copia', 'robocopy Datos Copia /e'],
    ['Anular un apagado', 'shutdown /a'],
  ],
};
