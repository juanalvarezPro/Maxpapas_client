import React, { useState } from "react";
import { formatearDinero } from "../helpers";

// Solo oculta el total en pantalla: la clave viaja en el código del cliente.
const CLAVE_TOTAL = "3147";

const TotalProtegido = ({ total, visible, onCambiarVisible }) => {
  const [clave, setClave] = useState("");
  const [error, setError] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    const correcta = clave === CLAVE_TOTAL;
    setClave("");
    setError(!correcta);
    if (correcta) onCambiarVisible(true);
  };

  if (visible) {
    return (
      <div className="flex items-center gap-4">
        <p className="font-display text-3xl sm:text-4xl font-semibold text-primary">{formatearDinero(total)}</p>
        <button
          type="button"
          onClick={() => onCambiarVisible(false)}
          className="text-sm font-semibold text-white/60 underline hover:text-white"
        >
          Ocultar
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-1">
      <div className="flex items-center gap-2">
        <input
          type="password"
          inputMode="numeric"
          autoComplete="off"
          maxLength={4}
          value={clave}
          onChange={(e) => {
            setClave(e.target.value.replace(/\D/g, ""));
            setError(false);
          }}
          placeholder="Clave"
          aria-label="Clave para ver el total"
          aria-invalid={error}
          className="input w-28 py-2.5 text-ink"
        />
        <button type="submit" className="btn-primary py-2.5 shadow-none">
          Ver total
        </button>
      </div>
      {error && <p role="alert" className="text-sm font-semibold text-primary">Clave incorrecta</p>}
    </form>
  );
};

export default TotalProtegido;
