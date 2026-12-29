import { type Transparencias, consola, dos, nota, piezas, pregunta, r, rotulo, script, tarjetas } from './tipos';

export const t12: Transparencias = {
  mision: 12,
  objetivo: 'Hoy vuestros scripts aprenden a repetir y a pedir ayuda a otros.',
  notasPortada: 'Pregunta para empezar: hay que crear **una carpeta para cada persona** de la clase. ¿Escribimos `md` treinta veces? Hoy lo hará **un bucle**.',
  diapos: [
    {
      titulo: 'for: repetir para cada uno',
      cuerpo: [
        piezas(['for', 'orden', 'Para cada'], ['%i', 'opcion', 'Variable', 'El de esta vuelta'], ['in (rojo verde)', 'texto', 'Lista', 'Los elementos'], ['do echo %i', 'orden', 'Orden', 'Lo que se repite']),
        consola(r`$C:\Scripts>for %i in (rojo verde) do echo %i`, '', r`C:\Scripts>echo rojo`, 'rojo', '', r`C:\Scripts>echo verde`, 'verde'),
      ],
      notas: 'Leedlo en español: «**para cada i en la lista** rojo, verde, haz: escribe i».\n\nPregunta: con cinco colores en la lista, ¿**cuántas vueltas da**?\n\nLa variable es **una sola letra** y distingue mayúsculas.',
    },
    {
      titulo: 'En un .bat, el % va doble',
      cuerpo: [
        dos(rotulo('En la consola: %i', consola(r`$C:\Scripts>for %i in (a b) do echo %i`, '…', 'a', '…', 'b')), rotulo('En un script: %%i', script('colores.bat', '@echo off', 'for %%i in (rojo verde azul) do echo Color: %%i'))),
        consola(r`$C:\Scripts>colores`, 'Color: rojo', 'Color: verde', 'Color: azul'),
        nota('Si os equivocáis de cantidad de `%`, el bucle **no funciona**.'),
      ],
      notas: 'Es el **error número uno** de la misión. Recordad: **consola, uno; script, dos**. (Repítelo varias veces.)\n\nCon `@echo off` ya no veis las órdenes de cada vuelta.',
    },
    {
      titulo: 'Un bucle por los ficheros',
      cuerpo: [
        consola(r`$C:\Scripts>for %i in (*.txt) do type %i`, '', r`C:\Scripts>type notas1.txt`, 'Uno', '', r`C:\Scripts>type notas2.txt`, 'Dos'),
        pregunta('Mañana hay veinte .txt en la carpeta. ¿Qué cambio en la orden?', '**Nada.** El comodín los recoge todos.'),
      ],
      notas: 'La lista puede ser **un comodín**, como en la misión 5: el bucle da **una vuelta por cada fichero** que encaja.',
    },
    {
      titulo: 'call: llamar a otro script y volver',
      cuerpo: [
        dos(
          script('jefe.bat', '@echo off', 'echo Empiezo', 'call otro.bat Zion', 'echo He vuelto'),
          consola(r`$C:\Scripts>jefe`, 'Empiezo', 'Hola desde otro.bat, he recibido: Zion', 'He vuelto'),
        ),
        tarjetas(['call otro.bat', 'Va y vuelve', 'Sigue en la línea siguiente.'], ['otro.bat', 'Va y no vuelve', 'Lo de después no se ejecuta.']),
        nota('Lo que pongáis detrás, el otro script lo recibe como `%1`, `%2`…'),
      ],
      notas: 'Es como una **llamada de teléfono**: preguntáis, os contestan y seguís con lo vuestro.\n\nPregunta: si quito `call`, ¿**qué línea deja de salir**? «He vuelto».',
    },
  ],
  ordenes: {
    for: 'Repite una orden para cada elemento',
    '%%i': 'La variable del bucle, dentro de un .bat',
    call: 'Ejecuta otro script y vuelve',
  },
  repaso: [
    ['La variable del bucle en la consola', '%i'],
    ['La variable del bucle en un .bat', '%%i'],
    ['Recorrer todos los .txt de la carpeta', 'in (*.txt)'],
    ['Lo que va justo antes de la orden que se repite', 'do'],
    ['Ejecutar copia.bat y seguir después', 'call copia.bat'],
  ],
};
