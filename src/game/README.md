Lógica de juego (GDD 5, 6 y 10), sin React:

- `validadores.ts`: motor de validadores (`ran`, `out`, `cwd`, `prompt`, `fs`, `script`, `all`, `seq`, `nunca`) y objetivos parciales.
- `reglas.ts`: fallos por reto, pistas (3.er y 6.º fallo, se ven a petición), XP y estrellas.
- `extras.ts`: retos extra (uno por misión, contenido en `content/missions/extras.ts`): cuándo se ven, estrella y logro.
- `vigilancia.ts`: aviso al profesor de quién deja la ventana del juego: ajustes, detector de salidas y resumen.
- `escenario.ts`: escenario de cada reto (`baseFs` + `setup`) y del tutorial.
- `tutor.ts`: explicación del Tutor para cada código de error.
- `progreso.ts`: progreso en `localStorage` (F4). En la F5 pasa a Firestore.

`tests/game/retos.test.ts` comprueba que todos los retos, también los extra, se superan con su solución de referencia.
