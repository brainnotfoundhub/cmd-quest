# CMD Quest

Aventura web gamificada para aprender la consola de Windows (CMD) y los scripts por lotes (`.bat`) en Formación Profesional.

El alumnado resuelve misiones en una terminal simulada en el navegador; el profesorado desbloquea misiones, sigue el ranking de la clase y lanza un examen final.

Web: https://brainnotfoundhub.github.io/cmd-quest/

## Estado

Fase **F0** (esqueleto). El plan completo (F0–F10) está en el GDD del proyecto.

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
```

## Estructura

```
src/
  engine/      motor del terminal, sin DOM (F1)
  content/     misiones y textos como datos tipados
    missions/  m02..m12 (m01 pendiente)
  game/        XP, estrellas, rangos, validadores (F4)
  firebase/    Auth y Firestore (F5)
  ui/          pantallas React
  styles/      tokens de diseño y estilos globales
  config.ts    APP_NAME, TUTOR_NAME, EMAIL_DOMAIN...
tests/         pruebas Vitest
```

## Despliegue

Cada push a `main` publica la web con `.github/workflows/deploy.yml`. Requiere, una sola vez, en **Settings → Pages → Build and deployment → Source: GitHub Actions**.
