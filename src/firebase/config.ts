// Configuración de la app web de Firebase (GDD 16.5). No es secreta: Firebase la publica en
// la propia web y la seguridad está en las reglas de Firestore. Se lee de variables de entorno
// al compilar (en GitHub: Settings → Secrets and variables → Actions → Variables).
// Sin estas variables la web funciona en "modo local": sin cuentas y con el progreso en el navegador.

export interface ConfigFirebase {
  apiKey: string;
  authDomain: string;
  projectId: string;
  appId: string;
}

export function leerConfig(env: Partial<Record<string, string | undefined>>): ConfigFirebase | null {
  const c = {
    apiKey: env.VITE_FIREBASE_API_KEY?.trim() ?? '',
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN?.trim() ?? '',
    projectId: env.VITE_FIREBASE_PROJECT_ID?.trim() ?? '',
    appId: env.VITE_FIREBASE_APP_ID?.trim() ?? '',
  };
  return c.apiKey && c.authDomain && c.projectId && c.appId ? c : null;
}

export const CONFIG_FIREBASE = leerConfig(import.meta.env);
