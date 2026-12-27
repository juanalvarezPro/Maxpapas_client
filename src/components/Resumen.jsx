import { useEffect } from "react";
import { v4 as uuidv4 } from "uuid";
import useQuisco from "../hooks/useQuiosco";
import ResumenPedido from "./ResumenPedido";

export default function Resumen() {
  const {
    pedidoFinal,
    handleSetProductoEdit,
    handleEliminarPedido,
    agregarAlPedido,
  } = useQuisco();
  return (
    <>
      {pedidoFinal.map((producto, key) => (
        <ResumenPedido
          key={key}
          producto={producto}
          Editar={handleSetProductoEdit}
          Eliminar={handleEliminarPedido}
          Duplicar={(item) => agregarAlPedido([{ ...item, uuid: uuidv4() }])}
        />
      ))}
    </>
  );
}
