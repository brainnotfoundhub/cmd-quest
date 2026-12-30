// Usuarios (GDD 15 y 15.1 a 15.3): alta individual y por CSV, activar, desactivar, resetear
// o borrar, rol y migración de progreso de una cuenta a otra.

import { type ChangeEvent, type FormEvent, type ReactNode, useEffect, useRef, useState } from 'react';
import { PATRON_USUARIO, ROLES, type Rol, aliasPorDefecto, emailDe } from '../../firebase/modelo';
import { type ServicioFirebase, esPermisoDenegado } from '../../firebase/servicio';
import { type FilaCsv, PLANTILLA, aCsv, leerCsv } from '../../profesor/csv';
import type { DatosPanel, Fila } from '../Profesor';
import { CampoContrasena } from './CampoContrasena';
import { descargar } from './comun';

interface Props {
  datos: DatosPanel;
  servicio: ServicioFirebase;
  uidProfesor: string;
  recargar: () => Promise<void>;
}

/** Pausa entre altas del CSV, para no chocar con los límites de Firebase Auth (GDD 15.1). */
const PAUSA_ALTAS_MS = 400;

const MENSAJE_ALTA = {
  // Las cuentas del panel ya se comprueban antes: si Firebase dice que existe, solo queda su acceso.
  existe: 'ese nombre sigue ocupado en Firebase (pasa al borrar una cuenta); elige otro o borra su acceso en la consola de Firebase (Authentication → Usuarios)',
  contrasena: 'contraseña demasiado débil',
  otro: 'error al crear la cuenta',
} as const;

export function Usuarios({ datos, servicio, uidProfesor, recargar }: Props) {
  const [aviso, setAviso] = useState<string | null>(null);
  const [borrada, setBorrada] = useState<string | null>(null);
  const existentes = {
    usuarios: new Set(datos.usuarios.map((u) => u.usuario.toLowerCase())),
    alias: new Set(datos.usuarios.map((u) => u.alias.toLowerCase())),
  };
  return (
    <div className="profesor__columnas usuarios__columnas">
      {aviso && (
        <p className="profesor__ok" role="status">
          {aviso}
        </p>
      )}
      {borrada && (
        <p className="profesor__ok" role="status">
          Cuenta <code>{borrada}</code> borrada con todos sus datos. Ya no puede entrar en el juego. Para volver a usar ese nombre de usuario,
          borra también <code>{emailDe(borrada)}</code> en{' '}
          <a href={servicio.consolaAccesos} target="_blank" rel="noreferrer">
            la consola de Firebase
          </a>
          .
        </p>
      )}
      <AltaIndividual
        servicio={servicio}
        uidProfesor={uidProfesor}
        existentes={existentes}
        alCrear={(m) => {
          setBorrada(null);
          setAviso(m);
          void recargar();
        }}
      />
      <AltaCsv servicio={servicio} uidProfesor={uidProfesor} existentes={existentes} alTerminar={() => void recargar()} />
      <TablaUsuarios datos={datos} servicio={servicio} uidProfesor={uidProfesor} recargar={recargar} alBorrar={(usuario) => {
        setAviso(null);
        setBorrada(usuario);
      }} alResetear={(usuario) => {
        setBorrada(null);
        setAviso(`Cuenta ${usuario} reseteada: ha quedado como recién creada. Entra con su usuario y contraseña de siempre.`);
      }} />
      <Migrar datos={datos} servicio={servicio} alMigrar={(m) => {
        setBorrada(null);
        setAviso(m);
        void recargar();
      }} />
    </div>
  );
}

type Existentes = { usuarios: Set<string>; alias: Set<string> };

function AltaIndividual({
  servicio,
  uidProfesor,
  existentes,
  alCrear,
}: {
  servicio: ServicioFirebase;
  uidProfesor: string;
  existentes: Existentes;
  alCrear: (mensaje: string) => void;
}) {
  const vacio = { usuario: '', nombre: '', apellidos: '', alias: '', contrasena: '', rol: 'alumno' as Rol };
  const [f, setF] = useState(vacio);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  // Tras cada alta el campo de la contraseña empieza de nuevo, oculto.
  const [altas, setAltas] = useState(0);
  const campo = (k: keyof typeof f) => ({
    value: f[k],
    onChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value }),
  });

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    const usuario = f.usuario.trim().toLowerCase();
    const alias = f.alias.trim() || aliasPorDefecto(f.nombre, f.apellidos);
    if (!PATRON_USUARIO.test(usuario)) return setError('Usuario: de 3 a 20 minúsculas, números, puntos, guiones o guiones bajos.');
    if (existentes.usuarios.has(usuario)) return setError('Ya existe una cuenta con ese usuario.');
    if (f.contrasena.length < 6) return setError('La contraseña necesita al menos 6 caracteres.');
    if (alias.length < 2 || alias.length > 16) return setError('El alias debe tener de 2 a 16 caracteres.');
    if (existentes.alias.has(alias.toLowerCase())) return setError(`El alias ${alias} ya lo usa otra cuenta. Escribe otro.`);
    setEnviando(true);
    const r = await servicio.crearCuenta({ usuario, nombre: f.nombre.trim(), apellidos: f.apellidos.trim(), alias, rol: f.rol, contrasena: f.contrasena }, uidProfesor);
    setEnviando(false);
    if (r === 'ok') {
      setError(null);
      setF(vacio);
      setAltas((n) => n + 1);
      alCrear(`Cuenta ${usuario} creada. Pásale su usuario y contraseña.`);
    } else {
      setError(`No se ha creado: ${MENSAJE_ALTA[r]}.`);
    }
  };

  return (
    <section className="profesor__seccion" aria-labelledby="t-alta">
      <h2 id="t-alta">Alta de una cuenta</h2>
      <form className="profesor__alta" onSubmit={(e) => void enviar(e)}>
        <label>
          Usuario
          <input className="campo" {...campo('usuario')} required autoCapitalize="none" spellCheck={false} />
        </label>
        <label>
          Nombre
          <input className="campo" {...campo('nombre')} required />
        </label>
        <label>
          Apellidos
          <input className="campo" {...campo('apellidos')} required />
        </label>
        <label>
          Alias (opcional)
          <input className="campo" {...campo('alias')} />
        </label>
        <CampoContrasena key={altas} {...campo('contrasena')} />
        <label>
          Rol
          <select className="campo" {...campo('rol')}>
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </label>
        {error && (
          <p className="acceso__error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="boton" disabled={enviando}>
          {enviando ? 'Creando…' : 'Crear cuenta'}
        </button>
      </form>
    </section>
  );
}

interface Informe {
  fila: FilaCsv;
  resultado: string;
}

function AltaCsv({
  servicio,
  uidProfesor,
  existentes,
  alTerminar,
}: {
  servicio: ServicioFirebase;
  uidProfesor: string;
  existentes: Existentes;
  alTerminar: () => void;
}) {
  const [lectura, setLectura] = useState<ReturnType<typeof leerCsv> | null>(null);
  const [informe, setInforme] = useState<Informe[] | null>(null);
  const [hechas, setHechas] = useState(0);
  const [creando, setCreando] = useState(false);
  const [entrada, setEntrada] = useState(0);

  const abrir = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setInforme(null);
    setLectura(leerCsv(await f.text(), existentes));
  };

  const validas = lectura?.ok ? lectura.filas.filter((f) => !f.errores.length) : [];
  const invalidas = lectura?.ok ? lectura.filas.filter((f) => f.errores.length) : [];

  const crear = async () => {
    setCreando(true);
    setHechas(0);
    const r: Informe[] = invalidas.map((fila) => ({ fila, resultado: `no creada: ${fila.errores.join('; ')}` }));
    for (const fila of validas) {
      const x = await servicio.crearCuenta(
        { usuario: fila.usuario, nombre: fila.nombre, apellidos: fila.apellidos, alias: fila.alias, rol: fila.rol, contrasena: fila.contrasena },
        uidProfesor,
      );
      r.push({ fila, resultado: x === 'ok' ? 'creada' : `no creada: ${MENSAJE_ALTA[x]}` });
      setHechas((n) => n + 1);
      await new Promise((res) => setTimeout(res, PAUSA_ALTAS_MS));
    }
    r.sort((a, b) => a.fila.linea - b.fila.linea);
    setInforme(r);
    setCreando(false);
    setLectura(null);
    setEntrada((n) => n + 1); // vacía el selector de fichero
    alTerminar();
  };

  const descargarInforme = () =>
    descargar(
      'informe_altas.csv',
      aCsv(
        ['linea', 'usuario', 'alias', 'rol', 'resultado'],
        (informe ?? []).map(({ fila, resultado }) => [fila.linea, fila.usuario, fila.alias, fila.rol, resultado]),
      ),
    );

  return (
    <section className="profesor__seccion" aria-labelledby="t-csv">
      <h2 id="t-csv">Alta por CSV</h2>
      <p>
        Columnas: <code>usuario;nombre;apellidos;alias;contrasena;rol</code>. El alias y el rol son opcionales (rol: alumno, tester o profesor; por defecto, alumno). Un tester juega como un alumno, pero no sale en el ranking ni cuenta en las medias.
        Separador <code>;</code> o <code>,</code>.{' '}
        <button type="button" className="profesor__enlace" onClick={() => descargar('plantilla_usuarios.csv', '﻿' + PLANTILLA)}>
          Descargar la plantilla
        </button>
      </p>
      <input key={entrada} type="file" accept=".csv,text/csv" onChange={(e) => void abrir(e)} disabled={creando} aria-label="Fichero CSV de usuarios" />

      {lectura && !lectura.ok && (
        <p className="acceso__error" role="alert">
          {lectura.error}
        </p>
      )}
      {lectura?.ok && (
        <>
          <p>
            <strong>{validas.length}</strong> cuentas listas para crear
            {invalidas.length > 0 && (
              <>
                {' '}
                y <strong className="profesor__mal">{invalidas.length} con errores</strong> (no se crearán)
              </>
            )}
            .
          </p>
          <div className="profesor__scroll">
            <table className="profesor__tabla">
              <thead>
                <tr>
                  <th className="num">Línea</th>
                  <th>Usuario</th>
                  <th>Nombre</th>
                  <th>Alias</th>
                  <th>Rol</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                {lectura.filas.map((f) => (
                  <tr key={f.linea} className={f.errores.length ? 'invalida' : ''}>
                    <td className="num">{f.linea}</td>
                    <td>
                      <code>{f.usuario || '—'}</code>
                    </td>
                    <td>
                      {f.nombre} {f.apellidos}
                    </td>
                    <td>{f.alias}</td>
                    <td>{f.rol}</td>
                    <td>{f.errores.length ? <span className="profesor__mal">✗ {f.errores.join('; ')}</span> : '✓ Lista'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="profesor__fila">
            <button type="button" className="boton" onClick={() => void crear()} disabled={creando || !validas.length}>
              {creando ? `Creando… ${hechas} de ${validas.length}` : `Crear ${validas.length} cuentas`}
            </button>
            {creando && <progress max={validas.length} value={hechas} />}
          </div>
        </>
      )}
      {informe && (
        <div className="profesor__informe">
          <p>
            Terminado: <strong>{informe.filter((i) => i.resultado === 'creada').length} creadas</strong>,{' '}
            {informe.filter((i) => i.resultado !== 'creada').length} sin crear.{' '}
            <button type="button" className="profesor__enlace" onClick={descargarInforme}>
              Descargar el informe
            </button>
          </p>
          <ul>
            {informe
              .filter((i) => i.resultado !== 'creada')
              .map((i) => (
                <li key={i.fila.linea}>
                  Línea {i.fila.linea} (<code>{i.fila.usuario || '—'}</code>): {i.resultado}
                </li>
              ))}
          </ul>
        </div>
      )}
      <p className="acceso__nota">Las contraseñas no se guardan en la web. Borra el CSV cuando termines.</p>
    </section>
  );
}

function TablaUsuarios({ datos, servicio, uidProfesor, recargar, alBorrar, alResetear }: Props & { alBorrar: (usuario: string) => void; alResetear: (usuario: string) => void }) {
  const [porResetear, setPorResetear] = useState<Fila | null>(null);
  const [porBorrar, setPorBorrar] = useState<Fila | null>(null);
  const [usuarios, setUsuarios] = useState<Fila[]>(datos.usuarios);
  const [error, setError] = useState<string | null>(null);
  // Si llegan datos nuevos del panel, se usan.
  const [origen, setOrigen] = useState(datos.usuarios);
  if (origen !== datos.usuarios) {
    setOrigen(datos.usuarios);
    setUsuarios(datos.usuarios);
  }

  const cambiar = (u: Fila, cambio: Partial<Fila>, accion: Promise<void>) => {
    setUsuarios((us) => us.map((x) => (x.uid === u.uid ? { ...x, ...cambio } : x)));
    accion
      .then(() => setError(null))
      .catch((e) => {
        console.error(e);
        setError('No se ha podido guardar el cambio.');
        void recargar();
      });
  };

  return (
    <section className="profesor__seccion usuarios__cuentas" aria-labelledby="t-usuarios">
      <h2 id="t-usuarios">Cuentas ({usuarios.length})</h2>
      {error && (
        <p className="acceso__error" role="alert">
          {error}
        </p>
      )}
      <div className="profesor__scroll">
        <table className="profesor__tabla">
          <thead>
            <tr>
              <th>Usuario</th>
              <th>Nombre</th>
              <th>Alias</th>
              <th>Rol</th>
              <th>Estado</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {usuarios.map((u) => {
              const fija = u.esInicial || u.uid === uidProfesor;
              return (
                <tr key={u.uid} className={u.activo ? '' : 'inactivo'}>
                  <td>
                    <code>{u.usuario}</code>
                  </td>
                  <td>
                    {u.nombre} {u.apellidos}
                  </td>
                  <td>{u.alias}</td>
                  <td>
                    {fija ? (
                      u.rol
                    ) : (
                      <select
                        className="campo"
                        value={u.rol}
                        aria-label={`Rol de ${u.usuario}`}
                        onChange={(e) => {
                          const rol = e.target.value as Rol;
                          cambiar(u, { rol }, servicio.cambiarRol(u.uid, rol));
                        }}
                      >
                        {ROLES.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    )}
                  </td>
                  <td>
                    {fija ? (
                      'Activa'
                    ) : (
                      <label>
                        <input
                          type="checkbox"
                          checked={u.activo}
                          onChange={(e) => {
                            const activo = e.target.checked;
                            cambiar(u, { activo }, servicio.cambiarActivo(u.uid, activo));
                          }}
                        />{' '}
                        {u.activo ? 'Activa' : 'Desactivada'}
                      </label>
                    )}
                  </td>
                  <td>
                    <div className="usuarios__acciones">
                      <button type="button" className="profesor__enlace" aria-label={`Resetear la cuenta ${u.usuario}`} onClick={() => setPorResetear(u)}>
                        Resetear
                      </button>
                      {!fija && (
                        <button
                          type="button"
                          className="profesor__enlace profesor__mal"
                          aria-label={`Borrar la cuenta ${u.usuario}`}
                          onClick={() => setPorBorrar(u)}
                        >
                          Borrar
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="acceso__nota">
        Una cuenta desactivada sale de la web al momento y conserva sus datos. Una cuenta reseteada
        vuelve a empezar de cero con el mismo usuario y contraseña. Una cuenta borrada desaparece con todos sus datos.
      </p>
      {porResetear && (
        <Confirmar
          titulo={`¿Resetear la cuenta ${porResetear.usuario}?`}
          boton="Resetear la cuenta"
          enMarcha="Reseteando…"
          accion={() => servicio.resetearUsuario(porResetear.uid)}
          alCerrar={() => setPorResetear(null)}
          alHacer={() => {
            setPorResetear(null);
            alResetear(porResetear.usuario);
            void recargar();
          }}
        >
          <p>
            La cuenta de{' '}
            <strong>
              {porResetear.nombre} {porResetear.apellidos}
            </strong>{' '}
            quedará como recién creada. Se borrarán para siempre sus misiones, estrellas, logros, XP, puestos en el ranking, retos de clase y{' '}
            <strong>notas de La Prueba</strong>.
          </p>
          <p>Conserva su usuario, contraseña, nombre, alias y rol.</p>
          <p className="modal__nota">No se puede deshacer.</p>
        </Confirmar>
      )}
      {porBorrar && (
        <Confirmar
          titulo={`¿Borrar la cuenta ${porBorrar.usuario}?`}
          boton="Borrar para siempre"
          enMarcha="Borrando…"
          accion={() => servicio.borrarUsuario(porBorrar.uid)}
          alCerrar={() => setPorBorrar(null)}
          alHacer={() => {
            setUsuarios((us) => us.filter((x) => x.uid !== porBorrar.uid));
            setPorBorrar(null);
            alBorrar(porBorrar.usuario);
            void recargar();
          }}
        >
          <p>
            Se borrarán para siempre la cuenta de{' '}
            <strong>
              {porBorrar.nombre} {porBorrar.apellidos}
            </strong>{' '}
            y todos sus datos: progreso, puestos en el ranking, retos de clase y notas de La Prueba.
          </p>
          <p className="modal__nota">No se puede deshacer. Si solo quieres que no entre, desactívala.</p>
        </Confirmar>
      )}
    </section>
  );
}

/** Ni borrar ni resetear tienen vuelta atrás: se confirman siempre, con el foco en Cancelar. */
function Confirmar({
  titulo,
  boton,
  enMarcha,
  accion,
  alCerrar,
  alHacer,
  children,
}: {
  titulo: string;
  boton: string;
  enMarcha: string;
  accion: () => Promise<void>;
  alCerrar: () => void;
  alHacer: () => void;
  children: ReactNode;
}) {
  const cancelar = useRef<HTMLButtonElement>(null);
  const [haciendo, setHaciendo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => cancelar.current?.focus(), []);
  useEffect(() => {
    if (haciendo) return;
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && alCerrar();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [alCerrar, haciendo]);

  const confirmar = async () => {
    setHaciendo(true);
    setError(null);
    try {
      await accion();
      alHacer();
    } catch (e) {
      console.error(e);
      setHaciendo(false);
      setError(
        esPermisoDenegado(e)
          ? 'Faltan las reglas nuevas de Firestore: pega el contenido de firebase/firestore.rules en la consola de Firebase y publícalo. No se ha borrado nada.'
          : 'No se ha podido hacer. Comprueba la conexión e inténtalo de nuevo.',
      );
    }
  };

  return (
    <div className="modal__fondo" onClick={() => !haciendo && alCerrar()}>
      <div className="modal" role="alertdialog" aria-modal="true" aria-labelledby="titulo-confirmar" onClick={(e) => e.stopPropagation()}>
        <h2 id="titulo-confirmar">{titulo}</h2>
        {children}
        {error && (
          <p className="acceso__error" role="alert">
            {error}
          </p>
        )}
        <div className="profesor__fila">
          <button ref={cancelar} type="button" className="boton boton--secundario" onClick={alCerrar} disabled={haciendo}>
            Cancelar
          </button>
          <button type="button" className="boton boton--peligro" onClick={() => void confirmar()} disabled={haciendo}>
            {haciendo ? enMarcha : boton}
          </button>
        </div>
      </div>
    </div>
  );
}

function Migrar({ datos, servicio, alMigrar }: { datos: DatosPanel; servicio: ServicioFirebase; alMigrar: (m: string) => void }) {
  const alumnos = datos.usuarios.filter((u) => u.rol === 'alumno');
  const [viejo, setViejo] = useState('');
  const [nuevo, setNuevo] = useState('');
  const [confirmar, setConfirmar] = useState(false);
  const [estado, setEstado] = useState<'enviando' | 'error' | null>(null);
  const de = alumnos.find((u) => u.uid === viejo);
  const a = alumnos.find((u) => u.uid === nuevo);
  const nuevoTieneProgreso = !!(a && datos.progresos[a.uid] && Object.keys(datos.progresos[a.uid].progreso.misiones).length);

  const migrar = async () => {
    if (!de || !a) return;
    setEstado('enviando');
    try {
      await servicio.migrarProgreso(de.uid, a.uid, a.alias);
      setEstado(null);
      setConfirmar(false);
      setViejo('');
      setNuevo('');
      alMigrar(`Progreso de ${de.usuario} copiado a ${a.usuario}. La cuenta ${de.usuario} queda desactivada.`);
    } catch (e) {
      console.error(e);
      setEstado('error');
    }
  };

  return (
    <section className="profesor__seccion" aria-labelledby="t-migrar">
      <h2 id="t-migrar">Migrar progreso</h2>
      <p>
        Si un alumno olvida su contraseña, crea una cuenta nueva y copia aquí su progreso (misiones, ranking y Prueba). La cuenta antigua se
        desactiva.
      </p>
      <div className="profesor__alta">
        <label>
          De la cuenta antigua
          <select className="campo" value={viejo} onChange={(e) => (setViejo(e.target.value), setConfirmar(false))}>
            <option value="">Elige…</option>
            {alumnos.map((u) => (
              <option key={u.uid} value={u.uid}>
                {u.usuario} ({u.nombre} {u.apellidos}){u.activo ? '' : ' · desactivada'}
              </option>
            ))}
          </select>
        </label>
        <label>
          A la cuenta nueva
          <select className="campo" value={nuevo} onChange={(e) => (setNuevo(e.target.value), setConfirmar(false))}>
            <option value="">Elige…</option>
            {alumnos
              .filter((u) => u.activo && u.uid !== viejo)
              .map((u) => (
                <option key={u.uid} value={u.uid}>
                  {u.usuario} ({u.nombre} {u.apellidos})
                </option>
              ))}
          </select>
        </label>
        {!confirmar ? (
          <button type="button" className="boton" disabled={!de || !a} onClick={() => setConfirmar(true)}>
            Migrar…
          </button>
        ) : (
          <button type="button" className="boton" disabled={estado === 'enviando'} onClick={() => void migrar()}>
            {estado === 'enviando' ? 'Migrando…' : 'Confirmar la migración'}
          </button>
        )}
      </div>
      {confirmar && de && a && (
        <p className="profesor__aviso" role="alert">
          Se copiará el progreso de <code>{de.usuario}</code> a <code>{a.usuario}</code> y se desactivará <code>{de.usuario}</code>.
          {nuevoTieneProgreso && <> Ojo: lo que ya tenga <code>{a.usuario}</code> se perderá.</>}
        </p>
      )}
      {estado === 'error' && (
        <p className="acceso__error" role="alert">
          No se ha podido migrar. No se ha cambiado nada; inténtalo de nuevo.
        </p>
      )}
    </section>
  );
}
