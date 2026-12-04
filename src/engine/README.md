# Motor del terminal

Módulo TypeScript sin DOM (GDD 7.1). Se prueba en Node con Vitest (`tests/engine`).

| Carpeta | Contenido |
|---|---|
| `vfs/` | Sistema de ficheros en memoria: unidades C, D y E, nodos, atributos, semillas de escenario, comodines y orden de NTFS |
| `path/` | Rutas de Windows: unidad, `\`, `.`, `..`, directorio actual por unidad |
| `parser/` | Línea → tubería de órdenes con sus redirecciones (`>`, `>>`, `<`, `|`, comillas, `^`) |
| `shell/` | Expansión de `%var%`, resolución de órdenes (internas, `[Aula]`, PATHEXT), redirecciones, tuberías, prompt e historial |
| `commands/` | Una orden por fichero. F1: `cd`/`chdir`, `echo`, `cls` y el cambio de unidad |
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

La UI escribe una línea en blanco y el prompt después de cada orden, como CMD.

## Fidelidad

Los textos de Windows están verificados con capturas reales (`tests/golden/windows`), salvo estos, marcados `[Sin captura]` en el código:

- `cd D:\x` desde otra unidad sin `/d`: cambia el directorio de D: sin cambiar de unidad (según la ayuda de CD; el profesor no tiene segunda unidad para capturarlo).
- `cd` a un fichero: `El nombre del directorio no es válido.`
- Unidad inexistente (`Q:`): `El sistema no puede encontrar la unidad especificada.`
- `%time%` con hora menor de 10: espacio delante (` 9:05:03,12`).
