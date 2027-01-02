import useSWR from "swr";
import NumeroLed from "./NumeroLed";
import { MINUTOS_POR_PEDIDO, TURNOS_KEY, colaDeTurnos, formatearMinutos, getTurnos, siguienteTurno } from "../helpers";

const MAX_EN_COLA = 12;

// Simula el turnero del local: turno actual, ticket siguiente y espera de los demás.
// No muestra nombres para que también lo puedan ver los clientes.
export default function Turnero({ pedidos, turnoActual, onCambiar }) {
  const { data: turnos = getTurnos() } = useSWR(TURNOS_KEY, getTurnos);
  const hayTurno = !isNaN(parseInt(turnoActual, 10));
  const cola = colaDeTurnos(pedidos, turnos, turnoActual);
  const etiqueta = "text-[11px] font-bold uppercase leading-tight tracking-wide text-white/60";

  return (
    <section aria-label="Turnero" className="mb-3 rounded-2xl bg-ink px-4 py-3 text-white">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <div className="flex items-center gap-2">
          <p className={etiqueta}>Turno<br />actual</p>
          <NumeroLed valor={hayTurno ? String(turnoActual).padStart(2, "0") : "--"} className="h-8 text-primary" />
        </div>
        <div className="flex items-center gap-2">
          <p className={etiqueta}>Ticket<br />siguiente</p>
          <NumeroLed valor={hayTurno ? siguienteTurno(turnoActual) : "--"} className="h-8 text-white" />
        </div>
        <div className="flex items-center gap-2 text-sm sm:ml-auto">
          <input
            type="text"
            inputMode="numeric"
            maxLength={2}
            value={turnoActual}
            onChange={(e) => onCambiar(e.target.value.replace(/\D/g, ""))}
            placeholder="#"
            aria-label="Cambiar turno actual"
            title="Cambiar turno actual"
            className="h-9 w-14 rounded-lg border border-white/20 bg-white/10 px-2 text-center font-bold text-white placeholder:font-normal placeholder:text-white/50 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/40"
          />
          <button
            type="button"
            onClick={() => onCambiar(siguienteTurno(turnoActual))}
            className="btn-primary px-3 py-2 text-sm shadow-none"
            title="Suma 1 al turno actual (después del 99 vuelve a 00)"
          >
            Siguiente turno ›
          </button>
        </div>
      </div>

      {cola.length > 0 && (
        <ol aria-label="Tiempo de espera" className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-white/10 pt-3">
          {cola.slice(0, MAX_EN_COLA).map(({ id, turno, faltan }) => (
            <li key={id} className="flex items-center gap-2 rounded-lg bg-white/10 px-2 py-1">
              <span className="font-mono text-sm font-bold text-primary">{turno}</span>
              <span className="whitespace-nowrap text-xs font-bold">
                {faltan === 0 ? "¡Ahora!" : formatearMinutos(faltan * MINUTOS_POR_PEDIDO)}
              </span>
            </li>
          ))}
          {cola.length > MAX_EN_COLA && (
            <li className="text-xs text-white/60">y {cola.length - MAX_EN_COLA} más</li>
          )}
        </ol>
      )}
    </section>
  );
}
