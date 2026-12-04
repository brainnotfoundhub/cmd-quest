# Motor del terminal

Módulo TypeScript sin DOM (GDD 7.1). Se prueba en Node con Vitest (`tests/engine`).

| Carpeta | Contenido |
|---|---|
| `vfs/` | Sistema de ficheros en memoria: unidades C, D y E, nodos, atributos, semillas de escenario, comodines y orden de NTFS |
| `path/` | Rutas de Windows: unidad, `\`, `.`, `..`, directorio actual por unidad |
| `parser/` | Línea → tubería de órdenes con sus redirecciones (`>`, `>>`, `<`, `|`, comillas, `^`) |
| `shell/` | Expansión de `%var%`, resolución de órdenes (internas, `[Aula]`, PATHEXT), redirecciones, tuberías, prompt, historial e intérprete de scripts `.bat` (eco, etiquetas, `call`, Ctrl+C) |
| `batch/` | Estado de un script en curso (`MarcoBatch`), búsqueda de etiquetas y parámetros con comillas |
| `commands/` | Órdenes internas. F1: `cd`, `echo`, `cls`. F2: `help`, `ver`, `prompt`, `date`, `time`, `systeminfo`, `exit`, `dir`, `md`, `rd`, `tree`, `type`, `copy`, `ren`, `move`, `del`, `attrib`, `xcopy`, `more`, `sort`, `find`. F3: `set`, `if`, `goto`, `call`, `for`, `pause`, `rem`, `exit /b`, `notepad` y `copy con`. La ayuda `/?` sale de las capturas (`ayuda_textos.ts`, generado) |
| `io/` | Interfaces que implementará la UI (F4): salida, teclado, Ctrl+C (`Interrupcion`) y ventana del editor (`Editor`); salida capturada y límite de líneas |
| `errors/`, `i18n/` | Códigos de error para el Tutor y textos en es-ES |
| `serialize/` | VFS ↔ JSON para la persistencia local |

## Uso

```ts
import { Shell, Vfs, SalidaCapturada, politicaDeMision } from './engine';

const vfs = new Vfs(mision.baseFs);
const shell = new Shell({ vfs, cwdInicial: mision.cwdInicial, politica: politicaDeMision(mision.numero) });
const salida = new SalidaCapturada();
const r = await shell.ejecutar('cd Documents', { salida });
// r.codigos → errores para el Tutor; shell.textoPrompt() → 'C:\Users\Alumno\Documents>'
```

La UI escribe un salto de línea y el prompt después de cada orden, como CMD (la línea en blanco sale porque casi todas las órdenes terminan en salto de línea; `md` con un nombre no válido no, igual que en Windows).

## Scripts, `notepad` y `copy con` (F3)

- La UI pasa en `OpcionesEjecucion` el `editor` (ventana de `notepad`) y la `interrupcion`. Con Ctrl+C llama a `interrupcion.pedir()` y hace que la lectura de teclado pendiente devuelva `null`. El intérprete pregunta `¿Desea terminar el trabajo por lotes (S/N)?` entre líneas.
- `copy con` lee líneas del teclado: Ctrl+Z o F6 se envían como el carácter `\x1a` (la UI lo pinta `^Z`).
- `OpcionesShell.alGuardarFichero` avisa al guardar con `notepad` o terminar `copy con`, para validar el reto (GDD 10.2).
- Un script se para tras `maxPasosBatch` líneas (100.000) con un aviso `[Aula]`, y cede el control al navegador cada 500.

## Golden tests

`tests/engine/golden_f3.test.ts` ejecuta los `.bat` del guion (eco, parámetros, `set /p`, `if`, `goto`, `call`, `for`) y compara con su captura. `tests/engine/soluciones_batch.test.ts` escribe los `.bat` de las soluciones de las misiones 9 a 12 con `notepad` o `copy con` y los pasa por los casos de su validador.

`tests/engine/golden_f2.test.ts` repite en orden el guion de captura del profesor sobre una réplica de `C:\CMDQUEST_PRUEBA` y compara cada salida con la captura. Solo se ignoran los bytes libres, que cambiaban mientras el guion escribía ficheros.

## Fidelidad

Los textos de Windows están verificados con capturas reales (`tests/golden/windows`), salvo estos, marcados `[Sin captura]` en el código:

- `cd D:\x` desde otra unidad sin `/d`: cambia el directorio de D: sin cambiar de unidad (según la ayuda de CD; el profesor no tiene segunda unidad para capturarlo).
- `cd` a un fichero: `El nombre del directorio no es válido.`
- Unidad inexistente (`Q:`): `El sistema no puede encontrar la unidad especificada.`
- `%time%` con hora menor de 10: espacio delante (` 9:05:03,12`).
- `dir` con la carpeta padre inexistente, `rd` de un fichero o de la carpeta actual, `copy` a una ruta inexistente, `copy` de varios ficheros a uno (los une), `move` con comodines (lista cada fichero), `del` de una carpeta padre inexistente.
- `tree` sin etiqueta de volumen y de una carpeta sin subcarpetas; `tree` y `dir /s` no entran en carpetas ocultas.
- `time` con una hora no válida; `date`/`time` con el valor como argumento.
- `systeminfo`: etiquetas en formato de Windows 11 es-ES con datos ficticios (la captura real tiene datos del equipo del profesor y no se usó).
- `ren` con comodines: se aplica por nombre y extensión (`*.txt *.bak`, `img?.*`); los casos raros de Windows no se imitan.
- Eco de un script: el formato de las redirecciones (`echo hola  1>f.txt`) y de las tuberías. `rem` se muestra con espacio final.
- En la consola, `for` sin `@` muestra cada orden con el prompt antes de ejecutarla.
- `goto` a una etiqueta inexistente dentro de una subrutina (`call :x`) termina todo el script.
- Una redirección en una línea `for` o `if` se abre una vez para toda la línea (en CMD real, la de `for … do orden > f` se abre en cada vuelta).
- `copy con` a una carpeta que no existe: el error sale antes de escribir (Windows lo da al terminar).
- `notepad hola` sin extensión abre `hola.txt`, como el Bloc de notas real.
- Diferencias asumidas (GDD 9.8): sin `goto :eof`, `errorlevel`, `else`, `shift`, `setlocal`, `%*`, `set /a`, bloques entre paréntesis ni segunda expansión de `call`.
