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
  const etiqueta = "mb-3 text-xs font-bold uppercase tracking-wider text-white/60";

  return (
    <section aria-label="Turnero" className="mb-5 overflow-hidden rounded-3xl bg-ink text-white shadow-lift">
      <div className="grid grid-cols-2 divide-x divide-white/10">
        <div className="flex flex-col items-center p-4 sm:p-6">
          <p className={etiqueta}>Turno actual</p>
          <NumeroLed valor={hayTurno ? String(turnoActual).padStart(2, "0") : "--"} className="h-20 sm:h-28 text-primary" />
        </div>
        <div className="flex flex-col items-center p-4 sm:p-6">
          <p className={etiqueta}>Ticket siguiente</p>
          <NumeroLed valor={hayTurno ? siguienteTurno(turnoActual) : "--"} className="h-20 sm:h-28 text-white" />
        </div>
      </div>

      <div className="border-t border-white/10 p-4">
        <p className={etiqueta}>Tiempo de espera</p>
        {cola.length > 0 ? (
          <ol className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
            {cola.slice(0, MAX_EN_COLA).map(({ id, turno, faltan }) => (
              <li key={id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white/5 px-3 py-2.5">
                <NumeroLed valor={turno} className="h-7 text-primary" />
                <span className="whitespace-nowrap text-sm font-bold">
                  {faltan === 0 ? "¡Ahora!" : formatearMinutos(faltan * MINUTOS_POR_PEDIDO)}
                </span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-sm text-white/60">
            {hayTurno ? "No hay turnos en espera" : "Escribe el turno actual para ver la espera"}
          </p>
        )}
        {cola.length > MAX_EN_COLA && (
          <p className="mt-2 text-sm text-white/60">y {cola.length - MAX_EN_COLA} más en espera</p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3 border-t border-white/10 p-4 text-sm">
        <label className="flex items-center gap-2 font-semibold text-white/80">
          Cambiar turno actual
          <input
            type="text"
            inputMode="numeric"
            maxLength={2}
            value={turnoActual}
            onChange={(e) => onCambiar(e.target.value.replace(/\D/g, ""))}
            placeholder="#"
            className="h-9 w-16 rounded-lg border border-white/20 bg-white/10 px-2 text-center font-bold text-white placeholder:font-normal placeholder:text-white/50 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/40"
          />
        </label>
        <button
          type="button"
          onClick={() => onCambiar(siguienteTurno(turnoActual))}
          className="btn-primary py-2 text-sm shadow-none"
          title="Suma 1 al turno actual (después del 99 vuelve a 00)"
        >
          Siguiente turno ›
        </button>
      </div>
    </section>
  );
}
