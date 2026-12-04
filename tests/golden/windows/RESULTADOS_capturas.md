# Resultados de las capturas de Windows 11 es-ES (04/12/2026)

Fuente: ejecución v2 y captura extra v3 en el PC de Rodrigo (Windows 11, build 10.0.26300.9457, es-ES). La v2 se ejecutó **limpia**: 123 capturas en `C:\CMDQUEST_PRUEBA`, sin saltos ni repeticiones. Sustituye a la v1, que falló por los saltos de línea y no aporta nada que no esté en la v2. Las capturas están en `capturas_v2/` (sin `systeminfo`, que no se ha leído ni copiado) y en `capturas_extra_v3/`.

**Codificación:** CMD y sus órdenes internas escriben en CP850. `xcopy`, `tree`, `find`, `attrib` y `chcp` escriben en Windows-1252. Al importar los golden tests hay que convertir cada fichero desde su codificación.

## 1. Corrige el GDD v1.1 o las misiones

| Punto | GDD / misiones dicen | Windows real |
|---|---|---|
| Comando desconocido (6.x, 7.6) | `'xxx' no se reconoce…` | `"xxx" no se reconoce como un comando interno o externo,` / `programa o archivo por lotes ejecutable.` (**comillas dobles**) |
| `copy` sobrescribir (7.5, 7.6) | `¿Sobrescribir C:\ruta\x? (Sí/No/Todos):` | `¿Sobrescribir destino.txt? (Sí/No/Todo): ` → **Todo** en singular, y la ruta **tal como se escribió** (`c_T\destino\a.txt`), no la completa. Acepta **S, N y T**. Con `Y` o `A` vuelve a preguntar. Con comodín, antes de cada pregunta lista el nombre del origen. Tras `T` ya no pregunta por los siguientes. |
| `move` sobrescribir (7.5) | Igual que `copy`, `(Sí/No/Todos):` | `¿Sobrescribir C:\ruta\completa\a.txt? (Sí/No/Todo): ` → aquí sí sale la **ruta completa**. Acepta S, N y T. Con `N`: `Se han movido         0 archivos.` |
| `copy`/`move` en un .bat | Preguntan | **No preguntan** y sobrescriben sin avisar (solo preguntan con `/-y`). Afecta a los guiones de m09 a m12. |
| `copy` lanzado con `cmd /c` | — | Tampoco pregunta. Solo la consola interactiva pregunta. |
| `move` mensajes (7.5) | `        1 archivo(s) movido(s).` | Fichero: `Se han movido         1 archivos.` Carpeta: `Se ha(n) movido         1 directorio(s).` |
| `xcopy` F/D (7.5) | `¿Es X un nombre de archivo o un directorio en el destino? (F = archivo, D = directorio)` | Tres líneas: `¿X especifica un archivo` / `o un directorio como destino` / `(F = archivo, D = directorio)? `. **Solo acepta F o D** (con `A` vuelve a preguntar). |
| `xcopy` sobrescribir (m07-t5, m07-r4) | `¿Sobrescribir...? (Sí/No/Todos)` | `¿Desea sobrescribir C:\ruta\completa\x (Sí/No/Todo)? ` (ruta completa, sin dos puntos). `xcopy` **sí** pregunta aunque vaya dentro de `cmd /c`. |
| `xcopy` de un solo fichero | — | Lista el origen como `C:notas.txt` (unidad sin barra) y luego `1 archivo(s) copiado(s)`. Sin espacios delante y sin punto final (`copy` lleva 8 espacios y punto). |
| `goto` sin etiqueta (9.5) | `No se ha encontrado la etiqueta especificada para GOTO.` | `El sistema no encuentra la etiqueta por lotes especificada: noexiste`. Con `call :x` sale el mismo mensaje y el script **sigue**. |
| Nombre inválido (7.6) | `…no es correcta.` | `El nombre de archivo, el nombre de directorio o la sintaxis de la etiqueta del volumen no son correctos.` |
| `ren` destino existente (7.6) | `Ya existe un archivo con ese nombre o no se ha encontrado el archivo.` | Dos líneas: `Ya existe un archivo con el mismo nombre` / `o no se ha encontrado el archivo.` |
| `find` sin coincidencias (7.5) | No imprime nada | Con fichero imprime la cabecera igualmente: línea vacía + `---------- LISTA.TXT` |
| `ver` (7.5) | `[Versión 10.0.22631.xxxx]` | Línea vacía + `Microsoft Windows [Versión 10.0.26300.9457]` |
| `..` en `dir` (7.7) | `.` y `..` primero, salvo en la raíz | En una carpeta **colgada directamente de la raíz** (`C:\X`), `dir` muestra `.` pero **no** `..`, porque `..` es la raíz y tiene atributos oculto y de sistema. Sí sale con `dir /a`, `dir /a:h` y `dir /a:s`. En niveles más profundos salen los dos. |
| Orden de `dir` (7.7) | Alfabético sin distinguir mayúsculas | Orden de NTFS: compara en mayúsculas por código de carácter (`capturas_x` va antes que `captura_x.bat`, porque `S` < `_`) |
| `rd` inexistente | (ruta no existe) | `El sistema no puede encontrar el archivo especificado.` |
| `del` de solo lectura | `Acceso denegado.` | Dos líneas: `C:\ruta\completa\solo_lectura.txt` / `Acceso denegado.` |
| `tree` (7.5, m03-r) | Dibuja `├───`, `└───`, `│` | Se mantiene el GDD para la pantalla (ver sección 4). **Redirigido a fichero** cambia los dibujos aunque se use `chcp 65001`: `├───` y `└───` pasan a `+---`, y `│` pasa a `¦`. Con `tree /a` sale `+---` y `\---`. Si algún reto valida `tree > fichero`, el emulador debería reproducir esta versión. |

## 2. Confirma lo que dice el GDD

- **`date /t`** → `04/12/2026 ` (sin día de la semana, **con espacio final**). `%date%` → `04/12/2026` sin espacio. `time /t` → `21:49`. `%time%` → `21:49:18,72`.
- **`date` sin `/t`** → `La fecha actual es: 04/12/2026 ` / `Escriba la nueva fecha: (dd-mm-aa) ` / `El cliente no dispone de un privilegio requerido.` Con una fecha no válida: `El sistema no puede aceptar la fecha que escribió.` y vuelve a preguntar.
- **`time` sin `/t`** → `La hora actual es: 21:49:18,81` / `Escriba una nueva hora: ` / mismo error de privilegios.
- **`dir`:** formato de columnas, miles con `.`, `N archivos` / `N dirs … bytes libres`, `No se encuentra el archivo`. `dir /s` termina con `     Total de archivos en la lista:`. Con `dir C:\noexiste` no dice "ruta no encontrada": lista `C:\` y da `No se encuentra el archivo`.
- **`cd`:** sin argumentos muestra la ruta, admite espacios sin comillas, y una carpeta inexistente da `El sistema no puede encontrar la ruta especificada.`
- **`md`** existente → `Ya existe el subdirectorio o el archivo Documentos.` **`rd`** no vacío → `El directorio no está vacío.`
- **`rd /s`** → `rd_prueba\llena, ¿Está seguro (S/N)? ` (ruta tal como se escribió).
- **`del`** con comodín o carpeta → `C:\ruta\completa\del_prueba\*, ¿Está seguro (S/N)? ` (siempre ruta completa + `\*`). Inexistente → `No se pudo encontrar C:\ruta\x`.
- **`copy`:** `        1 archivo(s) copiado(s).`. Con comodín lista cada nombre. Sobre sí mismo → `No se puede copiar el archivo sobre sí mismo.` + `        0 archivo(s) copiado(s).` Origen inexistente → solo `El sistema no puede encontrar el archivo especificado.`
- **`type` con comodín (23.3 punto 4):** funciona. Por cada fichero escribe **en la salida de error** una línea vacía, el nombre y dos líneas vacías, y luego el contenido. Con `> nul` solo se ven los nombres. `type carpeta` → `Acceso denegado.`
- **`attrib`:** columnas fijas (A en la 1, S en la 4, H en la 5, R en la 6) y la ruta completa a partir de la columna 22: `A  SH                C:\…`.
- **`echo`:** `echo hola > f` guarda `hola ` + CRLF. `ECHO está activado.` / `ECHO está desactivado.` `echo.` guarda solo CRLF.
- **`find`:** `---------- LISTA.TXT` precedido de línea vacía, `/c` → `---------- LISTA.TXT: 3`, `/n` → `[2]Ana`. Sin comillas → `FIND: formato de parámetros incorrecto`.
- **`sort`** no distingue mayúsculas (`Ana`, `ana belen`, `carlos`, `Luis`…).
- **`more`** redirigido no pagina. `type x | more` añade una línea vacía al final.
- **`pause`** → `Presione una tecla para continuar . . . ` (con espacio final).
- **`if %x%==1` con `x` vacía** → `No se esperaba echo en este momento.`
- **`for`:** `%%i` en consola → `No se esperaba %%i en este momento.`
- **`.exe` gana a `.bat`:** con `prueba.exe` y `prueba.bat`, el .bat no se ejecutó. `PATHEXT` = `.COM;.EXE;.BAT;.CMD;…`
- **Eco activado en un .bat:** línea vacía y `C:\ruta>orden` antes de cada orden. Tras un error, el script sigue.
- **`set` de variable inexistente** → `Variable de entorno zzcmdquest  no definida` (dos espacios).

## 3. Puntos de `misiones/NOTAS_misiones.md`

1. **Pregunta de `xcopy`:** resuelto, ver tabla 1. **Hay que corregir `m07.ts` línea 53.**
2. **`del` ignora los ocultos:** confirmado. `del oculto.txt` → `No se pudo encontrar C:\…\oculto.txt`, y `del *.txt` deja el oculto.
3. **`attrib -r` en un fichero con H:** falla con `El archivo oculto no se restablece: C:\…\oculto_rl.txt`. Con S: `El archivo del sistema no se restablece: C:\…`. La redacción que suponía la nota era otra.
4. **`%0`:** sale tal como se escribió: `parametros` o `parametros.bat`. El validador que acepta los dos va bien. Además, `%2` conserva las comillas: `"dos con espacios"`.
5. **`set /p`:** sin resolver. Con la respuesta por tubería sale `Como te llamas? Hola Ana`, pero en consola real el alumno ve lo que teclea y su Enter.

**Validadores (m09, m11):** `date /t` y `pause` llevan un espacio final. Los casos actuales usan `modo: 'contiene'` y funcionan, pero conviene que la comparación recorte los espacios del final de cada línea.

## 4. Sigue pendiente

- ~~Letra de "Todo" y pregunta de `move`~~: resuelto con la v3 (ver tabla 1).
- **`tree` en pantalla:** no se puede capturar redirigiendo, porque Windows convierte los dibujos al escribir en un fichero, también con UTF-8. Que en pantalla salen `├───`, `└───` y `│` es el comportamiento conocido de Windows y el GDD ya lo dice, así que se da por bueno. Una captura de pantalla lo confirmaría del todo, pero no bloquea nada.
- **`00_MANUAL.txt` volvió sin rellenar otra vez:** Ctrl+C, paginado de `more`, pregunta de `copy` tecleada a mano, tildes en un .bat, tabla del teclado y `cd D:\`.
