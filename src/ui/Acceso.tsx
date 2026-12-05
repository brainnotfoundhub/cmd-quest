// Pantallas antes de entrar (GDD 16.5 y 15.4): login, cuenta inactiva y puesta en marcha.

import { useState, type ReactNode } from 'react';
import { APP_NAME } from '../config';
import { PATRON_USUARIO, aliasPorDefecto } from '../firebase/modelo';
import { CodigoCayendo } from './CodigoCayendo';
import { useEfectoLogin } from './efectoLogin';
import { useDatos } from './contexto';
import './Acceso.css';

/** Muestra la app solo con la sesión dentro (o en modo local). */
export function Puerta({ children }: { children: ReactNode }) {
  const { sesion } = useDatos();
  switch (sesion.t) {
    case 'local':
    case 'dentro':
      return <>{children}</>;
    case 'cargando':
      return <Caja>Cargando…</Caja>;
    case 'fuera':
      return <Login />;
    case 'inactivo':
      return <Inactiva />;
    case 'arranque':
      return <Arranque uid={sesion.uid} />;
    case 'error':
      return <Caja>{sesion.mensaje}</Caja>;
  }
}

function Caja({ children }: { children: ReactNode }) {
  return (
    <main className="acceso">
      <div className="acceso__caja">
        <h1>{APP_NAME}</h1>
        {children}
      </div>
    </main>
  );
}

const MENSAJES_LOGIN = {
  credenciales: 'Usuario o contraseña incorrectos.',
  demasiados: 'Demasiados intentos. Espera un momento y vuelve a probar.',
  red: 'No hay conexión con el servidor. Comprueba la red.',
  otro: 'No se ha podido entrar. Vuelve a probar o avisa al profesor.',
};

function Login() {
  const { servicio } = useDatos();
  const [usuario, setUsuario] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!servicio) return;
    setEnviando(true);
    const r = await servicio.entrar(usuario, contrasena);
    setEnviando(false);
    if (r) setError(MENSAJES_LOGIN[r]);
  };

  const [efecto, setEfecto] = useEfectoLogin();
  return (
    <>
      {efecto && <CodigoCayendo />}
      <Caja>
      <form className="acceso__form" onSubmit={(e) => void enviar(e)}>
        <label>
          Usuario
          <input value={usuario} onChange={(e) => setUsuario(e.target.value)} autoComplete="username" autoCapitalize="none" spellCheck={false} autoFocus required />
        </label>
        <label>
          Contraseña
          <input type="password" value={contrasena} onChange={(e) => setContrasena(e.target.value)} autoComplete="current-password" required />
        </label>
        {error && (
          <p className="acceso__error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="boton" disabled={enviando}>
          {enviando ? 'Entrando…' : 'Entrar'}
        </button>
        <p className="acceso__nota">Las cuentas las crea el profesor. Si has olvidado la contraseña, habla con él.</p>
        <label className="acceso__casilla">
          <input type="checkbox" checked={efecto} onChange={(e) => setEfecto(e.target.checked)} /> Efecto de fondo
        </label>
      </form>
      </Caja>
    </>
  );
}

function Inactiva() {
  const { recargar } = useDatos();
  return (
    <Caja>
      <p role="alert">Tu cuenta no está activa. Habla con el profesor.</p>
      <button type="button" className="boton boton--secundario" onClick={recargar}>
        Volver al inicio
      </button>
    </Caja>
  );
}

/** Primera vez: la base de datos está vacía y esta cuenta será el profesor inicial (GDD 3). */
function Arranque({ uid }: { uid: string }) {
  const { servicio, recargar } = useDatos();
  const email = servicio?.auth.currentUser?.email ?? '';
  const [nombre, setNombre] = useState('');
  const [apellidos, setApellidos] = useState('');
  const [error, setError] = useState<string | null>(null);
  const usuario = email.split('@')[0] ?? '';
  const usuarioValido = PATRON_USUARIO.test(usuario);

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!servicio) return;
    try {
      await servicio.arrancar(uid, { usuario, nombre: nombre.trim(), apellidos: apellidos.trim(), alias: aliasPorDefecto(nombre, apellidos) });
      recargar();
    } catch (err) {
      console.error(err);
      setError('No se ha podido guardar. Comprueba que has publicado las reglas de Firestore (paso 5 de la guía).');
    }
  };

  return (
    <Caja>
      <h2>Puesta en marcha</h2>
      <p>
        La base de datos está vacía. Tu cuenta <code>{usuario}</code> será el <strong>profesor inicial</strong>. Esto solo se hace una vez.
      </p>
      {!usuarioValido ? (
        <p className="acceso__error" role="alert">
          El usuario <code>{usuario}</code> no es válido: el email de la cuenta debe ser <code>usuario@cmdquest.local</code>, con el usuario en
          minúsculas y de 3 a 20 letras, números, puntos, guiones o guiones bajos.
        </p>
      ) : (
        <form className="acceso__form" onSubmit={(e) => void enviar(e)}>
          <label>
            Nombre
            <input value={nombre} onChange={(e) => setNombre(e.target.value)} required autoFocus />
          </label>
          <label>
            Apellidos
            <input value={apellidos} onChange={(e) => setApellidos(e.target.value)} />
          </label>
          {error && (
            <p className="acceso__error" role="alert">
              {error}
            </p>
          )}
          <button type="submit" className="boton">
            Ser el profesor inicial
          </button>
        </form>
      )}
    </Caja>
  );
}
