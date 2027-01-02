import usePedidosRecibidos from "../../hooks/usePedidosRecibidos";

// Globo con la cantidad de órdenes archivadas, sobre el ícono del menú.
export default function ContadorArchivados() {
  const { archivados } = usePedidosRecibidos(15000);
  if (archivados.length === 0) return null;
  return (
    <span
      aria-label={`${archivados.length} archivadas`}
      className="absolute -top-2 left-full -ml-2 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-danger px-1 text-[11px] font-bold leading-none text-white"
    >
      {archivados.length}
    </span>
  );
}
