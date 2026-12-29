import { describe, expect, it } from 'vitest';
import { MISIONES } from '../../src/content/missions';
import { EXTRAS } from '../../src/content/missions/extras';
import { r } from '../../src/content/missions/types';
import { SalidaCapturada, formatearRuta, rutaAbsoluta, type Shell } from '../../src/engine';
import { progresoADoc, progresoDesdeDoc } from '../../src/firebase/modelo';
import { crearEscenario } from '../../src/game/escenario';
import { conExtraHecho, contarExtras, esExtra, extraActivo, extraHecho, extraVisible, logrosDeExtras } from '../../src/game/extras';
import { type Progreso, progresoDe, progresoVacio, xpTotal } from '../../src/game/progreso';
import { type EventoOrden, marcaReloj, validar } from '../../src/game/validadores';
import { celdaAlumnoMision, cifrasAlumno, extrasPorMision } from '../../src/profesor/estadisticas';

const ids = MISIONES.map((m) => m.id);
const conExtras = (...hechos: string[]): Progreso => ({
  ...progresoVacio(),
  misiones: Object.fromEntries(
    hechos.map((id) => [id, conExtraHecho({ tutorialHecho: true, retos: {}, completada: true, estrellas: 3 }, id, { fallos: 4, ms: 1000 })]),
  ),
});

describe('contenido de los retos extra', () => {
  it('hay uno por misión, con enunciado y sin id repetido', () => {
    expect(Object.keys(EXTRAS)).toEqual(ids);
    for (const id of ids) {
      expect(EXTRAS[id].id).toBe(`${id}-extra`);
      expect(esExtra(EXTRAS[id].id)).toBe(true);
      expect(EXTRAS[id].enunciado.trim()).not.toBe('');
    }
    expect(MISIONES.flatMap((m) => m.retos).some((x) => esExtra(x.id))).toBe(false);
  });

  it.each(MISIONES.map((m) => [m.id, m] as const))('%s: no se supera sin hacer nada', async (_id, m) => {
    const r = await jugar(crearEscenario(m, EXTRAS[m.id], async () => {}), m.id, ['ver']);
    expect(r.ok).toBe(false);
  });
});

async function jugar(shell: Shell, id: string, comandos: string[]) {
  const eventos: EventoOrden[] = [];
  for (const linea of comandos) {
    const salida = new SalidaCapturada();
    const res = await shell.ejecutar(linea, { salida });
    eventos.push({ linea, salida: salida.texto, codigos: res.codigos, cwd: formatearRuta(shell.rutaActual()), prompt: shell.textoPrompt(), formatoPrompt: shell.formatoPrompt, reloj: marcaReloj(shell) });
  }
  return validar(EXTRAS[id].validador, { eventos, vfs: shell.vfs });
}

describe('trampas de los retos extra', () => {
  const m = (id: string) => MISIONES.find((x) => x.id === id)!;

  const oks = (r: Awaited<ReturnType<typeof jugar>>) => r.objetivos.filter((o) => !o.ok).map((o) => o.nombre);
  /** Juega la solución de referencia con algunas órdenes cambiadas y dice qué objetivos no se cumplen. */
  const conCambios = async (id: string, cambios: Record<string, string>, ...despues: string[]) => {
    const sol = EXTRAS[id].solucion.comandos!;
    for (const c of Object.keys(cambios)) expect(sol, id).toContain(c);
    const r = await jugar(crearEscenario(m(id), EXTRAS[id], async () => {}), id, [...sol.map((c) => cambios[c] ?? c), ...despues]);
    return oks(r);
  };

  it('m01: lo que cambia solo no se puede escribir a mano, y sí valen los códigos en vez de los signos', async () => {
    expect((await conCambios('m01', { 'prompt Neo [$P]$G': r`prompt Neo [C:\Users\Alumno]$G` }))[0]).toBe('Disfraz de Neo');
    expect((await conCambios('m01', { 'prompt $LSmith$G ($N)$G': 'prompt $LSmith$G (C)$G' }))[0]).toBe('Disfraz de Smith');
    expect((await conCambios('m01', { 'prompt Neo [$P]$G': 'prompt neo [$P]$G' }))[0]).toBe('Disfraz de Neo');
    expect(
      await conCambios('m01', {
        'help tree': 'tree /?',
        'prompt $LSmith$G ($N)$G': 'PROMPT $lSmith$g$S$C$n$F$g',
        'prompt Saldo = 100$$$G': 'prompt Saldo$S$Q$S100$$$G',
      }),
    ).toEqual([]);
  });

  it('m02: la marca solo vale dentro de la carpeta buena', async () => {
    const mal = await conCambios('m02', { [r`cd /d D:\Rastro\Azul\Norte`]: r`cd /d D:\Rastro\Verde\Sur` });
    expect(mal[0]).toBe('Hora junto a la clave buena');
    expect((await conCambios('m02', { [r`cd /d "E:\Pozos\Cofre 2"`]: r`cd /d "E:\Pozos\Cofre 3"` }))[0]).toBe('Fecha junto a la llave buena');
  });

  it('m02: la clave buena es la más grande y la llave buena, la más antigua de su carpeta', () => {
    const { vfs } = crearEscenario(m('m02'), EXTRAS.m02);
    const fichero = (ruta: string) => {
      const n = vfs.buscar(rutaAbsoluta(ruta));
      if (n?.tipo !== 'fichero') throw new Error(ruta);
      return n;
    };
    const claves = ['Rojo', 'Verde', 'Azul'].flatMap((c) => ['Norte', 'Sur'].map((s) => `${c}\\${s}`));
    const tamano = (c: string) => fichero(`D:\\Rastro\\${c}\\clave.txt`).contenido.length;
    expect([...claves].sort((a, b) => tamano(b) - tamano(a))[0]).toBe('Azul\\Norte');
    expect(vfs.buscar(rutaAbsoluta('D:\\Rastro\\Azul\\Norte\\sigue_en_Pozos.txt'))).not.toBeNull();
    const fecha = (n: number) => fichero(`E:\\Pozos\\Cofre ${n}\\llave.txt`).mtime.getTime();
    expect([1, 2, 3].sort((a, b) => fecha(a) - fecha(b))[0]).toBe(2);
  });

  it('m03: usar cd en cualquier momento lo impide, y copiar el modelo exige todas sus carpetas', async () => {
    expect(await conCambios('m03', {}, 'cd ..')).toEqual(['Sin usar cd']);
    expect(await conCambios('m03', { [r`md E:\Copia\Puente\Radar\Antena`]: r`md E:\Copia\Puente\Radar` })).toEqual(['Carpetas de C:\\Modelo en E:\\Copia']);
  });

  it('m04: no vale fiarse de los nombres ni guardar a quien está de baja', async () => {
    expect(await conCambios('m04', { 'del basura.txt': 'dir' })).toEqual(['Orden de Morfeo cumplida', 'Nada de más ni de menos']);
    expect(await conCambios('m04', { [r`del Registro\ficha3.txt`]: r`move Registro\ficha3.txt Registro\Logos\Dozer.txt` })).toEqual([
      'Fichas en la carpeta de su nave',
      'Nada de más ni de menos',
    ]);
  });

  it('m05: * en vez de ? se lleva ficheros de más, y no valen los nombres', async () => {
    expect(await conCambios('m05', { 'move cam?_2025.jpg Puerta': 'move cam*_2025.jpg Puerta' })).toContain('Fotos de 2025 repartidas');
    expect(await conCambios('m05', { 'copy log_ene??.txt Enero': 'copy log_ene*.txt Enero' })).toEqual(['Registros copiados en Enero']);
    expect(await conCambios('m05', { 'del t?.tmp': 'del t*.tmp' })).toEqual(['Temporales de una cifra borrados', 'Todo lo demás, como estaba']);
    for (const c of ['dir cam1_2025.jpg', 'dir cam1_2025.*', 'dir t1.tmp', 'dir web_mapa.html']) {
      expect(await conCambios('m05', {}, c), c).toEqual(['Sin escribir nombres de ficheros']);
    }
  });

  it('m06: el virus no es siempre un .exe, y el instalador es de Trinity', async () => {
    expect(await conCambios('m06', { 'del himno.mp3': 'del intro.mp3' })).toEqual(['Los cuatro virus, eliminados', 'Lo demás de Trinity, en su sitio']);
    expect(await conCambios('m06', {}, r`attrib -r E:\Trabajos\*.*`)).toEqual(['Lo demás de Trinity, en su sitio']);
  });

  it('m07: copiar encima deja ficheros de más, y traer todo de Trinity pisa lo nuevo', async () => {
    expect(await conCambios('m07', { [r`rd /s /q E:\Completa`]: 'ver', [r`xcopy C:\Proyecto E:\Completa /e /i`]: r`xcopy C:\Proyecto E:\Completa /e /i /y` })).toEqual([
      'E:\\Completa idéntica',
    ]);
    expect(await conCambios('m07', { [r`xcopy E:\Equipo\src\red C:\Proyecto\src\red /i`]: r`xcopy E:\Equipo C:\Proyecto /s /y` })).toContain('C:\\Proyecto ampliado');
  });

  it('m08: hay que buscar sin distinguir mayúsculas y sin la cabecera de find', async () => {
    const intrusos = r`type registro.log | find /i "smith" | find /i "denegado" | sort > Entrega\intrusos.txt`;
    expect(await conCambios('m08', { [intrusos]: intrusos.replaceAll(' /i', '') })).toEqual(['Contenido de intrusos.txt', 'Contenido de informe.txt']);
    const memoria = r`systeminfo | find /i "memoria" > Entrega\memoria.txt`;
    expect(await conCambios('m08', { [memoria]: memoria.replace('/i "m', '"M') })).toEqual(['Contenido de memoria.txt']);
    expect(await conCambios('m08', { [r`ver | find "Windows" >> Entrega\informe.txt`]: r`ver >> Entrega\informe.txt` })).toEqual(['Contenido de informe.txt']);
  });

  it('m09: cada script cuenta por separado, y no basta con que vaya bien la primera vez', async () => {
    const con = async (cambios: Record<string, [string, string]>) => {
      const shell = crearEscenario(m('m09'), EXTRAS.m09);
      for (const [ruta, texto] of Object.entries(EXTRAS.m09.solucion.ficheros!)) {
        const [a, b] = cambios[ruta.split('\\').pop()!] ?? ['', ''];
        expect(texto).toContain(a);
        shell.vfs.escribirFichero(rutaAbsoluta(ruta), texto.replace(a, b));
      }
      return oks(await jugar(shell, 'm09', ['ver']));
    };
    expect(await con({})).toEqual([]);
    expect(await con({ 'abre.bat': ['rd /s /q Turno', 'del Turno\\viejo.txt'] })).toEqual(['abre.bat']);
    expect(await con({ 'informe.bat': ['find /i', 'find'] })).toEqual(['informe.bat reparado']);
    expect(await con({ 'cierre.bat': ['> Cierre', '>> Cierre'] })).toEqual(['cierre.bat']);
  });
});

describe('soluciones distintas de la de referencia', () => {
  it('m13: el enunciado no nombra choice, así que también vale preguntar con set /p', async () => {
    const m = MISIONES.find((x) => x.id === 'm13')!;
    const [ruta, bat] = Object.entries(EXTRAS.m13.solucion.ficheros!)[0];
    const conSet = bat.replace('choice /c sn /m "Cerrar agentes"', 'set /p r=Cerrar agentes ').replace('if errorlevel 2 goto no', 'if /i "%r%"=="n" goto no');
    expect(conSet).not.toContain('choice');
    const shell = crearEscenario(m, EXTRAS.m13);
    shell.vfs.escribirFichero(rutaAbsoluta(ruta), conSet);
    expect((await jugar(shell, 'm13', ['ver'])).ok).toBe(true);
  });
});

describe('cuándo se ve la estrella', () => {
  const mision = (completada: boolean) => ({ tutorialHecho: true, retos: {}, completada, estrellas: 0 });
  it('solo con la misión completada, abierta y el extra activo', () => {
    expect(extraVisible({ acceso: 'ok', activo: true, mision: mision(true) })).toBe(true);
    expect(extraVisible({ acceso: 'ok', activo: true, mision: mision(false) })).toBe(false);
    expect(extraVisible({ acceso: 'ok', activo: false, mision: mision(true) })).toBe(false);
    expect(extraVisible({ acceso: 'profesor', activo: true, mision: mision(true) })).toBe(false);
  });
  it('el profesor los desactiva por misión; en modo local están todos', () => {
    expect(extraActivo(null, 3)).toBe(true);
    expect(extraActivo({ extrasDesactivados: [3] }, 3)).toBe(false);
    expect(extraActivo({ extrasDesactivados: [3] }, 4)).toBe(true);
  });
});

describe('progreso y logro', () => {
  it('da estrella extra pero no XP, y cuenta el primer intento', () => {
    const p = conExtras('m01', 'm04');
    expect(contarExtras(p)).toBe(2);
    expect(extraHecho(p, 'm02')).toBe(false);
    expect(xpTotal(p)).toBe(0);
    const m01 = progresoDe(p, 'm01');
    expect(conExtraHecho(m01, 'm01', { fallos: 0, ms: 1 })).toBe(m01);
  });

  it('va y vuelve de Firestore', () => {
    const p = conExtras('m01');
    expect(progresoDesdeDoc(progresoADoc(p, 'novato')).misiones).toEqual(p.misiones);
  });

  it('el logro llega con el último de los 13', () => {
    expect(logrosDeExtras(conExtras(...ids.slice(0, 11)), ids, 'm12')).toEqual([]);
    expect(logrosDeExtras(conExtras(...ids.slice(0, 12)), ids, 'm13')).toEqual(['todos_extras']);
  });

  it('en el panel van aparte: no suman errores ni tiempo a la misión', () => {
    const p = conExtras('m01');
    expect(cifrasAlumno(p)).toMatchObject({ extras: 1, errores: 0, estrellas: 3 });
    expect(celdaAlumnoMision(p, 'm01')).toMatchObject({ fallos: 0, ms: null });
    expect(extrasPorMision([p, undefined])[1]).toBe(1);
  });
});
