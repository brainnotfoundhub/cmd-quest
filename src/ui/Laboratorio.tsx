// Laboratorio (GDD 13): terminal libre para practicar, sin XP ni validación. Se abre al completar
// la misión 1 y solo admite las órdenes de las misiones completadas. Su disco se guarda en este
// navegador (no en la red); se puede restablecer, exportar e importar.

import { type ChangeEvent, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { MISIONES } from '../content/missions';
import { POLITICA_LIBRE, type Shell, politicaDeLaboratorio } from '../engine';
import { abrirLaboratorio, borrarLaboratorio, estadoDe, guardarLaboratorio, importarLaboratorio, laboratorioNuevo } from '../game/laboratorio';
import { guardarContadores, leerContadores, logrosDeOrden } from '../game/logros';
import { Chuleta } from './Chuleta';
import { useDatos } from './contexto';
import { descargar } from './profesor/comun';
import { Terminal } from './terminal/Terminal';
import type { OrdenEjecutada } from './terminal/consola';
import './Mision.css';
import { useTitulo } from './titulo';
import { TextoDescifrado } from './TextoDescifrado';

export function Laboratorio() {
  const { sesion, progreso } = useDatos();
  useTitulo('Laboratorio');
  const profesor = sesion.t === 'dentro' && sesion.usuario.rol === 'profesor';
  const todasLocal = sesion.t === 'local' && localStorage.getItem('cmdq:local:todasAbiertas') === '1';
  const libre = profesor || todasLocal;
  const completadas = MISIONES.filter((m) => progreso.misiones[m.id]?.completada).map((m) => m.numero);
  if (!libre && !completadas.includes(1)) {
    return (
      <main className="pagina">
        <p>El Laboratorio se abre al completar la misión 1.</p>
        <Link to="/">Volver al mapa</Link>
      </main>
    );
  }
  return <Banco libre={libre} completadas={completadas} />;
}

function Banco({ libre, completadas }: { libre: boolean; completadas: number[] }) {
  const { claveLocal, ganarLogros } = useDatos();
  const clave = completadas.join(',');
  // oxlint-disable-next-line react-hooks/exhaustive-deps
  const politica = useMemo(() => (libre ? POLITICA_LIBRE : politicaDeLaboratorio(completadas)), [libre, clave]);
  const [shell, setShell] = useState<Shell>(() => abrirLaboratorio(claveLocal, politica));
  const [chuleta, setChuleta] = useState(false);
  const [confirmar, setConfirmar] = useState(false);
  const navegar = useNavigate();
  const [aviso, setAviso] = useState<string | null>(null);
  const importar = useRef<HTMLInputElement>(null);

  const alEjecutar = (o: OrdenEjecutada) => {
    if (!guardarLaboratorio(claveLocal, shell)) setAviso('El Laboratorio ya no cabe en el navegador: no se guardarán más cambios. Borra ficheros grandes o restablécelo.');
    // Las órdenes cuentan para el logro Explorador; todo lo que se ejecuta aquí es propio.
    const c = leerContadores(claveLocal);
    const ordenes = o.linea.trim() ? c.laboratorio + 1 : c.laboratorio;
    guardarContadores(claveLocal, { ...c, laboratorio: ordenes });
    ganarLogros(
      logrosDeOrden(
        { linea: o.linea, codigos: o.resultado.codigos, hechos: o.resultado.hechos },
        { laboratorio: { ordenes }, scriptPropio: () => true },
      ),
    );
  };

  const restablecer = () => {
    borrarLaboratorio(claveLocal);
    setShell(laboratorioNuevo(politica));
    setConfirmar(false);
    setAviso('Laboratorio restablecido.');
  };

  const alImportar = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    const s = importarLaboratorio(await f.text(), politica);
    if (!s) return setAviso('Ese fichero no es un Laboratorio exportado.');
    setShell(s);
    guardarLaboratorio(claveLocal, s);
    setAviso('Laboratorio importado.');
  };

  return (
    <div className="mision">
      <header className="mision__barra">
        <h1>
          <TextoDescifrado texto="Laboratorio" />
        </h1>
        <span className="mision__progreso">Terminal libre: aquí no hay retos ni fallos. Tu disco se guarda en este navegador.</span>
        <div className="mision__botones">
          <button type="button" className="boton boton--secundario" onClick={() => descargar('laboratorio_cmdquest.json', JSON.stringify(estadoDe(shell)), 'application/json')}>
            Exportar
          </button>
          <button type="button" className="boton boton--secundario" onClick={() => importar.current?.click()}>
            Importar
          </button>
          <input ref={importar} type="file" accept=".json,application/json" hidden onChange={(e) => void alImportar(e)} />
          <button type="button" className="boton boton--secundario" onClick={() => setConfirmar(true)}>
            Restablecer
          </button>
          <button type="button" className="boton boton--secundario" onClick={() => setChuleta(true)}>
            Chuleta de teclado
          </button>
          <Link to="/" className="boton mision__salir">
            Salir
          </Link>
        </div>
      </header>
      {(confirmar || aviso) && (
        <div className="laboratorio__aviso" role={confirmar ? 'alertdialog' : 'status'}>
          {confirmar ? (
            <>
              <span>¿Restablecer el Laboratorio? Se borra todo lo que has creado en él.</span>
              <button type="button" className="boton" onClick={restablecer}>
                Sí, restablecer
              </button>
              <button type="button" className="boton boton--secundario" onClick={() => setConfirmar(false)}>
                Cancelar
              </button>
            </>
          ) : (
            <>
              <span>{aviso}</span>
              <button type="button" className="boton boton--secundario" onClick={() => setAviso(null)}>
                Cerrar
              </button>
            </>
          )}
        </div>
      )}
      {!libre && (
        <p className="laboratorio__nota">
          Puedes usar las órdenes de las misiones que has completado ({completadas.length ? completadas.join(', ') : 'ninguna'}). Las demás se
          desbloquean al completar su misión.
        </p>
      )}
      <div className="mision__cuerpo mision__cuerpo--solo">
        <section className="mision__terminal" aria-label="Terminal">
          <Terminal shell={shell} alEjecutar={alEjecutar} alSalir={() => void navegar('/')} />
        </section>
      </div>
      {chuleta && <Chuleta alCerrar={() => setChuleta(false)} />}
    </div>
  );
}
