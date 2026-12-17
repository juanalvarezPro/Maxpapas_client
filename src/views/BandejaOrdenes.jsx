import useSWR from 'swr'
import clienteAxios from '../config/axios'
import Loading from "../components/Loading";
import ItemOrden from '../components/ItemOrden';
import { MINUTOS_POR_PEDIDO, formatearMinutos } from '../helpers';

export default function BandejaOrdenes() {
  const receivedStatus = 1;
  const token = localStorage.getItem("AUTH_TOKEN");
  const fetcher = () =>
    clienteAxios(`/api/pedidos/estado/${receivedStatus}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  const { data, error, isLoading } = useSWR(
    `/api/pedidos/estado/${receivedStatus}`,
    fetcher,
    { refreshInterval: 1000 }
  );

  if (isLoading) return <Loading />;
  if (error) return <p className="card p-6 text-center font-semibold text-danger">Error al cargar datos</p>;

  const pedidos = data.data.data;
  const minutosTotales = pedidos.length * MINUTOS_POR_PEDIDO;

  return (
    <div>
      <header className="mb-5 flex items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-ink-muted">Cocina</p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-ink">Órdenes pendientes</h1>
        </div>
        <div className="flex flex-col items-end gap-1">
          <span className="tag bg-primary text-ink text-sm px-3 py-1">{pedidos.length}</span>
          <span
            className="tag bg-white text-ink ring-1 ring-line text-sm px-3 py-1"
            title={`${MINUTOS_POR_PEDIDO} minutos por pedido`}
          >
            ⏱ Tiempo aprox: {formatearMinutos(minutosTotales)}
          </span>
        </div>
      </header>
      {pedidos.length === 0 && (
        <div className="card flex flex-col items-center justify-center py-16 text-center">
          <img src="/img/Papas.webp" alt="" className="w-20 opacity-60 mix-blend-multiply" />
          <p className="mt-3 font-bold text-ink">No hay órdenes pendientes</p>
        </div>
      )}
      {pedidos.map((pedido, index)=>(
        <ItemOrden
          key={pedido.id}
          pedido={pedido}
          minutosEstimados={(index + 1) * MINUTOS_POR_PEDIDO}
        />
      ))}
    </div>
  );
}
