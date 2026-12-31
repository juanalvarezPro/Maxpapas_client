import { useState } from 'react'
import useSWR from 'swr'
import { useNavigate } from 'react-router-dom'
import useQuisco from '../hooks/useQuiosco'
import { toast } from 'react-toastify'
import clienteAxios from '../config/axios'
import Loading from "../components/Loading";
import ItemOrden from '../components/ItemOrden';
import SearchBar from '../components/SearchBar';
import BarraAgrupar from '../components/BarraAgrupar';
import { MINUTOS_POR_PEDIDO, coincideBusqueda, getArchivados, getReemplazados, setArchivado, siguienteTurno } from '../helpers';

// Con `archivados` muestra solo las órdenes archivadas; sin él, las demás pendientes.
export default function BandejaOrdenes({ archivados = false }) {
  const receivedStatus = 1;
  const [turnoActual, setTurnoActual] = useState(() => localStorage.getItem("MAXPAPAS_TURNO_ACTUAL") || "");
  const cambiarTurnoActual = (valor) => {
    setTurnoActual(valor);
    localStorage.setItem("MAXPAPAS_TURNO_ACTUAL", valor);
  };
  const navigate = useNavigate();
  const { pedido: carrito, editarOrden } = useQuisco();
  const [idsReemplazados] = useState(getReemplazados);
  const editar = (pedido) => {
    if (carrito.length > 0 && !window.confirm("Hay un pedido sin confirmar en la caja y se va a borrar. ¿Editar esta orden de todos modos?")) return;
    editarOrden(pedido);
    navigate("/");
  };
  const [busqueda, setBusqueda] = useState("");
  const [agrupadas, setAgrupadas] = useState([]);
  const alternarGrupo = (id) =>
    setAgrupadas((ids) => (ids.includes(id) ? ids.filter((i) => i !== id) : [...ids, id]));
  const [idsArchivados, setIdsArchivados] = useState(getArchivados);
  const alternarArchivado = (id) => {
    setIdsArchivados(setArchivado(id, !archivados));
    setAgrupadas((ids) => ids.filter((i) => i !== id));
    toast.success(archivados ? `Orden #${id} devuelta a pendientes` : `Orden #${id} archivada`);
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

  const pedidos = data.data.data.filter((pedido) => idsArchivados.includes(pedido.id) === archivados);
  const visibles = pedidos.filter((pedido) => coincideBusqueda(pedido, busqueda));
  const inputTurno = "h-9 w-16 rounded-lg border border-line bg-cream px-2 text-center text-sm font-bold text-ink placeholder:font-normal placeholder:text-ink-muted focus:outline-none focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/20";

  return (
    <div>
      <header className="mb-5 flex items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-ink-muted">{archivados ? "Sin pagar" : "Cocina"}</p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-ink">{archivados ? "Órdenes archivadas" : "Órdenes pendientes"}</h1>
        </div>
        <span className="tag bg-primary text-ink text-sm px-3 py-1">{pedidos.length}</span>
      </header>
      {!archivados && <div className="card mb-5 flex flex-wrap items-center gap-3 p-3 text-sm">
        <label className="flex items-center gap-2 font-semibold text-ink-soft">
          Turno actual
          <input type="text" inputMode="numeric" value={turnoActual}
            onChange={(e) => cambiarTurnoActual(e.target.value.trim())}
            placeholder="#" className={inputTurno} />
        </label>
        <button
          type="button"
          onClick={() => cambiarTurnoActual(siguienteTurno(turnoActual))}
          className="btn-primary py-2 text-sm shadow-none"
          title="Suma 1 al turno actual (después del 99 vuelve a 00)"
        >
          Siguiente turno ›
        </button>
        <span className="text-ink-muted">
          Escribe el turno de cada orden (pedido grande: 99-00-01) y verás la espera ({MINUTOS_POR_PEDIDO} min por turno).
          {" "}Marca varias órdenes para sumarlas en una sola factura.
        </span>
      </div>}
      <div className="mb-5">
        <SearchBar
          value={busqueda}
          changeInput={(e) => setBusqueda(e.target.value)}
          onClear={() => setBusqueda("")}
          placeholder="Buscar por turno o cliente..."
        />
      </div>
      {pedidos.length > 0 && visibles.length === 0 && (
        <p className="card p-6 text-center font-semibold text-ink-muted">Ninguna orden coincide con "{busqueda}"</p>
      )}
      {pedidos.length === 0 && (
        <div className="card flex flex-col items-center justify-center py-16 text-center">
          <img src="/img/Papas.webp" alt="" className="w-20 opacity-60 mix-blend-multiply" />
          <p className="mt-3 font-bold text-ink">{archivados ? "No hay órdenes archivadas" : "No hay órdenes pendientes"}</p>
        </div>
      )}
      {visibles.map((pedido) => (
        <ItemOrden
          key={pedido.id}
          pedido={pedido}
          turnoActual={archivados ? undefined : turnoActual}
          archivada={archivados}
          reemplazada={idsReemplazados.includes(pedido.id)}
          onEditar={archivados ? undefined : () => editar(pedido)}
          onArchivar={() => alternarArchivado(pedido.id)}
          agrupada={agrupadas.includes(pedido.id)}
          onAgrupar={() => alternarGrupo(pedido.id)}
        />
      ))}
      <BarraAgrupar
        pedidos={pedidos.filter((pedido) => agrupadas.includes(pedido.id))}
        onQuitar={() => setAgrupadas([])}
      />
    </div>
  );
}
