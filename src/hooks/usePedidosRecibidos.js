import useSWR from "swr";
import clienteAxios from "../config/axios";
import { estaOculta, getArchivados, setArchivado } from "../helpers";

const URL_RECIBIDOS = "/api/pedidos/estado/1";

const fetcher = (url) =>
  clienteAxios(url, {
    headers: { Authorization: `Bearer ${localStorage.getItem("AUTH_TOKEN")}` },
  });

// Órdenes recibidas, separadas en pendientes y archivadas.
// La bandeja y el contador del menú comparten estos datos, así que siempre coinciden.
export default function usePedidosRecibidos(refreshInterval) {
  const { data, error, isLoading } = useSWR(URL_RECIBIDOS, fetcher, { refreshInterval });
  const { data: ids = getArchivados(), mutate } = useSWR("MAXPAPAS_ARCHIVADOS", getArchivados);

  const pedidos = (data?.data?.data ?? []).filter((pedido) => !estaOculta(pedido.id));
  return {
    pendientes: pedidos.filter((pedido) => !ids.includes(pedido.id)),
    archivados: pedidos.filter((pedido) => ids.includes(pedido.id)),
    archivar: (id, archivado) => mutate(setArchivado(id, archivado), { revalidate: false }),
    error,
    isLoading,
  };
}
