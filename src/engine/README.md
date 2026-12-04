# Motor del terminal

Módulo TypeScript sin DOM (GDD 7.1). Se prueba en Node con Vitest (`tests/engine`).

| Carpeta | Contenido |
|---|---|
| `vfs/` | Sistema de ficheros en memoria: unidades C, D y E, nodos, atributos, semillas de escenario, comodines y orden de NTFS |
| `path/` | Rutas de Windows: unidad, `\`, `.`, `..`, directorio actual por unidad |
| `parser/` | Línea → tubería de órdenes con sus redirecciones (`>`, `>>`, `<`, `|`, comillas, `^`) |
| `shell/` | Expansión de `%var%`, resolución de órdenes (internas, `[Aula]`, PATHEXT), redirecciones, tuberías, prompt e historial |
| `commands/` | Órdenes internas. F1: `cd`, `echo`, `cls`. F2: `help`, `ver`, `prompt`, `date`, `time`, `systeminfo`, `exit`, `dir`, `md`, `rd`, `tree`, `type`, `copy`, `ren`, `move`, `del`, `attrib`, `xcopy`, `more`, `sort`, `find`. La ayuda `/?` sale de las capturas (`ayuda_textos.ts`, generado) |
| `io/` | Interfaces de salida y entrada que implementará la UI (F4), salida capturada y límite de líneas |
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

## Golden tests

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
