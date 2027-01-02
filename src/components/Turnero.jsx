import useSWR from "swr";
import NumeroLed from "./NumeroLed";
import { AUTOMATICO_KEY, MINUTOS_POR_PEDIDO, TICKET_KEY, TURNOS_KEY, colaDeTurnos, formatearMinutos, getAutomatico, getTicket, getTurnos, setAutomatico, setTicket, siguienteTurno, turnosFaltantes } from "../helpers";

const MAX_EN_COLA = 12;

const CasillaNumero = ({ etiqueta, titulo, valor, onCambiar }) => (
  <label className="flex items-center gap-2 font-semibold text-white/80" title={titulo}>
    {etiqueta}
    <input
      type="text"
      inputMode="numeric"
      maxLength={2}
      value={valor}
      onChange={(e) => onCambiar(e.target.value.replace(/\D/g, ""))}
      placeholder="#"
      aria-label={titulo}
      className="h-9 w-14 rounded-lg border border-white/20 bg-white/10 px-2 text-center font-bold text-white placeholder:font-normal placeholder:text-white/50 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/40"
    />
  </label>
);

// Simula el turnero del local: turno actual, ticket que asoma en el dispensador y cuánto
// esperaría quien lo saque; debajo, la espera de los turnos ya entregados.
// No muestra nombres para que también lo puedan ver los clientes.
export default function Turnero({ pedidos, turnoActual, onCambiar }) {
  const { data: turnos = getTurnos() } = useSWR(TURNOS_KEY, getTurnos);
  const hayTurno = !isNaN(parseInt(turnoActual, 10));
  const cola = colaDeTurnos(pedidos, turnos, turnoActual);
  const { data: ticket = getTicket(), mutate } = useSWR(TICKET_KEY, getTicket);
  const cambiarTicket = (valor) => mutate(setTicket(valor), { revalidate: false });
  const { data: automatico = getAutomatico(), mutate: mutateAutomatico } = useSWR(AUTOMATICO_KEY, getAutomatico);
  const hayTicket = !isNaN(parseInt(ticket, 10));
  const faltanTicket = hayTurno && hayTicket ? turnosFaltantes(parseInt(turnoActual, 10), parseInt(ticket, 10)) : null;
  const espera = faltanTicket ? formatearMinutos(faltanTicket * MINUTOS_POR_PEDIDO) : "";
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
          <NumeroLed valor={hayTicket ? String(ticket).padStart(2, "0") : "--"} className="h-8 text-white" />
        </div>
        {espera && (
          <div className="flex items-center gap-2 rounded-xl bg-primary px-3 py-1.5 text-ink" title="Lo que espera quien saque el ticket siguiente">
            <p className="text-[11px] font-bold uppercase leading-tight tracking-wide">Espera<br />aprox.</p>
            <p className="whitespace-nowrap font-display text-2xl font-semibold leading-none">{espera}</p>
          </div>
        )}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm lg:ml-auto">
          <div className="flex items-center gap-2">
            <CasillaNumero etiqueta="Turno" titulo="Cambiar turno actual" valor={turnoActual} onCambiar={onCambiar} />
            <button
              type="button"
              onClick={() => onCambiar(siguienteTurno(turnoActual))}
              className="btn-primary px-3 py-2 text-sm shadow-none"
              title="Suma 1 al turno actual (después del 99 vuelve a 00)"
            >
              Siguiente turno ›
            </button>
          </div>
          <CasillaNumero etiqueta="Ticket" titulo="Cambiar ticket siguiente (el que asoma en el dispensador)" valor={ticket} onCambiar={cambiarTicket} />
          <button
            type="button"
            role="switch"
            aria-checked={automatico}
            onClick={() => mutateAutomatico(setAutomatico(!automatico), { revalidate: false })}
            title={automatico ? "Los pedidos nuevos reciben turno solos. Toca para apagarlo" : "Los turnos se escriben a mano. Toca para que se asignen solos"}
            className="flex h-9 items-center gap-2 font-semibold text-white/80"
          >
            Automático
            <span className={`flex h-6 w-11 items-center rounded-full p-0.5 transition ${automatico ? "bg-success" : "bg-white/20"}`}>
              <span className={`h-5 w-5 rounded-full bg-white transition ${automatico ? "translate-x-5" : ""}`} />
            </span>
          </button>
        </div>
      </div>

      {automatico && !hayTicket && (
        <p className="mt-2 text-xs font-semibold text-primary">Escribe el número del dispensador en "Ticket" para que se asignen los turnos.</p>
      )}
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
