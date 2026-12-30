# Firebase (F5)

Cuentas, configuración global y progreso (GDD 15, 16 y 17).

- `config.ts`: lee la configuración web de las variables `VITE_FIREBASE_*` al compilar. Sin ellas la web
  arranca en **modo local** (sin cuentas, progreso en `localStorage`).
- `modelo.ts`: tipos de los documentos (`users`, `config/global`, `progress`) y conversión con el progreso del juego.
- `servicio.ts`: Auth (usuario → `usuario@cmdquest.local`), puesta en marcha del profesor inicial, listeners,
  transacción de progreso y altas de cuentas desde el panel del profesor.
- `salidas.ts`: vigilancia (`salidas/{uid}_{día}`): el alumno apunta cuándo deja la ventana del juego y el panel lo escucha.
- Reglas: `firebase/firestore.rules`, probadas con el emulador en `tests/reglas` (`npm run test:reglas`, necesita Java).

## Probar en local con emuladores

```sh
npx -y firebase-tools@15 emulators:start --only auth,firestore --project demo-cmdquest
# en otra terminal
VITE_FIREBASE_API_KEY=demo-key VITE_FIREBASE_AUTH_DOMAIN=demo-cmdquest.firebaseapp.com \
VITE_FIREBASE_PROJECT_ID=demo-cmdquest VITE_FIREBASE_APP_ID=1:1:web:1 VITE_FIREBASE_EMULADORES=1 npm run dev
```

Crea la primera cuenta en el emulador de Auth (`prof.algo@cmdquest.local`), entra con `prof.algo` y pulsa
"Ser el profesor inicial".
