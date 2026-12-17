import { useState } from 'react'
import useSWR from 'swr'
import clienteAxios from '../config/axios'
import Loading from "../components/Loading";
import ItemOrden from '../components/ItemOrden';
import { MINUTOS_POR_PEDIDO, formatearMinutos } from '../helpers';

export default function BandejaOrdenes() {
  const receivedStatus = 1;
  const [turnoActual, setTurnoActual] = useState(() => localStorage.getItem("MAXPAPAS_TURNO_ACTUAL") || "");
  const [turnoCliente, setTurnoCliente] = useState("");
  const cambiarTurnoActual = (valor) => {
    setTurnoActual(valor);
    localStorage.setItem("MAXPAPAS_TURNO_ACTUAL", valor);
  };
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
  const actual = parseInt(turnoActual, 10);
  const cliente = parseInt(turnoCliente, 10);
  const hayCalculo = !isNaN(actual) && !isNaN(cliente);
  const minutosEspera = hayCalculo ? Math.max(cliente - actual, 0) * MINUTOS_POR_PEDIDO : null;
  const inputTurno = "h-9 w-16 rounded-lg border border-line bg-cream px-2 text-center text-sm font-bold text-ink placeholder:font-normal placeholder:text-ink-muted focus:outline-none focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/20";

  return (
    <div>
      <header className="mb-5 flex items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-ink-muted">Cocina</p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-ink">Órdenes pendientes</h1>
        </div>
        <span className="tag bg-primary text-ink text-sm px-3 py-1">{pedidos.length}</span>
      </header>
      <div className="card mb-5 flex flex-wrap items-center gap-3 p-3 text-sm">
        <label className="flex items-center gap-2 font-semibold text-ink-soft">
          Turno actual
          <input type="text" inputMode="numeric" value={turnoActual}
            onChange={(e) => cambiarTurnoActual(e.target.value.trim())}
            placeholder="#" className={inputTurno} />
        </label>
        <label className="flex items-center gap-2 font-semibold text-ink-soft">
          Turno cliente
          <input type="text" inputMode="numeric" value={turnoCliente}
            onChange={(e) => setTurnoCliente(e.target.value.trim())}
            placeholder="#" className={inputTurno} />
        </label>
        <span className="ml-auto font-bold text-ink" title={`${MINUTOS_POR_PEDIDO} minutos por turno`}>
          ⏱ {hayCalculo ? `Espera aprox: ${formatearMinutos(minutosEspera)}` : "Espera aprox: —"}
        </span>
      </div>
      {pedidos.length === 0 && (
        <div className="card flex flex-col items-center justify-center py-16 text-center">
          <img src="/img/Papas.webp" alt="" className="w-20 opacity-60 mix-blend-multiply" />
          <p className="mt-3 font-bold text-ink">No hay órdenes pendientes</p>
        </div>
      )}
      {pedidos.map((pedido)=>(<ItemOrden key={pedido.id} pedido={pedido} />))}
    </div>
  );
}
