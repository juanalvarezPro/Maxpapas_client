import { useEffect } from "react";
import { mutate } from "swr";
import usePedidosRecibidos from "./usePedidosRecibidos";
import { TICKET_KEY, TURNOS_KEY, asignarTurnos, getTicket, getTurnos } from "../helpers";

// Da turno a las órdenes nuevas en cuanto entran, esté abierta la pantalla que esté del admin.
export default function useAsignarTurnos() {
  const { pendientes, isLoading, error } = usePedidosRecibidos(15000);
  useEffect(() => {
    if (isLoading || error || !asignarTurnos(pendientes)) return;
    mutate(TURNOS_KEY, getTurnos(), { revalidate: false });
    mutate(TICKET_KEY, getTicket(), { revalidate: false });
  });
}
