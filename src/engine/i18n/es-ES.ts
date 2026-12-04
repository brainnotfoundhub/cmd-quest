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

  // [Sin captura] Necesitan una segunda unidad o un caso que no se capturó.
  unidadNoEncontrada: 'El sistema no puede encontrar la unidad especificada.',
  directorioNoValido: 'El nombre del directorio no es válido.',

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
  salidaTruncada: '[Aula] Demasiada salida: se ha cortado para no bloquear el navegador.',
} as const;
