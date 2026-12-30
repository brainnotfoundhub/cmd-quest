import { type Transparencias, consola, dos, nota, piezas, pregunta, r, rotulo, tarjetas } from './tipos';

export const t06: Transparencias = {
  mision: 6,
  objetivo: 'Hoy aprendéis a encontrar lo que está escondido y a proteger ficheros.',
  notasPortada: 'Pregunta para empezar: ¿a quién se le ha llenado **un pendrive** de accesos directos raros? Muchos virus se esconden con un truco muy simple: **los atributos**. Hoy los vais a **cazar**.',
  diapos: [
    {
      titulo: 'Cada fichero tiene cuatro interruptores',
      cuerpo: [
        tarjetas(['R', 'Solo lectura', 'No deja borrarlo ni cambiarlo.'], ['H', 'Oculto', '`dir` no lo enseña.'], ['S', 'Sistema', 'Es de Windows, o eso dice.'], ['A', 'Modificado', 'Para las copias de seguridad.']),
        nota('Se llaman **atributos** y cada uno está puesto o quitado.'),
      ],
      notas: 'Vienen del inglés: **Read only, Hidden, System y Archive**.\n\nEn el Explorador, dos de ellos salen en **Propiedades**: «Solo lectura» y «Oculto».',
    },
    {
      titulo: 'attrib: ver los atributos',
      cuerpo: [
        consola(
          r`$E:\>attrib`,
          r`    H                E:\autorun.inf`,
          r`A                    E:\informe.txt`,
          r`A    R               E:\plano.txt`,
          '…',
          r`   SHR               E:\virus.exe`,
        ),
        pregunta('¿Cuál os parece sospechoso?', '`virus.exe`: es un programa, está oculto y se hace pasar por fichero de sistema.'),
      ],
      notas: 'Las letras de la izquierda son los **atributos puestos**.\n\nPregunta antes del clic: ¿**cuál es el raro**?',
    },
    {
      titulo: 'dir no lo cuenta todo',
      cuerpo: [
        dos(
          rotulo('Sin ocultos', consola(r`$E:\>dir`, '…', '29/12/2026  14:23                31 plano.txt', '29/12/2026  14:23                23 prueba.txt', '…')),
          rotulo('Solo los ocultos', consola(r`$E:\>dir /a:h`, '…', '29/12/2026  14:23                25 autorun.inf', '29/12/2026  14:23                 5 virus.exe', '…')),
        ),
        tarjetas(['dir /a', 'Todos', 'También ocultos y de sistema.'], ['dir /a:h', 'Solo los ocultos', 'La h es de hidden, oculto.']),
      ],
      notas: 'Pregunta: si `dir` no enseña el virus, ¿**significa que no está**?\n\nBuena costumbre con un **pendrive ajeno**: haced `dir /a`.',
    },
    {
      titulo: 'Con + lo ponéis, con - lo quitáis',
      cuerpo: [
        piezas(['attrib', 'orden', 'Comando'], ['-h', 'opcion', 'Quita oculto'], ['+r', 'opcion', 'Pone solo lectura'], ['prueba.txt', 'ruta', 'Fichero']),
        tarjetas(['+r  -r', 'Solo lectura'], ['+h  -h', 'Oculto'], ['+s  -s', 'Sistema'], ['+a  -a', 'Modificado']),
        nota('Podéis poner y quitar varios **en la misma orden**.'),
      ],
      notas: 'Es como encender y apagar **un interruptor**.\n\n**El orden de los signos da igual**: `attrib +r -h` hace lo mismo que `attrib -h +r`.',
    },
    {
      titulo: 'Un fichero protegido no se borra',
      cuerpo: [
        consola(r`$E:\>attrib +r prueba.txt`, r`$E:\>del prueba.txt`, r`E:\prueba.txt`, 'Acceso denegado.', r`$E:\>attrib -r prueba.txt`, r`$E:\>del prueba.txt`, r`$E:\>`),
        nota('Primero **quitáis la protección** y después borráis.'),
      ],
      notas: 'Es **el método** para la misión de hoy. Con el virus será igual, pero tiene tres atributos puestos: ¿**cuáles tendréis que quitar**?\n\n**No escribas la orden completa** del virus: es el reto final.',
    },
  ],
  ordenes: {
    attrib: 'Muestra los atributos',
    '+r': 'Pone solo lectura',
    '-r': 'Quita solo lectura',
    '+h': 'Oculta',
    '-h': 'Deja de ocultar',
    '+a': 'Marca como modificado',
    '-a': 'Quita esa marca',
    '+s': 'Marca como de sistema',
    '-s': 'Quita esa marca',
    'dir /a': 'Lista todo, también lo oculto',
    'dir /a:h': 'Lista solo lo oculto',
  },
  repaso: [
    ['Ver los atributos de los ficheros', 'attrib'],
    ['Ver solo los ficheros ocultos', 'dir /a:h'],
    ['Ocultar diario.txt', 'attrib +h diario.txt'],
    ['Proteger plano.txt para que no se borre', 'attrib +r plano.txt'],
    ['del dice «Acceso denegado» con nota.txt', 'attrib -r nota.txt'],
  ],
};
