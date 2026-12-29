// Pantallas de trabajo (terminal a pantalla completa): sin cabecera ni fondo animado.

const PANTALLAS_DE_TRABAJO = ['/mision/', '/extra/', '/laboratorio', '/prueba', '/proyector', '/transparencias'];

export const esPantallaDeTrabajo = (ruta: string) => PANTALLAS_DE_TRABAJO.some((r) => ruta.startsWith(r));
