// Códigos de error del motor (GDD 6.2). El Tutor tendrá una explicación por código (F4).

export type CodigoError =
  | 'NO_RECONOCIDO'
  | 'RUTA_NO_ENCONTRADA'
  | 'ARCHIVO_NO_ENCONTRADO'
  | 'ACCESO_DENEGADO'
  | 'SINTAXIS'
  | 'NOMBRE_INVALIDO'
  | 'DIRECTORIO_NO_VALIDO'
  | 'UNIDAD_NO_ENCONTRADA'
  | 'DIR_NO_VACIO'
  | 'YA_EXISTE'
  | 'DESTINO_INVALIDO'
  | 'PRIVILEGIO'
  | 'FUERA_DE_AULA'
  | 'NO_APRENDIDO'
  | 'NO_SOPORTADO'
  | 'NO_IMPLEMENTADO'
  | 'PARAMETRO_FALTA'
  | 'ETIQUETA_NO_ENCONTRADA';
