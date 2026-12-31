import React, { useState } from "react";
import { FaBoxArchive, FaBoxOpen, FaPen } from "react-icons/fa6";
import { formatearDinero, formatearHoraPedido, formatearMinutos, getTurno, setTurno, MINUTOS_POR_PEDIDO, turnosFaltantesPedido } from "../helpers";
import { ButtonPrinter } from "./UI";
import Ticket from "../Printer/Ticket";
import { v4 as uuidv4 } from "uuid";
import useAdmin from "../hooks/useAdmin";
import { ProductoOrden } from "./ProductoOrden";
import ButtonPayOrden from "./UI/ButtonPayOrden";

const ItemOrden = ({ pedido, turnoActual, agrupada, onAgrupar, archivada, onArchivar, onEditar, reemplazada }) => {
  const {handleSetOrden} = useAdmin();
  const [turno, setTurnoState] = useState(() => getTurno(pedido.id));
  const cambiarTurno = (valor) => {
    setTurnoState(valor);
    setTurno(pedido.id, valor);
  };
  const faltan = turnosFaltantesPedido(parseInt(turnoActual, 10), turno);
  const minutosEspera = faltan == null ? null : faltan * MINUTOS_POR_PEDIDO;
  const hora = formatearHoraPedido(pedido);
  const { cliente, id, total, productos, metodo_pago } = pedido;
  return (
    <details className={`group card w-full mb-3 overflow-hidden animate-fade-up ${agrupada ? "ring-2 ring-primary" : ""}`}>
      <summary className="flex flex-wrap sm:flex-nowrap w-full items-center justify-between gap-3 p-4 cursor-pointer list-none [&::-webkit-details-marker]:hidden hover:bg-primary-50/60 transition">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="flex items-center gap-2"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.stopPropagation()}
            onKeyUp={(e) => e.preventDefault()}
          >
            {onAgrupar && (
              <input
                type="checkbox"
                checked={agrupada}
                onChange={onAgrupar}
                aria-label={`Agrupar la orden #${id}`}
                title="Agrupar en una sola factura"
                className="h-7 w-7 shrink-0 cursor-pointer accent-primary"
              />
            )}
            <input
              type="text"
              value={turno}
              onChange={(e) => cambiarTurno(e.target.value.trim())}
              onKeyDown={(e) => {
                if (e.key === "Enter") Ticket({ ...pedido, turno });
              }}
              placeholder="Turno"
              title="Número de turno para imprimir en el ticket"
              className="h-10 w-24 rounded-xl border border-line bg-cream px-2 text-center font-bold text-ink placeholder:font-normal placeholder:text-ink-muted focus:outline-none focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/20"
            />
            <ButtonPrinter
              onClick={() => {
                Ticket({ ...pedido, turno });
              }}
            />
          </div>
          <div className="min-w-0">
            <p className="font-bold text-lg capitalize text-ink truncate">{cliente}</p>
            {reemplazada && (
              <span className="tag bg-danger/10 text-danger text-xs px-2 py-0.5">Corregida en otra orden: no cobrar</span>
            )}
            <p className="text-xs text-ink-muted">
              {hora && <span className="font-bold text-ink">🕒 {hora} · </span>}
              Orden #{id} · {productos.length} {productos.length === 1 ? "producto" : "productos"}
              <span className="ml-1 inline-block transition group-open:rotate-180">▾</span>
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 ml-auto">
          {minutosEspera != null && (
            <span
              className="tag bg-primary/20 text-ink text-sm px-3 py-1 whitespace-nowrap"
              title={`${faltan} turnos × ${MINUTOS_POR_PEDIDO} min`}
            >
              ⏱ {formatearMinutos(minutosEspera)}
            </span>
          )}
          <p className="font-display text-xl font-semibold text-ink whitespace-nowrap">{formatearDinero(total)}</p>
          {onEditar && (
            <button
              type="button"
              onClick={onEditar}
              title="Editar el pedido"
              aria-label={`Editar la orden #${id}`}
              className="icon-btn h-10 w-10 shrink-0 bg-cream text-ink ring-1 ring-line hover:ring-primary"
            >
              <FaPen size={15} />
            </button>
          )}
          {onArchivar && (
            <button
              type="button"
              onClick={onArchivar}
              title={archivada ? "Devolver a pendientes" : "Archivar (sin pagar)"}
              aria-label={`${archivada ? "Devolver a pendientes" : "Archivar"} la orden #${id}`}
              className="icon-btn h-10 w-10 shrink-0 bg-cream text-ink ring-1 ring-line hover:ring-primary"
            >
              {archivada ? <FaBoxOpen size={18} /> : <FaBoxArchive size={16} />}
            </button>
          )}
          <ButtonPayOrden onClick={()=>{handleSetOrden(pedido)}}/>
        </div>
      </summary>

      <div className="px-4 pb-4 border-t border-line">
      {productos.map((producto) => (
        <ProductoOrden key={uuidv4()} producto={producto} />
      ))}
      </div>
    </details>
  );
};

export default ItemOrden;
