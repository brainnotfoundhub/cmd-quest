# CMD Quest

Aventura web gamificada para aprender la consola de Windows (CMD) y los scripts por lotes (`.bat`) en Formación Profesional.

El alumnado resuelve misiones en una terminal simulada en el navegador; el profesorado desbloquea misiones, sigue el ranking de la clase y lanza un examen final.

Web: https://brainnotfoundhub.github.io/cmd-quest/

## Estado

Fases **F0 a F9** hechas; falta la **F10** (piloto con 2 o 3 alumnos para calibrar la Prueba).

- 13 misiones con tutorial, retos, un reto extra opcional, pistas, XP, estrellas, rangos y 12 logros.
- La Prueba final: 22 tareas en 5 niveles, nota 0-10 que solo ve el profesor.
- Panel del profesor: resumen, progreso de los alumnos, desbloqueo, ranking, Prueba, altas (también por CSV) y migración.
- Transparencias de clase por misión: se manejan desde el panel, con notas, y se proyectan en otra ventana (`src/content/transparencias`).
- Laboratorio con disco propio en el navegador, Perfil, ranking en tiempo real.
- Sin las variables de Firebase, la web funciona en **modo local** (sin cuentas, progreso en el navegador).

Para poner en marcha Firebase: [docs/guia_firebase.md](docs/guia_firebase.md).

## Stack

- Vite + React 18 + TypeScript (estricto)
- `react-router` con `HashRouter` (GitHub Pages no admite rutas limpias)
- xterm.js con un motor de comandos propio (desde la F1)
- Firebase plan Spark: Auth + Firestore en `eur3` (desde la F5)
- Vitest para las pruebas, oxlint para el lint
- GitHub Pages con GitHub Actions

## Desarrollo

Requiere Node 22 o superior.

```bash
npm install
npm run dev        # servidor local
npm test           # pruebas (Vitest)
npm run typecheck  # comprobación de tipos
npm run lint       # oxlint
npm run build      # genera dist/
npm run test:reglas  # reglas de Firestore con el emulador (necesita Java)
```

## Estructura

```
src/
  engine/      motor del terminal, sin DOM (F1)
  content/     misiones y textos como datos tipados
    missions/  m01..m12
    prueba.ts  las 22 tareas de La Prueba
  game/        validadores, XP, estrellas, rangos, logros, Prueba, Laboratorio
  profesor/    CSV de usuarios y cifras del panel
  firebase/    Auth y Firestore (F5)
  ui/          pantallas React
  styles/      tokens de diseño y estilos globales
  config.ts    APP_NAME, TUTOR_NAME, EMAIL_DOMAIN...
firebase/      reglas de Firestore
tests/         pruebas Vitest (tests/reglas: con el emulador)
```

## Despliegue

- `main` es producción: <https://brainnotfoundhub.github.io/cmd-quest/>.
- `dev` es desarrollo: <https://brainnotfoundhub.github.io/cmd-quest/dev/>. Lleva un aviso y `[DEV]` en la pestaña, y usa el mismo Firebase que producción.

Los cambios nuevos van a `dev` y pasan a `main` cuando están probados. Cada push a cualquiera de las dos publica ambas con `.github/workflows/deploy.yml` (el despliegue siempre se ejecuta desde `main`). Requiere, una sola vez, en **Settings → Pages → Build and deployment → Source: GitHub Actions**.
