import { useState } from "react";
import useSWR from "swr";
import { toast } from "react-toastify";
import api from "../service/apiService";
import useQuisco from "../hooks/useQuiosco";
import SearchBar from "../components/SearchBar";
import { formatearDinero } from "../helpers";
import {
  categoriaAdiciones,
  categoriaAlas,
  categoriaPapas,
  categoriaSalsas,
} from "../utils/global";

// Categorías de ingredientes: el servidor no las manda en la lista de categorías
const INGREDIENTES = {
  [categoriaPapas]: "Papas",
  [categoriaSalsas]: "Salsas",
  [categoriaAdiciones]: "Adiciones",
  [categoriaAlas]: "Salsas para alas",
};

const normalizar = (texto = "") =>
  texto.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

const Interruptor = ({ activo, ocupado, nombre, onClick }) => (
  <button
    type="button"
    role="switch"
    aria-checked={activo}
    aria-label={`Vender ${nombre}`}
    disabled={ocupado}
    onClick={onClick}
    className={`h-8 w-14 shrink-0 rounded-full p-1 transition-colors disabled:opacity-50 ${
      activo ? "bg-success" : "bg-ink/20"
    }`}
  >
    <span className={`block h-6 w-6 rounded-full bg-white shadow transition-transform ${activo ? "translate-x-6" : ""}`} />
  </button>
);

// Activa o desactiva combos e ingredientes: lo desactivado no lo puede vender nadie
export default function Productos() {
  const { categorias, obtenerProductos } = useQuisco();
  const [busqueda, setBusqueda] = useState("");
  const [soloInactivos, setSoloInactivos] = useState(false);
  const [guardando, setGuardando] = useState([]);
  const { data, error, isLoading, mutate } = useSWR(
    "admin/productos",
    (url) => api.fetch(url),
    { refreshInterval: 10000 }
  );

  if (isLoading) return <p className="p-6 text-center font-semibold text-ink-muted">Cargando...</p>;
  if (!data) {
    return (
      <p className="card p-6 text-center font-semibold text-danger">
        {error?.response?.status === 403
          ? "Solo un administrador puede cambiar los productos"
          : "No se pudieron cargar los productos"}
      </p>
    );
  }

  const productos = data.data;
  const inactivos = productos.filter((p) => !p.disponible).length;
  const visibles = productos.filter(
    (p) =>
      normalizar(p.nombre).includes(normalizar(busqueda.trim())) &&
      (!soloInactivos || !p.disponible)
  );
  const grupos = [...new Set(visibles.map((p) => p.categoria_id))].map((id) => ({
    id,
    nombre: categorias.find((c) => c.id === id)?.nombre ?? INGREDIENTES[id] ?? "Otros",
    productos: visibles.filter((p) => p.categoria_id === id),
  }));

  const cambiar = async (producto) => {
    const disponible = !producto.disponible;
    setGuardando((ids) => [...ids, producto.id]);
    try {
      await api.put(`productos/${producto.id}`, { disponible });
      await mutate();
      obtenerProductos();
      toast.success(`${producto.nombre} ${disponible ? "activado" : "desactivado"}`);
    } catch (e) {
      console.log(e);
      toast.error(`No se pudo cambiar ${producto.nombre}`);
    } finally {
      setGuardando((ids) => ids.filter((id) => id !== producto.id));
    }
  };

  return (
    <div className="pb-6">
      <p className="text-xs font-bold uppercase tracking-wider text-ink-muted">Catálogo</p>
      <h1 className="font-display text-3xl sm:text-4xl font-semibold text-ink">Productos</h1>
      <p className="mt-1 mb-5 text-ink-soft">
        Apaga lo que no haya: nadie lo podrá vender hasta que lo vuelvas a prender.
      </p>

      <div className="mb-5 space-y-3">
        <SearchBar
          value={busqueda}
          changeInput={(e) => setBusqueda(e.target.value)}
          onClear={() => setBusqueda("")}
        />
        <button
          type="button"
          aria-pressed={soloInactivos}
          onClick={() => setSoloInactivos(!soloInactivos)}
          className={`rounded-full px-4 py-2 text-sm font-bold transition ${
            soloInactivos ? "bg-ink text-white" : "bg-white text-ink-soft ring-1 ring-line hover:ring-primary"
          }`}
        >
          Desactivados ({inactivos})
        </button>
      </div>

      {grupos.length === 0 && (
        <p className="card p-6 text-center font-semibold text-ink-muted">
          {soloInactivos && inactivos === 0 ? "Todo está disponible" : "No encontramos productos"}
        </p>
      )}

      {grupos.map((grupo) => (
        <section key={grupo.id} className="mb-6">
          <h2 className="section-title mb-2 capitalize">{grupo.nombre}</h2>
          <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {grupo.productos.map((producto) => {
              const activo = Boolean(producto.disponible);
              return (
                <li key={producto.id} className="card flex items-center gap-3 p-3">
                  <img
                    src={`/img/${producto.imagen}.webp`}
                    alt=""
                    loading="lazy"
                    className={`h-12 w-12 shrink-0 object-contain ${activo ? "" : "gray-scale opacity-50"}`}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="font-bold leading-tight text-ink">{producto.nombre}</p>
                    <p className={`text-xs font-semibold ${activo ? "text-ink-muted" : "text-danger"}`}>
                      {activo ? (producto.precio > 0 ? formatearDinero(producto.precio) : "Disponible") : "No disponible"}
                    </p>
                  </div>
                  <Interruptor
                    activo={activo}
                    ocupado={guardando.includes(producto.id)}
                    nombre={`${producto.nombre} (${grupo.nombre})`}
                    onClick={() => cambiar(producto)}
                  />
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
