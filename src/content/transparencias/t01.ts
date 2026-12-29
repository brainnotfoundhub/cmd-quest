import { type Transparencias, consola, dos, nota, piezas, pregunta, r, rotulo, tarjetas } from './tipos';

export const t01: Transparencias = {
  mision: 1,
  objetivo: 'Hoy aprendes a hablar con Windows escribiendo.',
  notasPortada:
    'Pregunta para empezar: ¿quién ha visto en una película a alguien escribiendo en una pantalla negra? Eso es lo que van a hacer hoy.\n\nObjetivo: perder el miedo a la consola. Con las órdenes de hoy no se puede romper nada.',
  diapos: [
    {
      titulo: 'Tú escribes, Windows responde',
      cuerpo: [
        consola(r`$C:\Users\Alumno>ver`, 'Microsoft Windows [Versión 10.0.26300.9457]'),
        tarjetas(
          ['', '1. Escribes una orden', 'Aquí, la orden es `ver`.'],
          ['', '2. Pulsas Enter', 'Hasta entonces no pasa nada.'],
          ['', '3. Windows responde', 'Con texto, en la misma ventana.'],
        ),
        nota('Para abrirla en un PC: teclas **Win + R**, escribe `cmd` y pulsa **Enter**.'),
      ],
      notas:
        'Esto es la **consola** o CMD: no hay ratón ni iconos, solo texto.\n\nSi puedes, abre una de verdad con Win + R para que vean que existe en su PC.\n\nAviso: en Windows 11 el Terminal puede abrir PowerShell. Si pasa, se escribe `cmd` y Enter.',
    },
    {
      titulo: 'El prompt te dice dónde estás',
      cuerpo: [
        piezas(
          ['C:', 'ruta', 'Unidad', 'El disco'],
          [r`\Users`, 'ruta', 'Carpeta', 'Está dentro de C:'],
          [r`\Alumno`, 'ruta', 'Carpeta actual', 'Está dentro de Users'],
          ['>', 'texto', 'Te toca escribir', 'Windows espera tu orden'],
        ),
        nota('Si el prompt no sale, la orden anterior **todavía está trabajando**.'),
      ],
      notas:
        'Antes de hacer clic, pregunta: ¿qué creéis que significa cada trozo?\n\nSe lee de izquierda a derecha, de lo más grande a lo más pequeño. La última carpeta es la **carpeta actual**: las órdenes trabajan ahí si no dices otra cosa.\n\nEn la misión 2 se moverán y verán cómo cambia el prompt.',
    },
    {
      titulo: 'Casi todas las órdenes se escriben igual',
      cuerpo: [
        piezas(
          ['copy', 'orden', 'Comando', 'Qué haces'],
          ['/y', 'opcion', 'Opción', 'Cómo'],
          [r`C:\Datos\notas.txt`, 'ruta', 'Ruta de origen', 'Qué copia'],
          [r`D:\Copias`, 'ruta', 'Ruta de destino', 'Dónde lo deja'],
        ),
        tarjetas(
          ['', 'Separa con espacios', 'Entre una parte y la siguiente.'],
          ['', 'La opción lleva /', 'Puede no haber ninguna.'],
          ['', 'COPY o copy, da igual', 'No distingue mayúsculas.'],
        ),
      ],
      notas:
        'Tradúcelo a una frase: copia, sin preguntar, este fichero, a esta carpeta.\n\n`copy` es solo el ejemplo: hoy no la usan, llega en la misión 4.\n\nLos colores son los mismos en todas las misiones: verde el comando, ámbar la opción, azul la ruta.\n\nEl error más típico es olvidar un espacio.',
    },
    {
      titulo: 'No hay que memorizar: se pide ayuda',
      cuerpo: [
        dos(
          rotulo('¿No recuerdas cómo se llama?', consola('$>help', '…', 'CLS            Borra la pantalla.', '…', 'DATE           Muestra o establece la fecha.', '…')),
          rotulo('¿No sabes cómo se usa?', consola('$>cls /?', 'Borra la pantalla.', '', 'CLS')),
        ),
        nota('`help cls` y `cls /?` enseñan exactamente **lo mismo**.'),
      ],
      notas:
        'Idea clave: un técnico no se sabe todo de memoria, sabe **buscarlo**.\n\n`help` enseña una lista muy larga; aquí solo hay un trozo. `/?` detrás de una orden explica esa orden y sus opciones.\n\nPregunta: ¿cómo pediríais la ayuda de ver? (`ver /?` o `help ver`)\n\nEn los retos les hará falta leer una ayuda: insiste aquí.',
    },
    {
      titulo: 'Tres órdenes cortas',
      cuerpo: [
        tarjetas(
          ['cls', 'Limpia la pantalla', 'Solo borra el texto que ves.'],
          ['ver', 'Versión de Windows', 'Es lo primero que te pregunta un técnico.'],
          ['exit', 'Cierra la consola', 'En el juego, te devuelve al mapa.'],
        ),
        pregunta('Si escribo cls, ¿pierdo mis ficheros?', '**No.** Tus ficheros y carpetas siguen en su sitio.'),
      ],
      notas:
        'Haz la pregunta de abajo y pide manos alzadas antes del clic.\n\nEn `ver`, el número que va después de `10.0.` es la compilación: desde 22000 es Windows 11.\n\nLa primera vez que escriban `exit` en el tutorial no salen de la misión, es solo para practicar. Después sí les saca al mapa, con el avance guardado.',
    },
    {
      titulo: 'La fecha: con /t la miras, sin /t la cambias',
      cuerpo: [
        dos(
          rotulo('Solo la muestra', consola('$>date /t', '29/12/2026')),
          rotulo('Quiere cambiarla', consola('$>date', 'La fecha actual es: 29/12/2026', 'Escriba la nueva fecha: (dd-mm-aa)')),
        ),
        nota('¿Te ha pasado? Pulsa **Enter** sin escribir nada y sales.'),
        nota('Con la hora es igual: `time /t` la muestra y `time` intenta cambiarla.'),
      ],
      notas:
        'Es la trampa de la misión: el fallo más fácil de cometer hoy.\n\nPregunta: ¿qué pasará si quito `/t`?\n\nCambiar la fecha solo lo puede hacer un administrador.\n\nSirve para fijar la idea de **opción**: dos caracteres cambian por completo lo que hace la orden.',
    },
    {
      titulo: 'Cambiar la fecha: solo el administrador',
      cuerpo: [
        rotulo('Un usuario normal no puede', consola(r`$C:\Users\Alumno>date 15-03-2027`, 'El cliente no dispone de un privilegio requerido.')),
        rotulo('Un administrador, sí', tarjetas(['date 15-03-2027', 'Cambia la fecha'], ['time 10:30', 'Cambia la hora'])),
        nota('El **administrador** puede cambiar lo que afecta a todo el equipo.'),
        nota('En los PC del aula **no podréis**: hace falta permiso de administrador.'),
      ],
      notas:
        'Compáralo con el instituto: todos entran en clase, pero solo conserjería tiene las llaves del cuadro de luces.\n\nEn un PC propio: menú Inicio, escribir `cmd` y elegir «Ejecutar como administrador». Windows pide confirmación y el título de la ventana empieza por «Administrador:».\n\nPregunta: ¿por qué no puede cualquiera cambiar la hora? Porque la usan los registros, los certificados y las copias de seguridad.\n\nEn el juego se cambia el reloj **simulado**, no el del ordenador.',
    },
    {
      titulo: 'El prompt se puede cambiar',
      cuerpo: [
        dos(
          tarjetas(['$P', 'La carpeta actual'], ['$G', 'El signo >']),
          consola(r`$C:\Users\Alumno>prompt Neo$G`, '$Neo>prompt $P$G', r`$C:\Users\Alumno>`),
          0.36,
        ),
        nota('Al cerrar la consola, el prompt **vuelve a ser el de siempre**.'),
      ],
      notas:
        'Pregunta antes del primer clic: ¿cómo quedará el prompt?\n\n`Neo` se escribe tal cual; `$G` se convierte en el signo mayor que. Con `Neo>` ya no se ve en qué carpeta estás: por eso conviene volver a `$P$G`.\n\nHay más códigos en `prompt /?`. No digas cuáles: un reto va de buscarlos.',
    },
  ],
  ordenes: {
    help: 'Lista las órdenes que existen',
    '/?': 'Detrás de una orden, enseña su ayuda',
    cls: 'Limpia la pantalla',
    ver: 'Dice la versión de Windows',
    prompt: 'Cambia el texto del prompt',
    'date /t': 'Muestra la fecha',
    'time /t': 'Muestra la hora',
    'date dd-mm-aaaa': 'Cambia la fecha, como administrador',
    'time hh:mm': 'Cambia la hora, como administrador',
    exit: 'Cierra la consola',
  },
  repaso: [
    ['No recuerdas cómo se llama una orden', 'help'],
    ['Quieres saber qué opciones tiene cls', 'cls /?'],
    ['Hay tanto texto que no encuentras nada', 'cls'],
    ['Un técnico te pide la versión de Windows', 'ver'],
    ['Quieres ver la fecha, sin tocarla', 'date /t'],
    ['Has terminado', 'exit'],
  ],
};
