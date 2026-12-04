// Panel del profesor, versión mínima de la F5 (GDD 15): desbloqueo global de misiones, alta
// individual y activar o desactivar cuentas. El panel completo (CSV, tabla de progreso,
// ranking, migración) llega en la F7.

import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { MISIONES } from '../content/missions';
import { PATRON_USUARIO, type Rol, type UsuarioDoc, aliasPorDefecto } from '../firebase/modelo';
import { useDatos } from './contexto';
import './Profesor.css';

type Fila = UsuarioDoc & { uid: string };

export function Profesor() {
  const { sesion, config, servicio } = useDatos();
  const [usuarios, setUsuarios] = useState<Fila[] | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const cargar = () => {
    servicio
      ?.listarUsuarios()
      .then(setUsuarios)
      .catch((e) => {
        console.error(e);
        setAviso('No se han podido leer los usuarios.');
      });
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(cargar, [servicio]);

  if (sesion.t !== 'dentro' || sesion.usuario.rol !== 'profesor' || !servicio || !config) {
    return (
      <main className="pagina">
        <p>Esta página es solo para el profesor.</p>
        <Link to="/">Volver al mapa</Link>
      </main>
    );
  }

  const desbloquear = (n: number) => {
    servicio
      .cambiarConfig({ desbloqueadoHasta: Math.max(0, Math.min(13, n)) })
      .then(() => setAviso(null))
      .catch((e) => {
        console.error(e);
        setAviso('No se ha podido guardar el desbloqueo.');
      });
  };

  return (
    <main className="profesor">
      <header className="profesor__cabecera">
        <Link to="/">← Mapa</Link>
        <h1>Panel del profesor</h1>
      </header>
      {aviso && (
        <p className="acceso__error" role="alert">
          {aviso}
        </p>
      )}

      <section className="profesor__seccion" aria-labelledby="t-misiones">
        <h2 id="t-misiones">Misiones</h2>
        <p>
          Desbloqueadas hasta la <strong>misión {config.desbloqueadoHasta}</strong>
          {config.desbloqueadoHasta > 0 && config.desbloqueadoHasta <= 12 && <> ({MISIONES[config.desbloqueadoHasta - 1].titulo})</>}
          {config.desbloqueadoHasta === 13 && <> (incluida la Prueba)</>}. Los alumnos lo ven al momento.
        </p>
        <div className="profesor__fila">
          <button type="button" className="boton" onClick={() => desbloquear(config.desbloqueadoHasta + 1)} disabled={config.desbloqueadoHasta >= 13}>
            Desbloquear la siguiente
          </button>
          <label>
            Elegir:{' '}
            <select className="campo" value={config.desbloqueadoHasta} onChange={(e) => desbloquear(Number(e.target.value))}>
              {Array.from({ length: 14 }, (_, n) => (
                <option key={n} value={n}>
                  {n === 0 ? '0 · ninguna' : n === 13 ? '13 · La Prueba' : `${n} · ${MISIONES[n - 1].titulo}`}
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>

      <AltaIndividual
        alCrear={(mensaje) => {
          setAviso(mensaje);
          cargar();
        }}
        uidProfesor={sesion.uid}
      />

      <section className="profesor__seccion" aria-labelledby="t-usuarios">
        <h2 id="t-usuarios">Usuarios</h2>
        {!usuarios ? (
          <p>Cargando…</p>
        ) : (
          <table className="profesor__tabla">
            <thead>
              <tr>
                <th>Usuario</th>
                <th>Nombre</th>
                <th>Alias</th>
                <th>Rol</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {usuarios.map((u) => (
                <tr key={u.uid}>
                  <td>
                    <code>{u.usuario}</code>
                  </td>
                  <td>
                    {u.nombre} {u.apellidos}
                  </td>
                  <td>{u.alias}</td>
                  <td>{u.rol}</td>
                  <td>
                    {u.esInicial || u.uid === sesion.uid ? (
                      'Activa'
                    ) : (
                      <label>
                        <input
                          type="checkbox"
                          checked={u.activo}
                          onChange={(e) => {
                            const activo = e.target.checked;
                            setUsuarios((us) => us?.map((x) => (x.uid === u.uid ? { ...x, activo } : x)) ?? us);
                            servicio
                              .cambiarActivo(u.uid, activo)
                              .then(cargar)
                              .catch((err) => {
                                console.error(err);
                                setAviso('No se ha podido cambiar la cuenta.');
                                cargar();
                              });
                          }}
                        />{' '}
                        {u.activo ? 'Activa' : 'Desactivada'}
                      </label>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </main>
  );
}

function AltaIndividual({ alCrear, uidProfesor }: { alCrear: (mensaje: string) => void; uidProfesor: string }) {
  const { servicio } = useDatos();
  const [f, setF] = useState({ usuario: '', nombre: '', apellidos: '', alias: '', contrasena: '', rol: 'alumno' as Rol });
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const campo = (k: keyof typeof f) => ({ value: f[k], onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value }) });

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    const usuario = f.usuario.trim().toLowerCase();
    const alias = f.alias.trim() || aliasPorDefecto(f.nombre, f.apellidos);
    if (!PATRON_USUARIO.test(usuario)) return setError('Usuario: de 3 a 20 minúsculas, números, puntos, guiones o guiones bajos.');
    if (f.contrasena.length < 6) return setError('La contraseña necesita al menos 6 caracteres.');
    if (alias.length < 2 || alias.length > 16) return setError('El alias debe tener de 2 a 16 caracteres.');
    if (!servicio) return;
    setEnviando(true);
    const r = await servicio.crearCuenta({ usuario, nombre: f.nombre.trim(), apellidos: f.apellidos.trim(), alias, rol: f.rol, contrasena: f.contrasena }, uidProfesor);
    setEnviando(false);
    if (r === 'ok') {
      setError(null);
      setF({ usuario: '', nombre: '', apellidos: '', alias: '', contrasena: '', rol: 'alumno' });
      alCrear(`Cuenta ${usuario} creada. Pásale al alumno su usuario y contraseña.`);
    } else {
      setError(
        r === 'existe' ? 'Ya existe una cuenta con ese usuario.' : r === 'contrasena' ? 'La contraseña es demasiado débil.' : 'No se ha podido crear la cuenta.',
      );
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
        <label>
          Contraseña
          <input className="campo" {...campo('contrasena')} required autoComplete="new-password" />
        </label>
        <label>
          Rol
          <select className="campo" {...campo('rol')}>
            <option value="alumno">alumno</option>
            <option value="profesor">profesor</option>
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
      <p className="acceso__nota">Las contraseñas no se guardan en la web. El alta por CSV llega en la siguiente fase del panel.</p>
    </section>
  );
}
