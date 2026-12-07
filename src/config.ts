// Constantes globales (GDD 16.2). Cambiar aquí el nombre de la app o del Tutor.

export const APP_NAME = 'CMD Quest';
export const TUTOR_NAME = 'Tutor';

/** Avatar del Tutor (src/ui/avatar/variantes.ts): 'pelo-corto', 'barba', 'melena' o 'mono'. */
export const AVATAR_TUTOR = 'barba' as const;

/** Compilación de la rama `dev` (publicada en /cmd-quest/dev/): muestra un aviso y marca la pestaña. */
export const ES_DESARROLLO = import.meta.env.VITE_CANAL === 'dev' || import.meta.env.VITE_CANAL === 'nave';

/** Compilación de la rama `nave` (publicada en /cmd-quest/nave/): prueba del estilo «La nave». */
export const ES_NAVE = import.meta.env.VITE_CANAL === 'nave';

/** Dominio interno para los emails de Firebase Auth: usuario@EMAIL_DOMAIN (GDD 16.5). */
export const EMAIL_DOMAIN = 'cmdquest.local';

/** Peso de cada nivel de la Prueba final (GDD 12.2). Se rellena en la F8. */
export const PESOS_NIVEL: Record<number, number> = {};

/** Nivel a partir del cual se obtiene el rango Neo (GDD 5.3). Se fija en la F6. */
export const NIVEL_NEO = 0;
