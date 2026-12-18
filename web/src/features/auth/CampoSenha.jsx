// Estudo: Campo reutilizável que permite alternar entre senha oculta e visível.
import { useState } from 'react';

export default function CampoSenha({
  id,
  label,
  value,
  onChange,
  autoComplete,
  required = true,
  minLength,
  describedBy,
}) {
  const [visivel, setVisivel] = useState(false);

  return (
    <div className="password-input-group">
      <label htmlFor={id}>{label}</label>
      <div className="password-control">
        <input
          id={id}
          type={visivel ? 'text' : 'password'}
          required={required}
          minLength={minLength}
          autoComplete={autoComplete}
          value={value}
          onChange={onChange}
          aria-describedby={describedBy}
        />
        <button
          type="button"
          className="password-toggle"
          aria-controls={id}
          aria-pressed={visivel}
          aria-label={visivel ? 'Ocultar senha' : 'Mostrar senha'}
          onClick={() => setVisivel((atual) => !atual)}
        >
          {visivel ? 'Ocultar' : 'Mostrar'}
        </button>
      </div>
    </div>
  );
}
