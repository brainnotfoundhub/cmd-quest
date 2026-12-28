import { describe, expect, it } from 'vitest';
import { MISIONES } from '../../src/content/missions';
import { EXTRAS } from '../../src/content/missions/extras';
import { SalidaCapturada, formatearRuta, rutaAbsoluta, type Shell } from '../../src/engine';
import { progresoADoc, progresoDesdeDoc } from '../../src/firebase/modelo';
import { crearEscenario } from '../../src/game/escenario';
import { conExtraHecho, contarExtras, esExtra, extraActivo, extraHecho, extraVisible, logrosDeExtras } from '../../src/game/extras';
import { type Progreso, progresoDe, progresoVacio, xpTotal } from '../../src/game/progreso';
import { type EventoOrden, validar } from '../../src/game/validadores';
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
    eventos.push({ linea, salida: salida.texto, codigos: res.codigos, cwd: formatearRuta(shell.rutaActual()), prompt: shell.textoPrompt(), formatoPrompt: shell.formatoPrompt });
  }
  return validar(EXTRAS[id].validador, { eventos, vfs: shell.vfs });
}

describe('trampas de los retos extra', () => {
  const m = (id: string) => MISIONES.find((x) => x.id === id)!;

  it('m03: usar cd en cualquier momento lo impide', async () => {
    const sol = EXTRAS.m03.solucion.comandos!;
    const r = await jugar(crearEscenario(m('m03'), EXTRAS.m03), 'm03', [...sol, 'cd ..']);
    expect(r).toEqual({ ok: false, objetivos: [{ ok: true, nombre: 'Árbol de carpetas' }, { ok: false, nombre: 'Sin usar cd' }] });
  });

  it('m05: * en vez de ? se lleva cámaras de más, y no valen los nombres completos', async () => {
    expect((await jugar(crearEscenario(m('m05'), EXTRAS.m05), 'm05', ['move *_2024.* Antiguo', 'move cam*_2025.jpg Puerta'])).ok).toBe(false);
    const r = await jugar(crearEscenario(m('m05'), EXTRAS.m05), 'm05', [
      'move *_2024.* Antiguo', 'move cam1_2025.jpg Puerta', 'move cam7_2025.jpg Puerta', 'del *.jpg',
    ]);
    expect(r.objetivos.map((o) => o.ok)).toEqual([true, true, true, false]);
  });

  it('m07: copiar encima sin borrar lo que sobra no basta', async () => {
    const r = await jugar(crearEscenario(m('m07'), EXTRAS.m07), 'm07', ['xcopy C:\\Proyecto E:\\Completa /e /i /y']);
    expect(r.objetivos[0].ok).toBe(false);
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
