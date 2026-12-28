// Contraseña oculta con un ojo al final del campo para verla.

import { type ChangeEventHandler, useId, useState } from 'react';
import './CampoContrasena.css';

export function CampoContrasena({ value, onChange }: { value: string; onChange: ChangeEventHandler<HTMLInputElement> }) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const accion = visible ? 'Ocultar la contraseña' : 'Mostrar la contraseña';
  return (
    <div className="contrasena">
      <label htmlFor={id}>Contraseña</label>
      <div className="contrasena__caja">
        <input
          id={id}
          className="campo"
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          required
          autoComplete="new-password"
          autoCapitalize="none"
          spellCheck={false}
        />
        <button type="button" className="contrasena__ojo" onClick={() => setVisible(!visible)} aria-label={accion} title={accion}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12Z" />
            <circle cx="12" cy="12" r="3" />
            {visible && <path d="M4 20 20 4" />}
          </svg>
        </button>
      </div>
    </div>
  );
}
