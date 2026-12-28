/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_FIREBASE_API_KEY?: string;
  readonly VITE_FIREBASE_AUTH_DOMAIN?: string;
  readonly VITE_FIREBASE_PROJECT_ID?: string;
  readonly VITE_FIREBASE_APP_ID?: string;
  /** `1`: usar los emuladores locales de Auth y Firestore (desarrollo y pruebas). */
  readonly VITE_FIREBASE_EMULADORES?: string;
  /** `dev`: compilación de la rama de desarrollo (se publica en /cmd-quest/dev/). `gamificacion`: la de /cmd-quest/gamificacion/. */
  readonly VITE_CANAL?: string;
}
