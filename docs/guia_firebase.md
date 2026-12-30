# Guía: poner en marcha Firebase para CMD Quest

Tiempo: unos 15 minutos. Plan gratuito (Spark): no hace falta tarjeta.

> **Importante.** Lo único que se copia es la *configuración web* de Firebase (apiKey, authDomain,
> projectId, appId). No es secreta: Firebase la publica en la propia web y la seguridad está en las
> reglas de Firestore. **Nunca** descargues ni pegues en ningún sitio una *clave de cuenta de servicio*
> (fichero JSON de "Cuentas de servicio"): CMD Quest no la necesita.

## 1. Crear el proyecto

1. Entra en <https://console.firebase.google.com> con tu cuenta de Google.
2. **Crear un proyecto** → nombre, por ejemplo `cmd-quest`. Google Analytics: puedes desactivarlo.

## 2. Activar el inicio de sesión con usuario y contraseña

1. Menú izquierdo → **Compilación → Authentication → Comenzar**.
2. Pestaña **Método de inicio de sesión** → **Correo electrónico/contraseña** → activa solo el primer
   interruptor → **Guardar**.

## 3. Crear la base de datos (Firestore)

1. **Compilación → Firestore Database → Crear base de datos**.
2. Edición **Standard**. Ubicación: **eur3 (europe-west)**. Ojo: la ubicación no se puede cambiar después.
3. Modo: **producción**.
4. Cuando esté creada, pestaña **Reglas**: borra lo que haya, pega el contenido completo del fichero
   [`firebase/firestore.rules`](../firebase/firestore.rules) del repositorio y pulsa **Publicar**.
   Si más adelante cambian las reglas (se avisa en la PR), repite este paso.

## 4. Registrar la app web y copiar su configuración

1. Rueda dentada → **Configuración del proyecto → General** → abajo, **Tus apps** → icono **`</>`** (Web).
2. Apodo: `cmd-quest-web`. **No** marques Firebase Hosting (usamos GitHub Pages). **Registrar app**.
3. Verás un bloque `const firebaseConfig = { ... }`. Necesitas cuatro valores: `apiKey`, `authDomain`,
   `projectId` y `appId`.

## 5. Pasar la configuración a GitHub

1. En el repositorio `cmd-quest`: **Settings → Secrets and variables → Actions → pestaña Variables**.
2. **New repository variable** cuatro veces (nombre exacto → valor sin comillas):

   | Nombre | Valor de `firebaseConfig` |
   |---|---|
   | `VITE_FIREBASE_API_KEY` | `apiKey` |
   | `VITE_FIREBASE_AUTH_DOMAIN` | `authDomain` |
   | `VITE_FIREBASE_PROJECT_ID` | `projectId` |
   | `VITE_FIREBASE_APP_ID` | `appId` |

3. **Actions → Desplegar en GitHub Pages → Run workflow** (o espera al siguiente merge en `main`).
   Mientras falte alguna variable, la web sigue en modo local, como ahora.

## 6. Crear tu cuenta de profesor

1. Firebase → **Authentication → Usuarios → Agregar usuario**.
2. Correo: `TU_USUARIO@cmdquest.local` (por ejemplo `prof.rodrigo@cmdquest.local`; solo minúsculas,
   números, `.`, `_` o `-`, de 3 a 20 caracteres). Contraseña: la que quieras (mínimo 6).
3. Abre la web, entra con el usuario **sin** `@cmdquest.local` (por ejemplo `prof.rodrigo`) y tu contraseña.
4. Aparece **Puesta en marcha**: escribe nombre y apellidos y pulsa **Ser el profesor inicial**.

Hazlo justo después de desplegar: hasta ese momento, la primera cuenta que entre podría ser el profesor.
Después ya no se puede repetir, y tu cuenta no se puede desactivar ni perder el rol.

## 7. Dar de alta a los alumnos

En la web: **Panel del profesor → Alta de una cuenta** (usuario, nombre, apellidos, contraseña). En el
mismo panel desbloqueas misiones y activas o desactivas cuentas. Una cuenta desactivada sale al momento.

### Resetear una cuenta

**Panel del profesor → Usuarios → Resetear** deja la cuenta como recién creada, sin vuelta atrás: borra misiones,
estrellas, logros, XP, rankings y notas de La Prueba, y conserva usuario, contraseña, nombre, alias y rol. Si el alumno
tiene la web abierta, se le recarga sola.

### Borrar una cuenta

**Panel del profesor → Usuarios → Borrar** elimina la cuenta y todos sus datos, sin vuelta atrás. Tu propia
cuenta y la del profesor inicial no se pueden borrar.

El usuario y la contraseña siguen guardados en Firebase, aunque ya no sirven para entrar en el juego. Solo hace
falta quitarlos si quieres volver a usar ese nombre: Firebase → **Authentication → Usuarios** → busca
`usuario@cmdquest.local` → menú **⋮** de la fila → **Borrar cuenta**.
