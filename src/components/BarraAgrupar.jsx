import React from "react";
import { useNavigate } from "react-router-dom";
import useAdmin from "../hooks/useAdmin";
import { agruparPedidos, formatearDinero } from "../helpers";
import { ButtonPrinter } from "./UI";
import ButtonPayOrden from "./UI/ButtonPayOrden";
import Ticket from "../Printer/Ticket";

// Suma las órdenes marcadas para cobrarlas o imprimirlas como una sola factura
const BarraAgrupar = ({ pedidos, onQuitar }) => {
  const { handleSetOrden } = useAdmin();
  const navigate = useNavigate();
  if (pedidos.length === 0) return null;
  const grupo = agruparPedidos(pedidos);

  return (
    <div className="sticky bottom-0 z-20 pt-2 pb-3 bg-cream">
      <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-ink p-4 text-white shadow-lift">
        <div className="min-w-0 flex-1 basis-40">
          <p className="text-xs font-semibold text-white/60">
            {pedidos.length === 1 ? "1 orden, marca otra para sumarla" : `${pedidos.length} órdenes agrupadas`}
          </p>
          <p className="truncate text-sm font-bold capitalize">{grupo.cliente}</p>
        </div>
        <p className="font-display text-2xl font-semibold text-primary whitespace-nowrap">
          {formatearDinero(grupo.total)}
        </p>
        <div className="flex items-center gap-2">
          <button type="button" onClick={onQuitar} className="px-2 py-2 text-sm font-semibold underline">
            Desagrupar
          </button>
          <ButtonPrinter
            onClick={() => {
              Ticket(grupo);
              handleSetOrden(grupo);
              navigate("/admin/calculadora-billetes");
            }}
          />
          <ButtonPayOrden onClick={() => handleSetOrden(grupo)} />
        </div>
      </div>
    </div>
  );
};

export default BarraAgrupar;
