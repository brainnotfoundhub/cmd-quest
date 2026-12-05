// Explicaciones del Tutor para cada error del emulador (GDD 6.2). Tono: breve, amable,
// en segunda persona y sin culpar. El terminal siempre muestra el error real de Windows.

import type { CodigoError } from '../engine';

export interface Explicacion {
  titulo: string;
  explicacion: string;
}

export const EXPLICACIONES: Record<CodigoError, Explicacion> = {
  NO_RECONOCIDO: {
    titulo: 'Windows no conoce esa orden',
    explicacion:
      'Revisa cómo la has escrito: una letra de más o de menos basta para que Windows no la encuentre. Con `help` ves la lista de órdenes.',
  },
  RUTA_NO_ENCONTRADA: {
    titulo: 'Esa ruta no existe',
    explicacion:
      'Windows no encuentra esa ruta. Comprueba que la carpeta existe con `dir` y que has escrito bien los nombres, sobre todo las barras `\\`.',
  },
  ARCHIVO_NO_ENCONTRADO: {
    titulo: 'No encuentro ese fichero',
    explicacion: 'El fichero no está donde lo buscas. Mira con `dir` cómo se llama exactamente y en qué carpeta está.',
  },
  ACCESO_DENEGADO: {
    titulo: 'Acceso denegado',
    explicacion:
      'Windows no te deja hacer eso con ese fichero o carpeta. Puede ser de solo lectura (`attrib` lo muestra) o ser una carpeta donde esperaba un fichero.',
  },
  SINTAXIS: {
    titulo: 'La orden está mal construida',
    explicacion:
      'Falta algo o sobra algo. Mira la ayuda con `orden /?`. Si comparas variables con `if`, ponlas entre comillas: `if "%x%"=="1"`.',
  },
  NOMBRE_INVALIDO: {
    titulo: 'Nombre no válido',
    explicacion: 'Los nombres no pueden llevar `\\ / : * ? " < > |`. Si el nombre tiene espacios, escríbelo entre comillas.',
  },
  DIRECTORIO_NO_VALIDO: {
    titulo: 'Eso no es una carpeta',
    explicacion: 'Has usado el nombre de un fichero donde hacía falta una carpeta. Con `dir` ves cuáles son carpetas (`<DIR>`).',
  },
  UNIDAD_NO_ENCONTRADA: {
    titulo: 'Esa unidad no existe',
    explicacion: 'En este equipo hay tres unidades: `C:`, `D:` y `E:`.',
  },
  DIR_NO_VACIO: {
    titulo: 'La carpeta no está vacía',
    explicacion: '`rd` solo borra carpetas vacías. Para borrar una carpeta con todo lo que tiene dentro se usa `rd /s`.',
  },
  YA_EXISTE: {
    titulo: 'Ya existe',
    explicacion: 'Ya hay una carpeta o un fichero con ese nombre. Elige otro nombre o mira con `dir` lo que hay.',
  },
  DESTINO_INVALIDO: {
    titulo: 'Destino no válido',
    explicacion: 'El origen y el destino son el mismo, o el destino está dentro del origen. Elige otra carpeta de destino.',
  },
  PRIVILEGIO: {
    titulo: 'Hace falta ser administrador',
    explicacion: 'Cambiar la fecha o la hora del sistema requiere permisos de administrador. Para solo verlas usa `date /t` o `time /t`.',
  },
  FUERA_DE_AULA: {
    titulo: 'Desactivado en el aula',
    explicacion: 'Esa orden existe en Windows, pero este simulador no la ofrece. No has escrito nada mal.',
  },
  NO_APRENDIDO: {
    titulo: 'Todavía no',
    explicacion: 'Esa orden llegará en una misión más adelante. De momento resuelve el reto con lo que ya has visto.',
  },
  NO_SOPORTADO: {
    titulo: 'No disponible en el simulador',
    explicacion: 'Eso funciona en Windows de otra forma o no está en el simulador. Busca otra manera con las órdenes de la misión.',
  },
  NO_IMPLEMENTADO: {
    titulo: 'Aún no está',
    explicacion: 'Esta parte del simulador todavía no está hecha. Avisa al profesor.',
  },
  PARAMETRO_FALTA: {
    titulo: 'Falta un dato',
    explicacion: 'A la orden le falta un dato, por ejemplo el nombre del fichero. Mira el ejemplo del aviso.',
  },
  ETIQUETA_NO_ENCONTRADA: {
    titulo: 'No existe esa etiqueta',
    explicacion:
      'El `goto` o el `call` apunta a una etiqueta que no está en el script. La etiqueta se escribe con dos puntos (`:fin`), y en `goto` sin ellos (`goto fin`).',
  },
  VARIABLE_NO_DEFINIDA: {
    titulo: 'Esa variable no existe',
    explicacion: 'No hay ninguna variable con ese nombre. Créala con `set nombre=valor` y fíjate en no dejar espacios antes del `=`.',
  },
  HOST_NO_ENCONTRADO: {
    titulo: 'Ese equipo no existe en la red',
    explicacion:
      'Nadie responde a ese nombre: no se ha podido traducir a una dirección IP. Revisa cómo lo has escrito o prueba con la dirección IP directamente.',
  },
  PROCESO_NO_ENCONTRADO: {
    titulo: 'No hay ningún proceso así',
    explicacion:
      'No hay ningún programa en marcha con ese nombre o ese PID. Míralos con `tasklist` y copia el nombre exacto, con su `.exe`.',
  },
  PROCESO_NO_TERMINADO: {
    titulo: 'Ese proceso no se ha cerrado',
    explicacion:
      'Algunos programas no hacen caso a una petición normal: hay que forzarlos con `/f`. Los procesos del propio Windows no se pueden cerrar sin ser administrador.',
  },
};
