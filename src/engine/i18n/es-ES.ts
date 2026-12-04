// Textos del motor en español de España.
// Los mensajes de Windows están verificados contra Windows 11 es-ES (build 10.0.26300),
// salvo los marcados con [Sin captura], que siguen la documentación de Microsoft.

export const VERSION_WINDOWS = 'Microsoft Windows [Versión 10.0.26300.9457]';

export const MSG = {
  // Verificados (tests/golden/windows)
  noReconocido: (nombre: string) =>
    `"${nombre}" no se reconoce como un comando interno o externo,\nprograma o archivo por lotes ejecutable.`,
  archivoNoEncontrado: 'El sistema no puede encontrar el archivo especificado.',
  rutaNoEncontrada: 'El sistema no puede encontrar la ruta especificada.',
  accesoDenegado: 'Acceso denegado.',
  sintaxis: 'La sintaxis del comando no es correcta.',
  nombreInvalido:
    'El nombre de archivo, el nombre de directorio o la sintaxis de la etiqueta del volumen no son correctos.',
  ecoActivado: 'ECHO está activado.',
  ecoDesactivado: 'ECHO está desactivado.',

  noEncontradoArchivo: 'No se encuentra el archivo',
  yaExiste: (x: string) => `Ya existe el subdirectorio o el archivo ${x}.`,
  dirNoVacio: 'El directorio no está vacío.',
  renDestinoExiste: 'Ya existe un archivo con el mismo nombre\no no se ha encontrado el archivo.',
  delNoEncontrado: (ruta: string) => `No se pudo encontrar ${ruta}`,
  privilegio: 'El cliente no dispone de un privilegio requerido.',
  fechaNoValida: 'El sistema no puede aceptar la fecha que escribió.',
  copiadosCopy: (n: number) => `        ${n} archivo(s) copiado(s).`,
  copiadosXcopy: (n: number) => `${n} archivo(s) copiado(s)`,
  copiaSobreSiMismo: 'No se puede copiar el archivo sobre sí mismo.',
  copiaCiclica: 'No se puede realizar una copia cíclica',
  noSeEncuentraArchivo: (x: string) => `No se encuentra el archivo: ${x}`,
  noSeEncuentraRuta: (x: string) => `No se encuentra la ruta de acceso: ${x}`,
  movidosArchivos: (n: number) => `Se han movido ${String(n).padStart(9)} archivos.`,
  movidosDirs: (n: number) => `Se ha(n) movido ${String(n).padStart(9)} directorio(s).`,
  sobrescribir: (x: string) => `¿Sobrescribir ${x}? (Sí/No/Todo): `,
  sobrescribirXcopy: (x: string) => `¿Desea sobrescribir ${x} (Sí/No/Todo)? `,
  xcopyFD: (x: string) => `¿${x} especifica un archivo\no un directorio como destino\n(F = archivo, D = directorio)? `,
  estaSeguro: (x: string) => `${x}, ¿Está seguro (S/N)? `,
  attribOculto: (x: string) => `El archivo oculto no se restablece: ${x}`,
  attribSistema: (x: string) => `El archivo del sistema no se restablece: ${x}`,
  findFormato: 'FIND: formato de parámetros incorrecto',
  treeRutaNoValida: (x: string) => `Ruta de acceso no válida: ${x}`,
  treeSinSubcarpetas: 'No existe ninguna subcarpeta \n',
  masPaginado: '-- Más --',
  pausa: 'Presione una tecla para continuar . . . ',
  etiquetaNoEncontrada: (x: string) => `El sistema no encuentra la etiqueta por lotes especificada: ${x}`,
  noSeEsperaba: (x: string) => `No se esperaba ${x} en este momento.`,
  /** El nombre va tal como se escribió, con su espacio final si lo hay (`set x > f` da dos espacios). */
  variableNoDefinida: (x: string) => `Variable de entorno ${x} no definida`,
  terminarLotes: '¿Desea terminar el trabajo por lotes (S/N)? ',

  // [Sin captura] Necesitan una segunda unidad o un caso que no se capturó.
  unidadNoEncontrada: 'El sistema no puede encontrar la unidad especificada.',
  directorioNoValido: 'El nombre del directorio no es válido.',
  horaNoValida: 'El sistema no puede aceptar la hora que escribió.',
  rdEnUso: 'El proceso no tiene acceso al archivo porque está siendo utilizado por otro proceso.',
  helpNoCompatible: (x: string) => `Este comando no es compatible con la utilidad de ayuda. Pruebe "${x} /?".`,

  // Avisos del simulador (GDD 6.5). No son de Windows: llevan el prefijo [Aula].
  fueraDeAula: (nombre: string) =>
    `[Aula] El comando '${nombre}' existe en Windows, pero está desactivado en este simulador.`,
  noAprendido: (nombre: string, mision: number) =>
    `[Aula] Todavía no has aprendido '${nombre}'. Llegarás a él en la misión ${mision}.`,
  noSoportado: (que: string) => `[Aula] ${que} no está disponible en este simulador.`,
  noImplementado: (nombre: string) =>
    `[Aula] El comando '${nombre}' todavía no está implementado en el simulador.`,
  abrirFichero: (nombre: string) =>
    `[Aula] Abrir '${nombre}' con su programa no está disponible en este simulador.`,
  demasiadosPasos:
    '[Aula] El script ha ejecutado demasiadas líneas (¿un bucle con goto que no termina?) y se ha detenido.',
  soloEnBatch: (que: string) => `[Aula] ${que} solo funciona dentro de un script .bat.`,
  enBatchNo: (que: string) => `[Aula] ${que} no se puede usar dentro de un script .bat en este simulador.`,
  notepadSinFichero: '[Aula] Escribe notepad y el nombre del fichero. Ejemplo: notepad hola.bat',
  notepadSinCarpeta: (ruta: string) => `[Aula] No existe la carpeta ${ruta}.`,
  notepadEsCarpeta: (ruta: string) => `[Aula] ${ruta} es una carpeta, no un fichero.`,
  sinEditor: '[Aula] El editor no está disponible en esta pantalla.',
  salidaTruncada: '[Aula] Demasiada salida: se ha cortado para no bloquear el navegador.',
} as const;
